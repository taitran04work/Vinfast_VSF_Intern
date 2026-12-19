using VinFast.Application.Dtos;
using VinFast.Application.Validation;
using VinFast.Domain.Enums;

namespace VinFast.Tests.Unit;

public class CreateRegistrationValidatorTests
{
    // 2026-12-19 10:00 giờ VN (03:00 UTC)
    private static readonly FixedTimeProvider Time = new(new DateTimeOffset(2026, 12, 19, 3, 0, 0, TimeSpan.Zero));
    private readonly CreateRegistrationRequestValidator _validator = new(Time);

    private static CreateRegistrationRequest Valid() => new(
        Type: RegistrationType.TestDrive,
        FullName: "Nguyễn Văn An",
        Phone: "0912345678",
        Email: "an.nguyen@example.com",
        Province: "Hà Nội",
        CarSlug: "vf-8",
        PreferredDate: "2026-12-20",
        Note: null,
        VersionId: null,
        ColorId: null,
        BatteryOption: null,
        IdempotencyKey: Guid.NewGuid().ToString());

    [Fact]
    public void Valid_test_drive_passes() => Assert.True(_validator.Validate(Valid()).IsValid);

    [Theory]
    [InlineData("0912345678")]
    [InlineData("0387654321")]
    [InlineData("0567891234")]
    [InlineData("0701234567")]
    [InlineData("0812345678")]
    [InlineData("+84912345678")]
    [InlineData("+84387654321")]
    public void Valid_phone_formats_pass(string phone)
    {
        var result = _validator.Validate(Valid() with { Phone = phone });
        Assert.DoesNotContain(result.Errors, e => e.PropertyName == "Phone");
    }

    [Theory]
    [InlineData("")]
    [InlineData("091234567")] // thiếu số
    [InlineData("09123456789")] // thừa số
    [InlineData("0212345678")] // đầu số 2
    [InlineData("0612345678")] // đầu số 6
    [InlineData("84912345678")] // thiếu dấu +
    [InlineData("+840912345678")]
    [InlineData("0912 345 678")]
    [InlineData("abcdefghij")]
    public void Invalid_phone_formats_fail(string phone)
    {
        var result = _validator.Validate(Valid() with { Phone = phone });
        Assert.Contains(result.Errors, e => e.PropertyName == "Phone");
    }

    [Fact]
    public void Deposit_requires_version_color_and_battery()
    {
        var result = _validator.Validate(Valid() with { Type = RegistrationType.Deposit });

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "VersionId");
        Assert.Contains(result.Errors, e => e.PropertyName == "ColorId");
        Assert.Contains(result.Errors, e => e.PropertyName == "BatteryOption");
        Assert.All(result.Errors, e => Assert.Contains("đặt cọc", e.ErrorMessage, StringComparison.Ordinal));
    }

    [Fact]
    public void Deposit_with_version_color_and_battery_passes()
    {
        var request = Valid() with
        {
            Type = RegistrationType.Deposit,
            VersionId = 9,
            ColorId = 25,
            BatteryOption = BatteryOption.Buy,
        };

        Assert.True(_validator.Validate(request).IsValid);
    }

    [Theory]
    [InlineData("2026-12-19", true)] // hôm nay (giờ VN)
    [InlineData("2027-03-19", true)] // +90 ngày
    [InlineData("2026-12-18", false)] // quá khứ
    [InlineData("2027-03-20", false)] // +91 ngày
    [InlineData("19/12/2026", false)] // sai định dạng
    [InlineData("", false)]
    public void Preferred_date_must_be_within_today_and_90_days(string date, bool expectedValid)
    {
        var result = _validator.Validate(Valid() with { PreferredDate = date });
        Assert.Equal(expectedValid, !result.Errors.Any(e => e.PropertyName == "PreferredDate"));
    }

    [Fact]
    public void Today_is_computed_in_vietnam_time()
    {
        // 2026-12-19 18:30 UTC = 2026-12-20 01:30 giờ VN → "2026-12-19" đã là quá khứ.
        var lateUtc = new FixedTimeProvider(new DateTimeOffset(2026, 12, 19, 18, 30, 0, TimeSpan.Zero));
        var validator = new CreateRegistrationRequestValidator(lateUtc);

        Assert.Contains(validator.Validate(Valid() with { PreferredDate = "2026-12-19" }).Errors, e => e.PropertyName == "PreferredDate");
        Assert.True(validator.Validate(Valid() with { PreferredDate = "2026-12-20" }).IsValid);
    }

    [Theory]
    [InlineData("Hà Nội", true)]
    [InlineData("TP. Hồ Chí Minh", true)]
    [InlineData("Vĩnh Long", true)]
    [InlineData("Hà Giang", false)] // đã sáp nhập sau 01/07/2025
    [InlineData("Hanoi", false)]
    [InlineData("", false)]
    public void Province_must_be_one_of_34(string province, bool expectedValid)
    {
        var result = _validator.Validate(Valid() with { Province = province });
        Assert.Equal(expectedValid, !result.Errors.Any(e => e.PropertyName == "Province"));
    }

    [Fact]
    public void Province_in_decomposed_unicode_is_accepted()
    {
        var nfd = "Hà Nội".Normalize(System.Text.NormalizationForm.FormD);
        Assert.True(_validator.Validate(Valid() with { Province = nfd }).IsValid);
    }

    [Theory]
    [InlineData("A")]
    [InlineData(" ")]
    public void Full_name_length_is_enforced(string name)
    {
        var result = _validator.Validate(Valid() with { FullName = name });
        Assert.Contains(result.Errors, e => e.PropertyName == "FullName");
        Assert.Contains(_validator.Validate(Valid() with { FullName = new string('A', 101) }).Errors, e => e.PropertyName == "FullName");
    }

    [Fact]
    public void Note_over_500_chars_and_bad_email_fail()
    {
        var result = _validator.Validate(Valid() with { Note = new string('x', 501), Email = "not-an-email" });
        Assert.Contains(result.Errors, e => e.PropertyName == "Note");
        Assert.Contains(result.Errors, e => e.PropertyName == "Email");
    }
}
