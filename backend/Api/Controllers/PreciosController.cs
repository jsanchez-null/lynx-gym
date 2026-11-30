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
}
