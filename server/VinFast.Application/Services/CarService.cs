using Microsoft.EntityFrameworkCore;
using VinFast.Application.Abstractions;
using VinFast.Application.Common;
using VinFast.Application.Dtos;
using VinFast.Application.Mapping;
using VinFast.Domain.Enums;

namespace VinFast.Application.Services;

public sealed class CarService(IAppDbContext db)
{
    public async Task<IReadOnlyList<CarSummaryDto>> GetAllAsync(string? type, CancellationToken cancellationToken = default)
    {
        var query = db.Cars.AsNoTracking().Include(c => c.Versions).AsQueryable();

        if (!string.IsNullOrWhiteSpace(type))
        {
            var carType = ParseCarType(type);
            query = query.Where(c => c.Type == carType);
        }

        var cars = await query.OrderBy(c => c.SortOrder).ThenBy(c => c.Id).ToListAsync(cancellationToken);
        return cars.Select(c => c.ToSummaryDto()).ToList();
    }

    public async Task<CarDetailDto> GetBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        var normalized = (slug ?? string.Empty).Trim().ToLowerInvariant();
        var car = await db.Cars.AsNoTracking()
            .Include(c => c.Versions)
            .Include(c => c.Colors)
            .Include(c => c.Specs)
            .Include(c => c.Images)
            .AsSplitQuery()
            .FirstOrDefaultAsync(c => c.Slug == normalized, cancellationToken)
            ?? throw new NotFoundException($"Không tìm thấy mẫu xe '{slug}'.");

        return car.ToDetailDto();
    }

    /// <summary>Parse không phân biệt hoa thường, chỉ nhận đúng tên enum (không nhận số).</summary>
    public static CarType ParseCarType(string type)
    {
        var name = Enum.GetNames<CarType>()
            .FirstOrDefault(n => string.Equals(n, type.Trim(), StringComparison.OrdinalIgnoreCase));

        return name is null
            ? throw new RequestValidationException(
                "type",
                $"Loại xe không hợp lệ. Giá trị cho phép: {string.Join(", ", Enum.GetNames<CarType>())}.")
            : Enum.Parse<CarType>(name);
    }
}
