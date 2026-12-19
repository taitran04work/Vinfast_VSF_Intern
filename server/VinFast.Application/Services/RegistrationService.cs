using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using VinFast.Application.Abstractions;
using VinFast.Application.Common;
using VinFast.Application.Dtos;
using VinFast.Application.Mapping;
using VinFast.Application.Validation;
using VinFast.Domain.Entities;
using VinFast.Domain.Enums;

namespace VinFast.Application.Services;

public sealed partial class RegistrationService(
    IAppDbContext db,
    IValidator<CreateRegistrationRequest> validator,
    IRegistrationCodeGenerator codeGenerator,
    TimeProvider time,
    ILogger<RegistrationService> logger)
{
    private const int MaxSaveAttempts = 5;

    public async Task<CreateRegistrationOutcome> CreateAsync(CreateRegistrationRequest request, CancellationToken cancellationToken = default)
    {
        await validator.ValidateOrThrowAsync(request, cancellationToken);

        var idempotencyKey = request.IdempotencyKey!.Trim();
        var existing = await FindByIdempotencyKeyAsync(idempotencyKey, cancellationToken);
        if (existing is not null)
        {
            return new CreateRegistrationOutcome(existing, Created: false);
        }

        var car = await QuoteService.LoadCarForPricingAsync(db, request.CarSlug!, cancellationToken)
            ?? throw new RequestValidationException("carSlug", "Mẫu xe không tồn tại.");

        var type = request.Type!.Value;
        QuoteDto? quote = null;
        if (type == RegistrationType.Deposit)
        {
            // Server tự tính giá – client không bao giờ gửi giá.
            quote = QuoteService.BuildQuote(car, request.VersionId!.Value, request.ColorId!.Value, request.BatteryOption!.Value);
        }

        if (!CreateRegistrationRequestValidator.TryParseDate(request.PreferredDate, out var preferredDate))
        {
            throw new RequestValidationException("preferredDate", "Ngày không đúng định dạng yyyy-MM-dd.");
        }

        var nowUtc = TruncateToMilliseconds(time.GetUtcNow().UtcDateTime);
        var vietnamDate = VietnamTime.ToVietnamDate(nowUtc);

        for (var attempt = 1; ; attempt++)
        {
            var entity = new Registration
            {
                Code = await codeGenerator.NextCodeAsync(vietnamDate, cancellationToken),
                Type = type,
                FullName = request.FullName!.Trim(),
                Phone = request.Phone!.Trim(),
                Email = request.Email!.Trim(),
                Province = Provinces.Normalize(request.Province!),
                CarId = car.Id,
                VersionId = quote is null ? null : request.VersionId,
                ColorId = quote is null ? null : request.ColorId,
                BatteryOption = quote?.BatteryOption,
                BasePrice = quote?.BasePrice,
                ColorSurcharge = quote?.ColorSurcharge,
                BatteryPrice = quote?.BatteryPrice,
                Total = quote?.Total,
                MonthlyBatteryFee = quote?.MonthlyBatteryFee,
                DepositAmount = quote?.DepositAmount,
                PreferredDate = preferredDate,
                Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
                IdempotencyKey = idempotencyKey,
                CreatedAt = nowUtc,
            };

            db.Registrations.Add(entity);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
                LogCreated(entity.Code, entity.Type);
                return new CreateRegistrationOutcome(
                    entity.ToResult(car.Name, quote?.VersionName, quote?.ColorName),
                    Created: true);
            }
            catch (DbUpdateException ex)
            {
                db.ClearChangeTracker();

                // Request song song cùng idempotencyKey đã ghi trước → trả kết quả đó.
                var duplicate = await FindByIdempotencyKeyAsync(idempotencyKey, cancellationToken);
                if (duplicate is not null)
                {
                    return new CreateRegistrationOutcome(duplicate, Created: false);
                }

                if (attempt >= MaxSaveAttempts)
                {
                    throw;
                }

                // Trùng mã đăng ký do ghi đồng thời → sinh mã mới và thử lại.
                LogRetry(ex, entity.Code, attempt);
            }
        }
    }

    public async Task<PagedResult<RegistrationListItem>> GetPagedAsync(int page, int pageSize, CancellationToken cancellationToken = default)
    {
        Paging.Validate(page, pageSize);

        var query = db.Registrations.AsNoTracking();
        var totalCount = await query.CountAsync(cancellationToken);

        var rows = await query
            .OrderByDescending(r => r.CreatedAt)
            .ThenByDescending(r => r.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new
            {
                r.Id,
                r.Code,
                r.Type,
                r.FullName,
                r.Phone,
                r.Email,
                r.Province,
                CarName = r.Car!.Name,
                VersionName = r.Version != null ? r.Version.Name : null,
                ColorName = r.Color != null ? r.Color.Name : null,
                r.BatteryOption,
                r.Total,
                r.PreferredDate,
                r.Note,
                r.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        var items = rows.Select(r => new RegistrationListItem(
            r.Id,
            r.Code,
            r.Type,
            r.FullName,
            r.Phone,
            r.Email,
            r.Province,
            r.CarName,
            r.VersionName,
            r.ColorName,
            r.BatteryOption,
            r.Total,
            RegistrationMappings.FormatDate(r.PreferredDate),
            r.Note,
            DateTime.SpecifyKind(r.CreatedAt, DateTimeKind.Utc))).ToList();

        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
        return new PagedResult<RegistrationListItem>(items, page, pageSize, totalCount, totalPages);
    }

    private async Task<RegistrationResult?> FindByIdempotencyKeyAsync(string key, CancellationToken cancellationToken)
    {
        var r = await db.Registrations.AsNoTracking()
            .Include(x => x.Car)
            .Include(x => x.Version)
            .Include(x => x.Color)
            .FirstOrDefaultAsync(x => x.IdempotencyKey == key, cancellationToken);

        return r?.ToResult(r.Car?.Name ?? string.Empty, r.Version?.Name, r.Color?.Name);
    }

    private static DateTime TruncateToMilliseconds(DateTime utc) =>
        new(utc.Ticks - (utc.Ticks % TimeSpan.TicksPerMillisecond), DateTimeKind.Utc);

    [LoggerMessage(Level = LogLevel.Information, Message = "Đã tạo đăng ký {Code} ({Type})")]
    private partial void LogCreated(string code, RegistrationType type);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Trùng mã đăng ký {Code}, thử lại lần {Attempt}")]
    private partial void LogRetry(Exception ex, string code, int attempt);
}
