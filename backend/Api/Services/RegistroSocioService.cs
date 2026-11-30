using System.Net.Mail;
using Api.Middleware;
using Api.Models;
using Api.Models.DTOs;
using Api.Repositories;

namespace Api.Services;

public class RegistroSocioService
{
    private static readonly HashSet<string> TiposValidos = ["mensual", "anual", "familiar"];
    private static readonly HashSet<string> MetodosValidos =
        ["efectivo", "credito", "debito", "transferencia"];

    private readonly IUsuarioRepository _usuarioRepo;
    private readonly IRegistroSocioRepository _registroRepo;
    private readonly IPromoRepository _promoRepo;

    public RegistroSocioService(
        IUsuarioRepository usuarioRepo,
        IRegistroSocioRepository registroRepo,
        IPromoRepository promoRepo)
    {
        _usuarioRepo = usuarioRepo;
        _registroRepo = registroRepo;
        _promoRepo = promoRepo;
    }

    public async Task<RegistroSocioDto> CrearAsync(RegistrarSocioCompletoRequest request, int registradoPor)
    {
        var nombre = request.Nombre?.Trim() ?? "";
        var correo = request.Correo?.Trim().ToLowerInvariant() ?? "";
        var contrasena = request.Contrasena ?? "";
        var telefono = string.IsNullOrWhiteSpace(request.Telefono) ? null : request.Telefono.Trim();
        var tipo = request.Tipo?.Trim().ToLowerInvariant() ?? "";
        var metodo = request.Metodo?.Trim().ToLowerInvariant() ?? "";
        var hoy = DateOnly.FromDateTime(DateTime.Today);

        if (nombre.Length is 0 or > 120 ||
            correo.Length is 0 or > 150 ||
            !MailAddress.TryCreate(correo, out var correoParseado) ||
            !string.Equals(correoParseado.Address, correo, StringComparison.OrdinalIgnoreCase) ||
            contrasena.Length is < 8 or > 72 ||
            telefono is { Length: > 20 } ||
            !TiposValidos.Contains(tipo) ||
            !MetodosValidos.Contains(metodo) ||
            request.Monto <= 0 ||
            request.Monto > 99999999.99m ||
            decimal.Round(request.Monto, 2) != request.Monto ||
            registradoPor <= 0)
        {
            throw new ApiException(StatusCodes.Status400BadRequest, "Revisa los datos del socio, membresía y pago.");
        }

        if (await _usuarioRepo.GetByCorreoAsync(correo) is not null)
        {
            throw new ApiException(StatusCodes.Status409Conflict, "Ya existe un usuario con ese correo.");
        }

        Promo? promo = null;
        if (request.PromoId.HasValue)
        {
            promo = await _promoRepo.GetByIdAsync(request.PromoId.Value);
            if (promo is null ||
                !string.Equals(promo.Estado, "vigente", StringComparison.OrdinalIgnoreCase) ||
                promo.FechaInicio > hoy ||
                promo.FechaFin < hoy)
            {
                throw new ApiException(StatusCodes.Status400BadRequest, "La promoción seleccionada ya no está vigente.");
            }
        }

        var usuario = new Usuario
        {
            Nombre = nombre,
            Correo = correo,
            ContrasenaHash = BCrypt.Net.BCrypt.HashPassword(contrasena),
            Rol = "socio",
            Telefono = telefono
        };
        var membresia = new Membresia
        {
            Tipo = tipo,
            PromoId = request.PromoId,
            FechaInicio = hoy,
            FechaFin = tipo == "anual" ? hoy.AddYears(1) : hoy.AddMonths(1),
            Estado = "activa",
            CodigoQr = $"LYNX-{Guid.NewGuid():N}".ToUpperInvariant()[..17]
        };
        var pago = new Pago
        {
            Monto = request.Monto,
            FechaPago = hoy,
            Metodo = metodo,
            RegistradoPor = registradoPor
        };

        (Usuario Usuario, Membresia Membresia, Pago Pago) resultado;
        try
        {
            resultado = await _registroRepo.CrearSocioCompletoAsync(usuario, membresia, pago);
        }
        catch (CorreoDuplicadoException)
        {
            throw new ApiException(StatusCodes.Status409Conflict, "Ya existe un usuario con ese correo.");
        }

        var diasRestantes = Math.Max(0, resultado.Membresia.FechaFin.DayNumber - hoy.DayNumber);
        return new RegistroSocioDto
        {
            Usuario = new UsuarioDto
            {
                Id = resultado.Usuario.Id,
                Nombre = resultado.Usuario.Nombre,
                Correo = resultado.Usuario.Correo,
                Rol = resultado.Usuario.Rol,
                Telefono = resultado.Usuario.Telefono
            },
            Membresia = new MembresiaDto
            {
                Id = resultado.Membresia.Id,
                Tipo = resultado.Membresia.Tipo,
                PromoTitulo = promo?.Titulo,
                FechaInicio = resultado.Membresia.FechaInicio,
                FechaFin = resultado.Membresia.FechaFin,
                Estado = resultado.Membresia.Estado,
                DiasRestantes = diasRestantes,
                CodigoQr = resultado.Membresia.CodigoQr
            },
            MontoCobrado = resultado.Pago.Monto,
            Metodo = resultado.Pago.Metodo
        };
    }
}
