using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using VinFast.Api.Infrastructure;
using VinFast.Application.Dtos;
using VinFast.Application.Services;

namespace VinFast.Api.Controllers;

[ApiController]
[Route("api/registrations")]
[Produces("application/json")]
public sealed class RegistrationsController(RegistrationService registrations) : ControllerBase
{
    /// <summary>
    /// Đăng ký lái thử / đặt cọc. 201 khi tạo mới; gửi lại cùng idempotencyKey → 200 với cùng kết quả.
    /// </summary>
    [HttpPost]
    [EnableRateLimiting(RateLimitingSetup.RegistrationsPolicy)]
    [ProducesResponseType<RegistrationResult>(StatusCodes.Status201Created)]
    [ProducesResponseType<RegistrationResult>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests, "application/problem+json")]
    public async Task<ActionResult<RegistrationResult>> Create([FromBody] CreateRegistrationRequest request, CancellationToken cancellationToken)
    {
        var outcome = await registrations.CreateAsync(request, cancellationToken);
        return outcome.Created
            ? StatusCode(StatusCodes.Status201Created, outcome.Result)
            : Ok(outcome.Result);
    }

    /// <summary>Danh sách đăng ký (admin, header X-Api-Key).</summary>
    [HttpGet]
    [RequireApiKey]
    [ProducesResponseType<PagedResult<RegistrationListItem>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized, "application/problem+json")]
    public async Task<ActionResult<PagedResult<RegistrationListItem>>> GetPaged(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default) =>
        Ok(await registrations.GetPagedAsync(page, pageSize, cancellationToken));
}
