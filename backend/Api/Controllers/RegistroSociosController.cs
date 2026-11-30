using System.Security.Claims;
using Api.Middleware;
using Api.Models.DTOs;
using Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers;

[ApiController]
[Route("api/admin/socios")]
[Authorize(Roles = "trabajador,administrador")]
public class RegistroSociosController : ControllerBase
{
    private readonly RegistroSocioService _registroService;

    public RegistroSociosController(RegistroSocioService registroService)
    {
        _registroService = registroService;
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<RegistroSocioDto>>> Crear(
        [FromBody] RegistrarSocioCompletoRequest request)
    {
        var rawId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(rawId, out var registradoPor))
        {
            throw new ApiException(StatusCodes.Status401Unauthorized, "Sesión no válida. Vuelve a iniciar sesión.");
        }

        var registro = await _registroService.CrearAsync(request, registradoPor);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<RegistroSocioDto>.Success(registro));
    }
}
