using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;

namespace VinFast.Api.Infrastructure;

public sealed class AdminOptions
{
    public const string SectionName = "Admin";

    /// <summary>Khóa admin. Dev: appsettings.Development.json; Production: biến môi trường Admin__ApiKey.</summary>
    public string ApiKey { get; set; } = string.Empty;
}

/// <summary>Yêu cầu header <c>X-Api-Key</c> khớp <c>Admin:ApiKey</c>.</summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class RequireApiKeyAttribute() : TypeFilterAttribute(typeof(ApiKeyAuthorizationFilter));

public sealed partial class ApiKeyAuthorizationFilter(IOptionsMonitor<AdminOptions> options, ILogger<ApiKeyAuthorizationFilter> logger)
    : IAuthorizationFilter
{
    public const string HeaderName = "X-Api-Key";

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        var configuredKey = options.CurrentValue.ApiKey;
        if (string.IsNullOrWhiteSpace(configuredKey))
        {
            LogNotConfigured(logger);
            context.Result = Unauthorized(context.HttpContext);
            return;
        }

        var provided = context.HttpContext.Request.Headers[HeaderName].ToString();
        if (string.IsNullOrEmpty(provided) || !FixedTimeEquals(provided, configuredKey))
        {
            context.Result = Unauthorized(context.HttpContext);
        }
    }

    /// <summary>So sánh thời gian hằng (băm SHA-256 để không lộ độ dài khóa).</summary>
    internal static bool FixedTimeEquals(string provided, string expected) =>
        CryptographicOperations.FixedTimeEquals(
            SHA256.HashData(Encoding.UTF8.GetBytes(provided)),
            SHA256.HashData(Encoding.UTF8.GetBytes(expected)));

    private static ObjectResult Unauthorized(HttpContext httpContext) =>
        new(ProblemDetailsHelpers.Create(
            httpContext,
            StatusCodes.Status401Unauthorized,
            "Không có quyền truy cập.",
            $"Thiếu hoặc sai khóa quản trị (header {HeaderName})."))
        {
            StatusCode = StatusCodes.Status401Unauthorized,
            ContentTypes = { "application/problem+json" },
        };

    [LoggerMessage(Level = LogLevel.Warning, Message = "Admin:ApiKey chưa được cấu hình – mọi yêu cầu admin bị từ chối.")]
    private static partial void LogNotConfigured(ILogger logger);
}
