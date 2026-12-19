using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Serilog;
using VinFast.Api.Infrastructure;
using VinFast.Application;
using VinFast.Infrastructure;
using VinFast.Infrastructure.Persistence;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console(formatProvider: System.Globalization.CultureInfo.InvariantCulture)
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    builder.Services.AddSerilog((services, cfg) => cfg
        .ReadFrom.Configuration(builder.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext()
        .WriteTo.Console(formatProvider: System.Globalization.CultureInfo.InvariantCulture));

    // Application + Infrastructure
    builder.Services.AddSingleton(TimeProvider.System);
    builder.Services.AddApplication();
    builder.Services.AddInfrastructure(builder.Configuration, builder.Environment.ContentRootPath);
    builder.Services.Configure<AdminOptions>(builder.Configuration.GetSection(AdminOptions.SectionName));

    // MVC + JSON: camelCase, enum dạng chuỗi (không nhận số)
    var enumConverter = new JsonStringEnumConverter(namingPolicy: null, allowIntegerValues: false);
    builder.Services
        .AddControllers(o => o.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true)
        .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(enumConverter))
        .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = ProblemDetailsHelpers.InvalidModelState);
    builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(enumConverter));

    // ProblemDetails + xử lý lỗi toàn cục
    builder.Services.AddProblemDetails(o => o.CustomizeProblemDetails = ctx =>
    {
        var problem = ctx.ProblemDetails;
        var status = problem.Status ?? ctx.HttpContext.Response.StatusCode;
        // Lỗi framework sinh ra (404 route, 405…) → tiêu đề tiếng Việt.
        if (ctx.Exception is null && problem is not ValidationProblemDetails && problem.Detail is null)
        {
            problem.Title = ProblemDetailsHelpers.TitleFor(status);
        }

        problem.Extensions.TryAdd("traceId", ProblemDetailsHelpers.TraceId(ctx.HttpContext));
    });
    builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

    // CORS
    var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
    builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()
        .WithExposedHeaders("Retry-After")));

    builder.Services.AddVinFastRateLimiting(builder.Configuration);
    builder.Services.AddHealthChecks().AddDbContextCheck<VinFastDbContext>("database");
    builder.Services.AddVinFastSwagger();

    // Sau reverse proxy (nginx / Azure Container Apps): lấy IP thật cho rate limit, scheme cho HTTPS.
    var useForwardedHeaders = builder.Configuration.GetValue("ForwardedHeaders:Enabled", false);
    if (useForwardedHeaders)
    {
        builder.Services.Configure<ForwardedHeadersOptions>(o =>
        {
            o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            o.KnownIPNetworks.Clear();
            o.KnownProxies.Clear();
        });
    }

    var app = builder.Build();

    if (useForwardedHeaders)
    {
        app.UseForwardedHeaders();
    }

    app.UseExceptionHandler();
    app.UseStatusCodePages();

    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI(o =>
        {
            o.SwaggerEndpoint("/swagger/v1/swagger.json", "VinFast API v1");
            o.DocumentTitle = "VinFast API";
        });
    }
    else
    {
        app.UseHsts();
        app.UseHttpsRedirection();
    }

    app.UseSerilogRequestLogging();
    app.UseCors();
    app.UseRateLimiter();

    app.MapControllers();
    app.MapHealthChecks("/health", new HealthCheckOptions { ResponseWriter = HealthCheckResponseWriter.WriteAsync });

    await app.Services.InitializeDatabaseAsync();
    await app.RunAsync();
}
catch (Exception ex) when (ex is not HostAbortedException)
{
    Log.Fatal(ex, "Ứng dụng dừng bất thường khi khởi động");
    throw;
}
finally
{
    await Log.CloseAndFlushAsync();
}

/// <summary>Cho WebApplicationFactory trong test.</summary>
public partial class Program;
