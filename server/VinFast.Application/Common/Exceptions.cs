namespace VinFast.Application.Common;

/// <summary>Không tìm thấy tài nguyên → 404.</summary>
public sealed class NotFoundException(string message) : Exception(message);

/// <summary>Dữ liệu gửi lên không hợp lệ → 400 ValidationProblemDetails (khóa camelCase).</summary>
public sealed class RequestValidationException : Exception
{
    public RequestValidationException(IReadOnlyDictionary<string, string[]> errors)
        : base("Dữ liệu không hợp lệ.")
    {
        Errors = errors;
    }

    public RequestValidationException(string field, string message)
        : this(new Dictionary<string, string[]> { [field] = [message] })
    {
    }

    public IReadOnlyDictionary<string, string[]> Errors { get; }
}

/// <summary>Vi phạm quy tắc nghiệp vụ không gắn với một trường cụ thể → 409.</summary>
public sealed class BusinessRuleException(string message) : Exception(message);
