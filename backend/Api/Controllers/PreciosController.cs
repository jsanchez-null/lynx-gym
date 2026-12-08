using Api.Models.DTOs;
using Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers;

[ApiController]
[Route("api/precios")]
public class PreciosController : ControllerBase
{
    private readonly PreciosMembresiaService _preciosService;

    public PreciosController(PreciosMembresiaService preciosService)
    {
        _preciosService = preciosService;
    }

    [HttpGet]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<PrecioMembresiaDto>>>> Obtener()
    {
        var precios = await _preciosService.ObtenerAsync();
        return Ok(ApiResponse<IReadOnlyList<PrecioMembresiaDto>>.Success(precios));
    }

    [HttpPut]
    [Authorize(Roles = "administrador")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<PrecioMembresiaDto>>>> Actualizar(
        [FromBody] ActualizarPreciosRequest request)
    {
        var precios = await _preciosService.ActualizarAsync(request);
        return Ok(ApiResponse<IReadOnlyList<PrecioMembresiaDto>>.Success(precios));
    }

    [HttpPost]
    [Authorize(Roles = "administrador")]
    public async Task<ActionResult<ApiResponse<PrecioMembresiaDto>>> Crear(
        [FromBody] PlanMembresiaRequest request)
    {
        var creado = await _preciosService.CrearAsync(request);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<PrecioMembresiaDto>.Success(creado));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "administrador")]
    public async Task<ActionResult<ApiResponse<PrecioMembresiaDto>>> ActualizarPlan(
        int id,
        [FromBody] PlanMembresiaRequest request)
    {
        var actualizado = await _preciosService.ActualizarPlanAsync(id, request);
        return Ok(ApiResponse<PrecioMembresiaDto>.Success(actualizado));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "administrador")]
    public async Task<ActionResult<ApiResponse<object>>> Eliminar(int id)
    {
        await _preciosService.EliminarAsync(id);
        return Ok(ApiResponse<object>.Success(new { eliminado = true }));
    }
}
