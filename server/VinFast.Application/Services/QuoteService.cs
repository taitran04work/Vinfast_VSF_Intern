using FluentValidation;
using Microsoft.EntityFrameworkCore;
using VinFast.Application.Abstractions;
using VinFast.Application.Common;
using VinFast.Application.Dtos;
using VinFast.Application.Pricing;
using VinFast.Application.Validation;
using VinFast.Domain.Entities;
using VinFast.Domain.Enums;

namespace VinFast.Application.Services;

public sealed class QuoteService(IAppDbContext db, IValidator<QuoteRequest> validator)
{
    public async Task<QuoteDto> CreateQuoteAsync(QuoteRequest request, CancellationToken cancellationToken = default)
    {
        await validator.ValidateOrThrowAsync(request, cancellationToken);

        var car = await LoadCarForPricingAsync(db, request.Slug!, cancellationToken)
            ?? throw new NotFoundException($"Không tìm thấy mẫu xe '{request.Slug}'.");

        return BuildQuote(car, request.VersionId!.Value, request.ColorId!.Value, request.BatteryOption!.Value);
    }

    internal static Task<Car?> LoadCarForPricingAsync(IAppDbContext db, string slug, CancellationToken cancellationToken)
    {
        var normalized = slug.Trim().ToLowerInvariant();
        return db.Cars.AsNoTracking()
            .Include(c => c.Versions)
            .Include(c => c.Colors)
            .AsSplitQuery()
            .FirstOrDefaultAsync(c => c.Slug == normalized, cancellationToken);
    }

    /// <summary>Kiểm tra phiên bản/màu thuộc xe rồi tính giá bằng <see cref="PriceCalculator"/>.</summary>
    internal static QuoteDto BuildQuote(Car car, int versionId, int colorId, BatteryOption batteryOption)
    {
        var errors = new Dictionary<string, string[]>();
        var version = car.Versions.FirstOrDefault(v => v.Id == versionId);
        var color = car.Colors.FirstOrDefault(c => c.Id == colorId);

        if (version is null)
        {
            errors["versionId"] = [$"Phiên bản không thuộc mẫu xe {car.Name}."];
        }

        if (color is null)
        {
            errors["colorId"] = [$"Màu xe không thuộc mẫu xe {car.Name}."];
        }

        if (errors.Count > 0)
        {
            throw new RequestValidationException(errors);
        }

        return PriceCalculator.Calculate(car, version!, color!, batteryOption);
    }
}
