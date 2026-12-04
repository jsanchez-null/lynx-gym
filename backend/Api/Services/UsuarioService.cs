using Api.Middleware;
using Api.Models;
using Api.Models.DTOs;
using Api.Repositories;

namespace Api.Services;

public class UsuarioService
{
    private readonly IUsuarioRepository _usuarioRepo;
    private readonly IMembresiaRepository _membresiaRepo;
    private readonly IPagoRepository _pagoRepo;
    private readonly IAccesosRepository _accesosRepo;

    public UsuarioService(
        IUsuarioRepository usuarioRepo,
        IMembresiaRepository membresiaRepo,
        IPagoRepository pagoRepo,
        IAccesosRepository accesosRepo)
    {
        _usuarioRepo = usuarioRepo;
        _membresiaRepo = membresiaRepo;
        _pagoRepo = pagoRepo;
        _accesosRepo = accesosRepo;
    }

    public async Task<UsuarioDto> CrearSocioAsync(CrearUsuarioRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Nombre) ||
            string.IsNullOrWhiteSpace(request.Correo) ||
            string.IsNullOrWhiteSpace(request.Contrasena))
        {
            throw new ApiException(StatusCodes.Status400BadRequest, "Faltan campos obligatorios.");
        }

        var correoNormalizado = request.Correo.Trim().ToLowerInvariant();
        var existente = await _usuarioRepo.GetByCorreoAsync(correoNormalizado);
        if (existente is not null)
        {
            throw new ApiException(StatusCodes.Status409Conflict, "Ya existe un usuario con ese correo.");
        }

        var usuario = new Usuario
        {
            Nombre = request.Nombre.Trim(),
            Correo = correoNormalizado,
            ContrasenaHash = BCrypt.Net.BCrypt.HashPassword(request.Contrasena),
            Rol = "socio",
            Telefono = string.IsNullOrWhiteSpace(request.Telefono) ? null : request.Telefono.Trim()
        };

        var creado = await _usuarioRepo.CreateAsync(usuario);

        return ToDto(creado);
    }

    public async Task<UsuarioDto> ObtenerPorIdAsync(int usuarioId)
    {
        var usuario = await _usuarioRepo.GetByIdAsync(usuarioId);
        if (usuario is null)
        {
            throw new ApiException(StatusCodes.Status404NotFound, "No se encontró el usuario.");
        }

        return ToDto(usuario);
    }

    public async Task<List<SocioResumenDto>> ObtenerSociosResumenAsync()
    {
        var socios = await _usuarioRepo.GetSociosAsync();
        var resultado = new List<SocioResumenDto>(socios.Count);

        foreach (var socio in socios)
        {
            var membresia = await _membresiaRepo.GetByUsuarioIdAsync(socio.Id);
            resultado.Add(new SocioResumenDto
            {
                Id = socio.Id,
                Nombre = socio.Nombre,
                Correo = socio.Correo,
                Telefono = socio.Telefono,
                TipoMembresia = membresia?.Tipo,
                EstadoMembresia = membresia?.Estado,
                FechaFin = membresia?.FechaFin
            });
        }

        return resultado;
    }

    public async Task<SocioDetalleDto> ObtenerDetalleSocioAsync(int usuarioId)
    {
        var usuario = await _usuarioRepo.GetByIdAsync(usuarioId);
        if (usuario is null)
        {
            throw new ApiException(StatusCodes.Status404NotFound, "No se encontró el socio.");
        }

        var membresia = await _membresiaRepo.GetByUsuarioIdAsync(usuario.Id);
        MembresiaDto? membresiaDto = null;
        UltimoPagoDto? ultimoPagoDto = null;
        var accesosDto = new List<AccesoDto>();

        if (membresia is not null)
        {
            string? promoTitulo = null;
            if (membresia.PromoId is int promoId)
            {
                promoTitulo = await _membresiaRepo.GetPromoTituloByIdAsync(promoId);
            }

            var hoy = DateOnly.FromDateTime(DateTime.Today);
            var diasRestantes = Math.Max(0, membresia.FechaFin.DayNumber - hoy.DayNumber);
            membresiaDto = new MembresiaDto
            {
                Id = membresia.Id,
                Tipo = membresia.Tipo,
                PromoTitulo = promoTitulo,
                FechaInicio = membresia.FechaInicio,
                FechaFin = membresia.FechaFin,
                Estado = membresia.Estado,
                DiasRestantes = diasRestantes,
                CodigoQr = membresia.CodigoQr
            };

            var ultimoPago = await _pagoRepo.GetUltimoPagoPorMembresiaAsync(membresia.Id);
            if (ultimoPago is not null)
            {
                ultimoPagoDto = new UltimoPagoDto
                {
                    Id = ultimoPago.Id,
                    Monto = ultimoPago.Monto,
                    FechaPago = ultimoPago.FechaPago,
                    Metodo = ultimoPago.Metodo
                };
            }

            var accesos = await _accesosRepo.GetUltimosPorMembresiaAsync(membresia.Id, 10);
            accesosDto = accesos.Select(a => new AccesoDto
            {
                Id = a.Id,
                MembresiaId = a.MembresiaId,
                FechaHoraEntrada = a.FechaHoraEntrada,
                FechaHoraSalida = a.FechaHoraSalida
            }).ToList();
        }

        return new SocioDetalleDto
        {
            Usuario = ToDto(usuario),
            Membresia = membresiaDto,
            UltimoPago = ultimoPagoDto,
            UltimosAccesos = accesosDto
        };
    }

    private static UsuarioDto ToDto(Usuario usuario) => new()
    {
        Id = usuario.Id,
        Nombre = usuario.Nombre,
        Correo = usuario.Correo,
        Rol = usuario.Rol,
        Telefono = usuario.Telefono
    };
}
