using VinFast.Application.Common;

namespace VinFast.Application.Validation;

public static class Paging
{
    public const int MaxPageSize = 100;

    public static void Validate(int page, int pageSize)
    {
        var errors = new Dictionary<string, string[]>();
        if (page < 1)
        {
            errors["page"] = ["Số trang phải lớn hơn hoặc bằng 1."];
        }

        if (pageSize is < 1 or > MaxPageSize)
        {
            errors["pageSize"] = [$"Kích thước trang phải từ 1 đến {MaxPageSize}."];
        }

        if (errors.Count > 0)
        {
            throw new RequestValidationException(errors);
        }
    }
}
