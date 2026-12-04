// -----------------------------------------------------------------------------
// DuenoController.cs – Paul (Semana 3)
// -----------------------------------------------------------------------------
using Microsoft.AspNetCore.Mvc;
using Api.Models.DTOs;
using Api.Services;
using Microsoft.AspNetCore.Authorization;

namespace Api.Controllers;

[ApiController]
[Route("api/dueno")]
[Authorize(Roles = "administrador")]
public class DuenoController : ControllerBase
{
    private readonly IDuenoService _service;

    public DuenoController(IDuenoService service)
    {
        _service = service;
    }

    // GET /api/dueno/ventas?periodo=mes|semana|dia
    [HttpGet("ventas")]
    public async Task<ActionResult<ApiResponse<VentasResumenDto>>> GetVentas([FromQuery] string periodo = "mes")
    {
        var normalizado = (periodo ?? "mes").Trim().ToLowerInvariant();
        var result = await _service.GetResumenAsync(normalizado);
        if (!result.Ok)
            return BadRequest(result);
        return Ok(result);
    }
}
