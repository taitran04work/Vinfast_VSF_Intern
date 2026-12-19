using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using VinFast.Application.Common;

namespace VinFast.Api.Infrastructure;

/// <summary>Ánh xạ exception → ProblemDetails (tiếng Việt). Không lộ chi tiết lỗi 500 ngoài Development.</summary>
public sealed partial class GlobalExceptionHandler(
    IProblemDetailsService problemDetailsService,
    IHostEnvironment environment,
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is OperationCanceledException && httpContext.RequestAborted.IsCancellationRequested)
        {
            // Client đã huỷ request – không cần ghi phản hồi.
            return true;
        }

        ProblemDetails problem = exception switch
        {
            RequestValidationException v => ProblemDetailsHelpers.CreateValidation(
                httpContext, v.Errors.ToDictionary(e => e.Key, e => e.Value)),
            NotFoundException nf => ProblemDetailsHelpers.Create(httpContext, StatusCodes.Status404NotFound, detail: nf.Message),
            BusinessRuleException br => ProblemDetailsHelpers.Create(httpContext, StatusCodes.Status409Conflict, detail: br.Message),
            BadHttpRequestException bad => ProblemDetailsHelpers.Create(httpContext, bad.StatusCode, detail: "Yêu cầu không hợp lệ."),
            _ => ProblemDetailsHelpers.Create(
                httpContext,
                StatusCodes.Status500InternalServerError,
                detail: environment.IsDevelopment() ? exception.ToString() : "Vui lòng thử lại sau."),
        };

        if (problem.Status >= 500)
        {
            LogUnhandled(logger, exception, httpContext.Request.Method, httpContext.Request.Path);
        }

        httpContext.Response.StatusCode = problem.Status ?? StatusCodes.Status500InternalServerError;
        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            ProblemDetails = problem,
            Exception = exception,
        });
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Lỗi không xử lý được khi gọi {Method} {Path}")]
    private static partial void LogUnhandled(ILogger logger, Exception exception, string method, string path);
}
