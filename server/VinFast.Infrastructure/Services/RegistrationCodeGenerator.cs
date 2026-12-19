using System.Globalization;
using Microsoft.EntityFrameworkCore;
using VinFast.Application.Abstractions;

namespace VinFast.Infrastructure.Services;

/// <summary>
/// Sinh mã "VF-yyyyMMdd-NNNN": NNNN đếm tăng trong ngày (giờ Việt Nam).
/// Không khoá; trùng mã khi ghi đồng thời được chặn bởi unique index trên Code và
/// RegistrationService sẽ thử lại với mã mới.
/// </summary>
public sealed class RegistrationCodeGenerator(IAppDbContext db) : IRegistrationCodeGenerator
{
    public const string Prefix = "VF";

    public async Task<string> NextCodeAsync(DateOnly vietnamDate, CancellationToken cancellationToken = default)
    {
        var dayPrefix = $"{Prefix}-{vietnamDate.ToString("yyyyMMdd", CultureInfo.InvariantCulture)}-";

        var lastCode = await db.Registrations.AsNoTracking()
            .Where(r => r.Code.StartsWith(dayPrefix))
            .OrderByDescending(r => r.Code)
            .Select(r => r.Code)
            .FirstOrDefaultAsync(cancellationToken);

        var next = 1;
        if (lastCode is not null
            && int.TryParse(lastCode.AsSpan(dayPrefix.Length), NumberStyles.None, CultureInfo.InvariantCulture, out var last))
        {
            next = last + 1;
        }

        return $"{dayPrefix}{next.ToString("D4", CultureInfo.InvariantCulture)}";
    }
}
