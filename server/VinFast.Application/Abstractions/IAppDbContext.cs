using Microsoft.EntityFrameworkCore;
using VinFast.Domain.Entities;

namespace VinFast.Application.Abstractions;

public interface IAppDbContext
{
    DbSet<Car> Cars { get; }
    DbSet<CarVersion> CarVersions { get; }
    DbSet<CarColor> CarColors { get; }
    DbSet<CarSpec> CarSpecs { get; }
    DbSet<CarImage> CarImages { get; }
    DbSet<Registration> Registrations { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    /// <summary>Bỏ theo dõi mọi entity (dùng khi thử lại sau lỗi ghi).</summary>
    void ClearChangeTracker();
}
