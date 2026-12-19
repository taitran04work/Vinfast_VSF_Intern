using Microsoft.EntityFrameworkCore;
using VinFast.Application.Common;
using VinFast.Application.Dtos;
using VinFast.Application.Services;
using VinFast.Application.Validation;
using VinFast.Domain.Enums;

namespace VinFast.Tests.Services;

public sealed class QuoteServiceTests : IDisposable
{
    private readonly SqliteTestDb _db = new();

    public void Dispose() => _db.Dispose();

    private QuoteService CreateService() => new(_db.CreateContext(), new QuoteRequestValidator());

    [Fact]
    public async Task Returns_quote_computed_from_seed()
    {
        await using var ctx = _db.CreateContext();
        var vf8 = await ctx.Cars.Include(c => c.Versions).Include(c => c.Colors).SingleAsync(c => c.Slug == "vf-8");
        var plus = vf8.Versions.Single(v => v.Name == "Plus");
        var crimson = vf8.Colors.Single(c => c.Name == "Đỏ Crimson");

        var quote = await CreateService().CreateQuoteAsync(new QuoteRequest("VF-8", plus.Id, crimson.Id, BatteryOption.Buy));

        Assert.Equal("VinFast VF 8", quote.CarName);
        Assert.Equal(1_199_000_000 + 12_000_000 + 200_000_000, quote.Total);
        Assert.Equal(50_000_000, quote.DepositAmount);
    }

    [Fact]
    public async Task Color_of_another_car_is_rejected_with_colorId_error()
    {
        await using var ctx = _db.CreateContext();
        var vf8 = await ctx.Cars.Include(c => c.Versions).SingleAsync(c => c.Slug == "vf-8");
        var vf3Color = await ctx.CarColors.FirstAsync(c => c.Car!.Slug == "vf-3");

        var ex = await Assert.ThrowsAsync<RequestValidationException>(() =>
            CreateService().CreateQuoteAsync(new QuoteRequest("vf-8", vf8.Versions[0].Id, vf3Color.Id, BatteryOption.Rent)));

        Assert.True(ex.Errors.ContainsKey("colorId"));
        Assert.False(ex.Errors.ContainsKey("versionId"));
    }

    [Fact]
    public async Task Version_of_another_car_is_rejected_with_versionId_error()
    {
        await using var ctx = _db.CreateContext();
        var vf9Version = await ctx.CarVersions.FirstAsync(v => v.Car!.Slug == "vf-9");
        var vf5Color = await ctx.CarColors.FirstAsync(c => c.Car!.Slug == "vf-5");

        var ex = await Assert.ThrowsAsync<RequestValidationException>(() =>
            CreateService().CreateQuoteAsync(new QuoteRequest("vf-5", vf9Version.Id, vf5Color.Id, BatteryOption.Rent)));

        Assert.True(ex.Errors.ContainsKey("versionId"));
    }

    [Fact]
    public async Task Unknown_car_throws_not_found()
    {
        await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateService().CreateQuoteAsync(new QuoteRequest("vf-100", 1, 1, BatteryOption.Rent)));
    }

    [Fact]
    public async Task Missing_fields_produce_camelCase_vietnamese_errors()
    {
        var ex = await Assert.ThrowsAsync<RequestValidationException>(() =>
            CreateService().CreateQuoteAsync(new QuoteRequest(null, null, null, null)));

        Assert.Equal(["batteryOption", "colorId", "slug", "versionId"], ex.Errors.Keys.Order());
        Assert.Equal("Vui lòng chọn màu xe.", ex.Errors["colorId"][0]);
    }
}
