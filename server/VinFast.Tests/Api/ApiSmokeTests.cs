using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace VinFast.Tests.Api;

public sealed class ApiFactory : WebApplicationFactory<Program>
{
    private readonly string _dbPath = Path.Combine(Path.GetTempPath(), $"vinfast-test-{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("Database:Provider", "Sqlite");
        builder.UseSetting("ConnectionStrings:Sqlite", $"Data Source={_dbPath};Pooling=False");
        builder.UseSetting("Admin:ApiKey", "test-key");
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        try
        {
            File.Delete(_dbPath);
        }
        catch (IOException)
        {
            // Bỏ qua – file tạm.
        }
    }
}

public sealed class ApiSmokeTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Car_detail_has_contract_shape()
    {
        using var doc = JsonDocument.Parse(await _client.GetStringAsync("/api/cars/vf-8"));
        var root = doc.RootElement;

        string[] expected =
        [
            "id", "slug", "name", "type", "tagline", "priceFrom", "rangeKm", "seats", "heroImage", "cardImage",
            "description", "modelUrl", "bodyMaterialName", "accentMaterialName", "depositAmount",
            "versions", "colors", "specs", "images",
        ];
        Assert.Equal(expected, root.EnumerateObject().Select(p => p.Name));
        Assert.Equal("SUV", root.GetProperty("type").GetString());
        Assert.Equal(1_019_000_000, root.GetProperty("priceFrom").GetInt64());
        Assert.Equal(471, root.GetProperty("rangeKm").GetInt32());

        var version = root.GetProperty("versions")[0];
        Assert.Equal(JsonValueKind.Array, version.GetProperty("features").ValueKind);
        Assert.Equal(
            ["id", "name", "price", "batteryPrice", "batteryRentalMonthly", "rangeKm", "powerKw", "torqueNm", "acceleration", "features"],
            version.EnumerateObject().Select(p => p.Name));

        var color = root.GetProperty("colors")[0];
        Assert.Equal(["id", "name", "hex", "accentHex", "finish", "surcharge"], color.EnumerateObject().Select(p => p.Name));
        Assert.Equal(JsonValueKind.Null, color.GetProperty("accentHex").ValueKind);
        Assert.Equal("Gloss", color.GetProperty("finish").GetString());

        Assert.Equal(["group", "label", "value"], root.GetProperty("specs")[0].EnumerateObject().Select(p => p.Name));
        Assert.Equal("Exterior", root.GetProperty("images")[0].GetProperty("kind").GetString());
    }

    [Fact]
    public async Task Filter_by_type_is_case_insensitive_and_rejects_unknown()
    {
        var mpv = await _client.GetFromJsonAsync<JsonElement>("/api/cars?type=mpv");
        Assert.Equal("limo-green", Assert.Single(mpv.EnumerateArray()).GetProperty("slug").GetString());

        var bad = await _client.GetAsync("/api/cars?type=Sedan");
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
        var problem = await bad.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(problem.GetProperty("errors").TryGetProperty("type", out _));
    }

    [Fact]
    public async Task Unknown_car_returns_problem_404()
    {
        var res = await _client.GetAsync("/api/cars/nope");
        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);
        Assert.Equal("application/problem+json", res.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Invalid_registration_returns_camelCase_vietnamese_errors()
    {
        var res = await _client.PostAsJsonAsync("/api/registrations", new { type = "Deposit", fullName = "A", phone = "123" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);

        var errors = (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.True(errors.TryGetProperty("fullName", out _));
        Assert.True(errors.TryGetProperty("phone", out _));
        Assert.True(errors.TryGetProperty("versionId", out _));
        Assert.True(errors.TryGetProperty("idempotencyKey", out _));
    }

    [Fact]
    public async Task Invalid_enum_value_maps_to_camelCase_key()
    {
        var res = await _client.PostAsJsonAsync("/api/quotes", new { slug = "vf-8", versionId = 9, colorId = 25, batteryOption = "Lease" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        var errors = (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.True(errors.TryGetProperty("batteryOption", out _));
    }

    [Fact]
    public async Task Admin_list_requires_api_key()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/registrations")).StatusCode);

        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/registrations?page=1&pageSize=5");
        request.Headers.Add("X-Api-Key", "test-key");
        var ok = await _client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
    }

    [Fact]
    public async Task Health_reports_healthy()
    {
        var health = await _client.GetFromJsonAsync<JsonElement>("/health");
        Assert.Equal("Healthy", health.GetProperty("status").GetString());
    }
}
