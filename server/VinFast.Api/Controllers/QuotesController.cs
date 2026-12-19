using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using VinFast.Api.Infrastructure;
using VinFast.Application.Dtos;
using VinFast.Application.Services;

namespace VinFast.Api.Controllers;

[ApiController]
[Route("api/quotes")]
[Produces("application/json")]
public sealed class QuotesController(QuoteService quotes) : ControllerBase
{
    /// <summary>Báo giá lăn bánh theo phiên bản, màu và hình thức pin.</summary>
    [HttpPost]
    [EnableRateLimiting(RateLimitingSetup.QuotesPolicy)]
    [ProducesResponseType<QuoteDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests, "application/problem+json")]
    public async Task<ActionResult<QuoteDto>> Create([FromBody] QuoteRequest request, CancellationToken cancellationToken) =>
        Ok(await quotes.CreateQuoteAsync(request, cancellationToken));
}
