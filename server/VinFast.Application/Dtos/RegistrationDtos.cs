using VinFast.Domain.Enums;

namespace VinFast.Application.Dtos;

public sealed record CreateRegistrationRequest(
    RegistrationType? Type,
    string? FullName,
    string? Phone,
    string? Email,
    string? Province,
    string? CarSlug,
    string? PreferredDate,
    string? Note,
    int? VersionId,
    int? ColorId,
    BatteryOption? BatteryOption,
    string? IdempotencyKey);

public sealed record RegistrationResult(
    string Code,
    RegistrationType Type,
    string CarName,
    string PreferredDate,
    QuoteDto? Quote,
    DateTime CreatedAt);

/// <summary>Kết quả tạo đăng ký: <see cref="Created"/> = false khi trùng idempotencyKey.</summary>
public sealed record CreateRegistrationOutcome(RegistrationResult Result, bool Created);

public sealed record RegistrationListItem(
    int Id,
    string Code,
    RegistrationType Type,
    string FullName,
    string Phone,
    string Email,
    string Province,
    string CarName,
    string? VersionName,
    string? ColorName,
    BatteryOption? BatteryOption,
    long? Total,
    string PreferredDate,
    string? Note,
    DateTime CreatedAt);

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount, int TotalPages);
