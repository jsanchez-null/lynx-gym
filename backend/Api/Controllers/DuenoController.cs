// -----------------------------------------------------------------------------
// DuenoController.cs – Paul (Semana 3)
// -----------------------------------------------------------------------------
using Microsoft.AspNetCore.Mvc;
using LynxGym.Api.Models.DTOs;
using LynxGym.Api.Services;

namespace LynxGym.Api.Controllers;

[ApiController]
[Route("api/dueno")]
public class DuenoController : ControllerBase
{
    private readonly IDuenoService _service;

    public DuenoController(IDuenoService service)
    {
        _service = service;
    }

    // GET /api/dueno/ventas?periodo=mes|semana|dia
    [HttpGet("ventas")]
    public async Task<ActionResult<ApiResponse<VentasResumenDto>>> GetVentas([FromQuery] string periodo)
    {
        var result = await _service.GetResumenAsync(periodo);
        if (!result.Ok)
            return BadRequest(result);
        return Ok(result);
    }
}
