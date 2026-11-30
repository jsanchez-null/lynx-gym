// -----------------------------------------------------------------------------
// PromosController.cs – Paul (Semana 3)
// -----------------------------------------------------------------------------
using System.Security.Claims;
using Api.Middleware;
using Microsoft.AspNetCore.Mvc;
using Api.Models.DTOs;
using Api.Services;
using Microsoft.AspNetCore.Authorization;

namespace Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PromosController : ControllerBase
{
    private readonly IPromosService _service;

    public PromosController(IPromosService service)
    {
        _service = service;
    }

    // GET /api/promos – solo vigentes
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<PromoDto>>>> GetVigentes()
    {
        var result = await _service.GetVigentesAsync();
        return Ok(result);
    }

    // POST /api/promos
    [HttpPost]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<PromoDto>>> Crear([FromBody] PromoDto dto)
    {
        var result = await _service.CrearAsync(dto, GetCurrentUserId());
        if (!result.Ok)
            return BadRequest(result);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    // PUT /api/promos/{id}
    [HttpPut("{id:int}")]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<PromoDto>>> Actualizar(int id, [FromBody] PromoDto dto)
    {
        var result = await _service.ActualizarAsync(id, dto);
        if (!result.Ok)
            return BadRequest(result);
        return Ok(result);
    }

    // DELETE /api/promos/{id}
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<object>>> Eliminar(int id)
    {
        var result = await _service.EliminarAsync(id);
        if (!result.Ok)
            return BadRequest(result);
        return Ok(result);
    }

    private int GetCurrentUserId()
    {
        var rawId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(rawId, out var userId))
        {
            throw new ApiException(StatusCodes.Status401Unauthorized, "Sesión no válida.");
        }

        return userId;
    }
}
