using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.RateLimiting;

namespace VinFast.Api.Infrastructure;

public static class RateLimitingSetup
{
    public const string RegistrationsPolicy = "registrations";
    public const string QuotesPolicy = "quotes";

    /// <summary>Fixed window theo IP client cho các endpoint POST. Cấu hình ở mục <c>RateLimiting</c>.</summary>
    public static IServiceCollection AddVinFastRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            AddFixedWindowPolicy(options, RegistrationsPolicy, configuration.GetSection("RateLimiting:Registrations"), 10);
            AddFixedWindowPolicy(options, QuotesPolicy, configuration.GetSection("RateLimiting:Quotes"), 120);

            options.OnRejected = async (context, cancellationToken) =>
            {
                var http = context.HttpContext;
                var detail = "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.";
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    var seconds = (int)Math.Ceiling(retryAfter.TotalSeconds);
                    http.Response.Headers.RetryAfter = seconds.ToString(CultureInfo.InvariantCulture);
                    detail = $"Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau {seconds} giây.";
                }

                var problemDetailsService = http.RequestServices.GetRequiredService<IProblemDetailsService>();
                await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
                {
                    HttpContext = http,
                    ProblemDetails = ProblemDetailsHelpers.Create(http, StatusCodes.Status429TooManyRequests, detail: detail),
                });
            };
        });

        return services;
    }

    private static void AddFixedWindowPolicy(RateLimiterOptions options, string name, IConfigurationSection section, int defaultPermitLimit)
    {
        var permitLimit = section.GetValue("PermitLimit", defaultPermitLimit);
        var window = TimeSpan.FromSeconds(section.GetValue("WindowSeconds", 60));

        options.AddPolicy(name, http => RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimit,
                Window = window,
                QueueLimit = 0,
                AutoReplenishment = true,
            }));
    }
}
