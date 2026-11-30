// -----------------------------------------------------------------------------
// AccesosController.cs – Paul (Semana 3)
// -----------------------------------------------------------------------------
using Microsoft.AspNetCore.Mvc;
using Api.Models.DTOs;
using Api.Services;
using Microsoft.AspNetCore.Authorization;

namespace Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AccesosController : ControllerBase
{
    private readonly IAccesosService _service;

    public AccesosController(IAccesosService service)
    {
        _service = service;
    }

    // POST /api/accesos/check-in
    [HttpPost("check-in")]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<AccesoDto>>> CheckIn([FromBody] CheckInRequest request)
    {
        var result = await _service.CheckInAsync(request.CodigoQr);
        if (!result.Ok)
            return BadRequest(result);
        return Ok(result);
    }

    // POST /api/accesos/check-out
    [HttpPost("check-out")]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<AccesoDto>>> CheckOut([FromBody] CheckOutRequest request)
    {
        var result = await _service.CheckOutAsync(request.CodigoQr);
        if (!result.Ok)
            return BadRequest(result);
        return Ok(result);
    }

    // GET /api/accesos/activos
    [HttpGet("activos")]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<List<AccesoDto>>>> GetActivos()
    {
        var result = await _service.GetActivosAsync();
        return Ok(result);
    }

    // GET /api/aforo
    [HttpGet("/api/aforo")]
    [Authorize]
    public async Task<ActionResult<ApiResponse<int>>> GetAforo()
    {
        var result = await _service.GetAforoAsync();
        return Ok(result);
    }
}
