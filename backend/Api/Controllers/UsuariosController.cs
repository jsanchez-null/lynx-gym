using Api.Models.DTOs;
using Api.Services;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers;

[ApiController]
[Route("api/usuarios")]
public class UsuariosController : ControllerBase
{
    private readonly UsuarioService _usuarioService;

    public UsuariosController(UsuarioService usuarioService)
    {
        _usuarioService = usuarioService;
    }

    [HttpPost]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<UsuarioDto>>> CrearSocio([FromBody] CrearUsuarioRequest request)
    {
        var creado = await _usuarioService.CrearSocioAsync(request);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<UsuarioDto>.Success(creado));
    }

    [HttpGet("mia")]
    [Authorize]
    public async Task<ActionResult<ApiResponse<UsuarioDto>>> ObtenerMia()
    {
        var rawId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(rawId, out var usuarioId))
        {
            return Unauthorized(ApiResponse<UsuarioDto>.Fail("Sesión no válida. Vuelve a iniciar sesión."));
        }

        var usuario = await _usuarioService.ObtenerPorIdAsync(usuarioId);
        return Ok(ApiResponse<UsuarioDto>.Success(usuario));
    }

    [HttpGet("socios")]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<List<SocioResumenDto>>>> ObtenerSocios()
    {
        var socios = await _usuarioService.ObtenerSociosResumenAsync();
        return Ok(ApiResponse<List<SocioResumenDto>>.Success(socios));
    }

    [HttpGet("socios/{id:int}")]
    [Authorize(Roles = "trabajador,administrador")]
    public async Task<ActionResult<ApiResponse<SocioDetalleDto>>> ObtenerDetalleSocio(int id)
    {
        var detalle = await _usuarioService.ObtenerDetalleSocioAsync(id);
        return Ok(ApiResponse<SocioDetalleDto>.Success(detalle));
    }

    [HttpGet("mia/actividad")]
    [Authorize(Roles = "socio")]
    public async Task<ActionResult<ApiResponse<ActividadSocioDto>>> ObtenerMiActividad()
    {
        var rawId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(rawId, out var usuarioId))
        {
            return Unauthorized(ApiResponse<ActividadSocioDto>.Fail("Sesión no válida. Vuelve a iniciar sesión."));
        }

        var actividad = await _usuarioService.ObtenerActividadMiaAsync(usuarioId);
        return Ok(ApiResponse<ActividadSocioDto>.Success(actividad));
    }
}
