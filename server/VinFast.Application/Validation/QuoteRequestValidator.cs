using FluentValidation;
using VinFast.Application.Dtos;

namespace VinFast.Application.Validation;

public sealed class QuoteRequestValidator : AbstractValidator<QuoteRequest>
{
    public QuoteRequestValidator()
    {
        RuleFor(x => x.Slug)
            .NotEmpty().WithMessage("Vui lòng chọn mẫu xe.")
            .MaximumLength(100).WithMessage("Mã mẫu xe không hợp lệ.");

        RuleFor(x => x.VersionId)
            .NotNull().WithMessage("Vui lòng chọn phiên bản.")
            .GreaterThan(0).WithMessage("Phiên bản không hợp lệ.");

        RuleFor(x => x.ColorId)
            .NotNull().WithMessage("Vui lòng chọn màu xe.")
            .GreaterThan(0).WithMessage("Màu xe không hợp lệ.");

        RuleFor(x => x.BatteryOption)
            .NotNull().WithMessage("Vui lòng chọn hình thức pin (thuê hoặc mua).")
            .IsInEnum().WithMessage("Hình thức pin không hợp lệ.");
    }
}
