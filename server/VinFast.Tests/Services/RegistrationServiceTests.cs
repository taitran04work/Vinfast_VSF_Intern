using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using VinFast.Application.Common;
using VinFast.Application.Dtos;
using VinFast.Application.Services;
using VinFast.Application.Validation;
using VinFast.Domain.Enums;
using VinFast.Infrastructure.Persistence;
using VinFast.Infrastructure.Services;

namespace VinFast.Tests.Services;

public sealed partial class RegistrationServiceTests : IDisposable
{
    // 2026-12-19 23:30 UTC = 2026-12-20 06:30 giờ VN → mã mang ngày 20261220.
    private readonly FixedTimeProvider _time = new(new DateTimeOffset(2026, 12, 19, 23, 30, 0, TimeSpan.Zero));
    private readonly SqliteTestDb _db = new();

    public void Dispose() => _db.Dispose();

    private RegistrationService CreateService(VinFastDbContext ctx) => new(
        ctx,
        new CreateRegistrationRequestValidator(_time),
        new RegistrationCodeGenerator(ctx),
        _time,
        NullLogger<RegistrationService>.Instance);

    private static CreateRegistrationRequest TestDrive(string key) => new(
        RegistrationType.TestDrive, "Trần Thị Bình", "+84987654321", "binh@example.com", "Đà Nẵng", "vf-6",
        "2026-12-22", "Muốn lái thử cuối tuần", null, null, null, key);

    [GeneratedRegex(@"^VF-\d{8}-\d{4}$")]
    private static partial Regex CodePattern();

    [Fact]
    public async Task Same_idempotency_key_returns_same_result_without_new_record()
    {
        var key = Guid.NewGuid().ToString();

        await using (var ctx = _db.CreateContext())
        {
            var first = await CreateService(ctx).CreateAsync(TestDrive(key));
            Assert.True(first.Created);
            Assert.Equal("VF-20261220-0001", first.Result.Code);
            Assert.Matches(CodePattern(), first.Result.Code);
            Assert.Null(first.Result.Quote);

            _time.UtcNow = _time.UtcNow.AddMinutes(5);
            await using var ctx2 = _db.CreateContext();
            var second = await CreateService(ctx2).CreateAsync(TestDrive(key));

            Assert.False(second.Created);
            Assert.Equal(first.Result, second.Result);
        }

        await using var verify = _db.CreateContext();
        Assert.Equal(1, await verify.Registrations.CountAsync());
    }

    [Fact]
    public async Task Codes_increment_within_the_day()
    {
        await using var ctx = _db.CreateContext();
        var service = CreateService(ctx);

        var a = await service.CreateAsync(TestDrive(Guid.NewGuid().ToString()));
        var b = await service.CreateAsync(TestDrive(Guid.NewGuid().ToString()));

        Assert.Equal("VF-20261220-0001", a.Result.Code);
        Assert.Equal("VF-20261220-0002", b.Result.Code);
    }

    [Fact]
    public async Task Deposit_quote_is_computed_by_server()
    {
        await using var ctx = _db.CreateContext();
        var vf3 = await ctx.Cars.AsNoTracking().Include(c => c.Versions).Include(c => c.Colors).SingleAsync(c => c.Slug == "vf-3");
        var plus = vf3.Versions.Single(v => v.Name == "Plus");
        var twoTone = vf3.Colors.Single(c => c.AccentHex != null);

        var request = TestDrive(Guid.NewGuid().ToString()) with
        {
            Type = RegistrationType.Deposit,
            CarSlug = "vf-3",
            VersionId = plus.Id,
            ColorId = twoTone.Id,
            BatteryOption = BatteryOption.Rent,
        };

        var outcome = await CreateService(ctx).CreateAsync(request);

        Assert.NotNull(outcome.Result.Quote);
        Assert.Equal(269_000_000 + 8_000_000, outcome.Result.Quote!.Total);
        Assert.Equal(900_000, outcome.Result.Quote.MonthlyBatteryFee);
        Assert.Equal(15_000_000, outcome.Result.Quote.DepositAmount);

        var page = await CreateService(ctx).GetPagedAsync(1, 20);
        var item = Assert.Single(page.Items);
        Assert.Equal("Plus", item.VersionName);
        Assert.Equal(277_000_000, item.Total);
        Assert.Equal(1, page.TotalPages);
    }

    [Fact]
    public async Task Unknown_car_slug_is_a_validation_error()
    {
        await using var ctx = _db.CreateContext();
        var ex = await Assert.ThrowsAsync<RequestValidationException>(() =>
            CreateService(ctx).CreateAsync(TestDrive(Guid.NewGuid().ToString()) with { CarSlug = "vf-100" }));

        Assert.True(ex.Errors.ContainsKey("carSlug"));
    }
}
