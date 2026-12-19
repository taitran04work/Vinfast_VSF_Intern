namespace VinFast.Application.Abstractions;

public interface IRegistrationCodeGenerator
{
    /// <summary>Sinh mã kế tiếp dạng "VF-yyyyMMdd-NNNN" cho ngày (giờ Việt Nam) đã cho.</summary>
    Task<string> NextCodeAsync(DateOnly vietnamDate, CancellationToken cancellationToken = default);
}
