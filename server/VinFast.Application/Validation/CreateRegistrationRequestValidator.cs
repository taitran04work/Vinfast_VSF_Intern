using System.Globalization;
using FluentValidation;
using VinFast.Application.Common;
using VinFast.Application.Dtos;
using VinFast.Application.Mapping;
using VinFast.Domain.Enums;

namespace VinFast.Application.Validation;

public sealed class CreateRegistrationRequestValidator : AbstractValidator<CreateRegistrationRequest>
{
    public const string PhonePattern = @"^(0|\+84)(3|5|7|8|9)\d{8}$";
    public const int MaxDaysAhead = 90;

    public CreateRegistrationRequestValidator(TimeProvider time)
    {
        RuleFor(x => x.Type)
            .NotNull().WithMessage("Vui lòng chọn loại đăng ký.")
            .IsInEnum().WithMessage("Loại đăng ký không hợp lệ.");

        RuleFor(x => x.FullName)
            .Cascade(CascadeMode.Stop)
            .Must(v => !string.IsNullOrWhiteSpace(v)).WithMessage("Vui lòng nhập họ và tên.")
            .Must(v => v!.Trim().Length is >= 2 and <= 100).WithMessage("Họ và tên phải từ 2 đến 100 ký tự.");

        RuleFor(x => x.Phone)
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage("Vui lòng nhập số điện thoại.")
            .Matches(PhonePattern).WithMessage("Số điện thoại không hợp lệ (vd: 0912345678 hoặc +84912345678).");

        RuleFor(x => x.Email)
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage("Vui lòng nhập email.")
            .MaximumLength(254).WithMessage("Email quá dài.")
            .Matches(@"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$").WithMessage("Email không hợp lệ.");

        RuleFor(x => x.Province)
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage("Vui lòng chọn tỉnh/thành phố.")
            .Must(Provinces.IsValid).WithMessage("Tỉnh/thành phố không hợp lệ.");

        RuleFor(x => x.CarSlug)
            .NotEmpty().WithMessage("Vui lòng chọn mẫu xe.")
            .MaximumLength(100).WithMessage("Mã mẫu xe không hợp lệ.");

        RuleFor(x => x.PreferredDate)
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage("Vui lòng chọn ngày mong muốn.")
            .Must(v => TryParseDate(v, out _)).WithMessage("Ngày không đúng định dạng yyyy-MM-dd.")
            .Must(v =>
            {
                if (!TryParseDate(v, out var date))
                {
                    return false;
                }

                var today = VietnamTime.Today(time);
                return date >= today && date <= today.AddDays(MaxDaysAhead);
            }).WithMessage($"Ngày mong muốn phải từ hôm nay đến {MaxDaysAhead} ngày tới.");

        RuleFor(x => x.Note)
            .MaximumLength(500).WithMessage("Ghi chú tối đa 500 ký tự.");

        RuleFor(x => x.IdempotencyKey)
            .NotEmpty().WithMessage("Thiếu mã chống gửi trùng (idempotencyKey).")
            .MaximumLength(100).WithMessage("Mã chống gửi trùng không hợp lệ.");

        When(x => x.Type == RegistrationType.Deposit, () =>
        {
            RuleFor(x => x.VersionId)
                .NotNull().WithMessage("Vui lòng chọn phiên bản khi đặt cọc.")
                .GreaterThan(0).WithMessage("Phiên bản không hợp lệ.");

            RuleFor(x => x.ColorId)
                .NotNull().WithMessage("Vui lòng chọn màu xe khi đặt cọc.")
                .GreaterThan(0).WithMessage("Màu xe không hợp lệ.");

            RuleFor(x => x.BatteryOption)
                .NotNull().WithMessage("Vui lòng chọn hình thức pin khi đặt cọc.")
                .IsInEnum().WithMessage("Hình thức pin không hợp lệ.");
        });
    }

    public static bool TryParseDate(string? value, out DateOnly date) =>
        DateOnly.TryParseExact(value, RegistrationMappings.DateFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out date);
}
