using Microsoft.AspNetCore.Mvc;
using VinFast.Application.Dtos;
using VinFast.Application.Services;

namespace VinFast.Api.Controllers;

[ApiController]
[Route("api/cars")]
[Produces("application/json")]
public sealed class CarsController(CarService cars) : ControllerBase
{
    /// <summary>Danh sách mẫu xe, lọc theo loại (SUV | Mini | MPV, không phân biệt hoa thường).</summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<CarSummaryDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    public async Task<ActionResult<IReadOnlyList<CarSummaryDto>>> GetAll([FromQuery] string? type, CancellationToken cancellationToken) =>
        Ok(await cars.GetAllAsync(type, cancellationToken));

    /// <summary>Chi tiết một mẫu xe theo slug.</summary>
    [HttpGet("{slug}")]
    [ProducesResponseType<CarDetailDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    public async Task<ActionResult<CarDetailDto>> GetBySlug(string slug, CancellationToken cancellationToken) =>
        Ok(await cars.GetBySlugAsync(slug, cancellationToken));
}
