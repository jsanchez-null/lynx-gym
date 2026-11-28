// -----------------------------------------------------------------------------
// PromosController.cs – Paul (Semana 3)
// -----------------------------------------------------------------------------
using Microsoft.AspNetCore.Mvc;
using LynxGym.Api.Models.DTOs;
using LynxGym.Api.Services;

namespace LynxGym.Api.Controllers;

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
    public async Task<ActionResult<ApiResponse<PromoDto>>> Crear([FromBody] PromoDto dto)
    {
        var result = await _service.CrearAsync(dto);
        if (!result.Ok)
            return BadRequest(result);
        return CreatedAtAction(nameof(GetVigentes), new { id = result.Data?.Id }, result);
    }

    // PUT /api/promos/{id}
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ApiResponse<PromoDto>>> Actualizar(int id, [FromBody] PromoDto dto)
    {
        var result = await _service.ActualizarAsync(id, dto);
        if (!result.Ok)
            return BadRequest(result);
        return Ok(result);
    }

    // DELETE /api/promos/{id}
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ApiResponse<object>>> Eliminar(int id)
    {
        var result = await _service.EliminarAsync(id);
        if (!result.Ok)
            return BadRequest(result);
        return Ok(result);
    }
}
