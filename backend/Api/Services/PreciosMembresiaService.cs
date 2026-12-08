using Api.Middleware;
using Api.Models;
using Api.Models.DTOs;
using Api.Repositories;

namespace Api.Services;

public class PreciosMembresiaService
{
    private readonly IPrecioMembresiaRepository _precioRepo;

    public PreciosMembresiaService(IPrecioMembresiaRepository precioRepo)
    {
        _precioRepo = precioRepo;
    }

    public async Task<IReadOnlyList<PrecioMembresiaDto>> ObtenerAsync()
    {
        var precios = await _precioRepo.GetAllAsync();
        return precios.Select(ToDto).ToList();
    }

    public async Task<IReadOnlyList<PrecioMembresiaDto>> ObtenerActivosAsync()
    {
        var precios = await _precioRepo.GetActivosAsync();
        return precios.Select(ToDto).ToList();
    }

    public async Task<PrecioMembresiaDto> CrearAsync(PlanMembresiaRequest request)
    {
        Validar(request);
        var tipo = request.Tipo.Trim().ToLowerInvariant();
        if (await _precioRepo.GetByTipoAsync(tipo) is not null)
        {
            throw new ApiException(StatusCodes.Status409Conflict, "Ya existe un plan con ese identificador.");
        }

        var creado = await _precioRepo.CreateAsync(new PrecioMembresia
        {
            Tipo = tipo,
            Nombre = request.Nombre.Trim(),
            DuracionDias = request.DuracionDias,
            Monto = request.Monto,
            Activo = request.Activo
        });
        return ToDto(creado);
    }

    public async Task<PrecioMembresiaDto> ActualizarPlanAsync(int id, PlanMembresiaRequest request)
    {
        Validar(request);
        var existente = await _precioRepo.GetByIdAsync(id);
        if (existente is null)
        {
            throw new ApiException(StatusCodes.Status404NotFound, "No se encontró el plan.");
        }

        var tipo = request.Tipo.Trim().ToLowerInvariant();
        var duplicado = await _precioRepo.GetByTipoAsync(tipo);
        if (duplicado is not null && duplicado.Id != id)
        {
            throw new ApiException(StatusCodes.Status409Conflict, "Ya existe un plan con ese identificador.");
        }

        existente.Tipo = tipo;
        existente.Nombre = request.Nombre.Trim();
        existente.DuracionDias = request.DuracionDias;
        existente.Monto = request.Monto;
        existente.Activo = request.Activo;
        var actualizado = await _precioRepo.UpdateAsync(existente)
            ?? throw new ApiException(StatusCodes.Status404NotFound, "No se encontró el plan.");
        return ToDto(actualizado);
    }

    public async Task EliminarAsync(int id)
    {
        if (!await _precioRepo.DeleteAsync(id))
        {
            throw new ApiException(StatusCodes.Status404NotFound, "No se encontró el plan.");
        }
    }

    public async Task<IReadOnlyList<PrecioMembresiaDto>> ActualizarAsync(ActualizarPreciosRequest request)
    {
        if (request?.Precios is null)
        {
            throw new ApiException(StatusCodes.Status400BadRequest, "Envía una lista válida de planes.");
        }

        var tipos = request.Precios
            .Select(precio => precio.Tipo?.Trim().ToLowerInvariant())
            .Where(tipo => !string.IsNullOrWhiteSpace(tipo))
            .ToList();
        if (tipos.Count != request.Precios.Count ||
            tipos.Distinct(StringComparer.Ordinal).Count() != tipos.Count ||
            request.Precios.Any(precio =>
                precio.Monto <= 0 ||
                precio.Monto > 99999999.99m ||
                decimal.Round(precio.Monto, 2) != precio.Monto))
        {
            throw new ApiException(StatusCodes.Status400BadRequest, "Envía una lista válida de planes.");
        }

        foreach (var precio in request.Precios)
        {
            var tipo = precio.Tipo.Trim().ToLowerInvariant();
            var existente = await _precioRepo.GetByTipoAsync(tipo);
            if (existente is null)
            {
                await CrearAsync(new PlanMembresiaRequest
                {
                    Tipo = tipo,
                    Nombre = string.IsNullOrWhiteSpace(precio.Nombre) ? tipo : precio.Nombre.Trim(),
                    DuracionDias = precio.DuracionDias > 0 ? precio.DuracionDias : 30,
                    Monto = precio.Monto,
                    Activo = precio.Activo
                });
            }
            else
            {
                await ActualizarPlanAsync(existente.Id, new PlanMembresiaRequest
                {
                    Tipo = tipo,
                    Nombre = string.IsNullOrWhiteSpace(precio.Nombre) ? existente.Nombre : precio.Nombre.Trim(),
                    DuracionDias = precio.DuracionDias > 0 ? precio.DuracionDias : existente.DuracionDias,
                    Monto = precio.Monto,
                    Activo = precio.Activo
                });
            }
        }

        return await ObtenerAsync();
    }

    private static void Validar(PlanMembresiaRequest request)
    {
        if (request is null ||
            string.IsNullOrWhiteSpace(request.Tipo) ||
            string.IsNullOrWhiteSpace(request.Nombre) ||
            request.DuracionDias <= 0 ||
            request.DuracionDias > 3650 ||
            request.Monto <= 0 ||
            request.Monto > 99999999.99m ||
            decimal.Round(request.Monto, 2) != request.Monto)
        {
            throw new ApiException(StatusCodes.Status400BadRequest,
                "El plan necesita identificador, nombre, duración y un precio válido.");
        }
    }

    private static PrecioMembresiaDto ToDto(PrecioMembresia precio) => new()
    {
        Id = precio.Id,
        Tipo = precio.Tipo,
        Nombre = precio.Nombre,
        DuracionDias = precio.DuracionDias,
        Monto = precio.Monto,
        Activo = precio.Activo
    };
}
