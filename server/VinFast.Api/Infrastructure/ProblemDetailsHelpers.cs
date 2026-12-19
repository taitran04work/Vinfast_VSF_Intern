using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using VinFast.Application.Validation;

namespace VinFast.Api.Infrastructure;

public static class ProblemDetailsHelpers
{
    public const string ValidationTitle = "Dữ liệu không hợp lệ.";

    private static readonly Dictionary<int, string> VietnameseTitles = new()
    {
        [400] = "Yêu cầu không hợp lệ.",
        [401] = "Không có quyền truy cập.",
        [403] = "Bị từ chối truy cập.",
        [404] = "Không tìm thấy tài nguyên.",
        [405] = "Phương thức không được hỗ trợ.",
        [409] = "Xung đột dữ liệu.",
        [413] = "Dữ liệu gửi lên quá lớn.",
        [415] = "Định dạng dữ liệu không được hỗ trợ.",
        [429] = "Quá nhiều yêu cầu.",
        [500] = "Đã xảy ra lỗi hệ thống.",
        [503] = "Dịch vụ tạm thời không khả dụng.",
    };

    public static string TitleFor(int status) =>
        VietnameseTitles.TryGetValue(status, out var title) ? title : "Đã xảy ra lỗi.";

    public static string TypeFor(int status) => status switch
    {
        400 => "https://tools.ietf.org/html/rfc9110#section-15.5.1",
        401 => "https://tools.ietf.org/html/rfc9110#section-15.5.2",
        404 => "https://tools.ietf.org/html/rfc9110#section-15.5.5",
        409 => "https://tools.ietf.org/html/rfc9110#section-15.5.10",
        429 => "https://tools.ietf.org/html/rfc6585#section-4",
        _ => "https://tools.ietf.org/html/rfc9110#section-15.6.1",
    };

    public static string TraceId(HttpContext httpContext) => Activity.Current?.Id ?? httpContext.TraceIdentifier;

    public static ProblemDetails Create(HttpContext httpContext, int status, string? title = null, string? detail = null)
    {
        var problem = new ProblemDetails
        {
            Status = status,
            Title = title ?? TitleFor(status),
            Detail = detail,
            Type = TypeFor(status),
            Instance = httpContext.Request.Path,
        };
        problem.Extensions["traceId"] = TraceId(httpContext);
        return problem;
    }

    public static ValidationProblemDetails CreateValidation(HttpContext httpContext, IDictionary<string, string[]> errors)
    {
        var problem = new ValidationProblemDetails(errors)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = ValidationTitle,
            Type = TypeFor(400),
            Instance = httpContext.Request.Path,
        };
        problem.Extensions["traceId"] = TraceId(httpContext);
        return problem;
    }

    /// <summary>
    /// Lỗi model binding (JSON sai định dạng, enum lạ, query không phải số…) → khóa camelCase, thông điệp tiếng Việt.
    /// </summary>
    public static IActionResult InvalidModelState(ActionContext context)
    {
        var bodyParameterNames = context.ActionDescriptor.Parameters
            .Where(p => p.BindingInfo?.BindingSource == BindingSource.Body)
            .Select(p => p.Name)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var errors = new Dictionary<string, string[]>();
        foreach (var (key, entry) in context.ModelState)
        {
            if (entry.Errors.Count == 0)
            {
                continue;
            }

            string field;
            string message;
            if (string.IsNullOrEmpty(key) || key == "$" || bodyParameterNames.Contains(key))
            {
                field = "body";
                message = "Dữ liệu gửi lên không đúng định dạng JSON.";
            }
            else
            {
                var path = key.StartsWith("$.", StringComparison.Ordinal) ? key[2..] : key;
                foreach (var name in bodyParameterNames)
                {
                    if (path.StartsWith(name + ".", StringComparison.OrdinalIgnoreCase))
                    {
                        path = path[(name.Length + 1)..];
                    }
                }

                field = ValidatorExtensions.ToCamelCase(path);
                message = "Giá trị không hợp lệ.";
            }

            errors[field] = [message];
        }

        return new BadRequestObjectResult(CreateValidation(context.HttpContext, errors))
        {
            ContentTypes = { "application/problem+json" },
        };
    }
}
