using Api.Middleware;
using Api.Models;
using Api.Models.DTOs;
using Api.Repositories;

namespace Api.Services;

public class PreciosMembresiaService
{
    private static readonly string[] TiposEnOrden = ["mensual", "anual", "familiar"];
    private static readonly HashSet<string> TiposValidos = new(TiposEnOrden, StringComparer.Ordinal);
    private readonly IPrecioMembresiaRepository _precioRepo;

    public PreciosMembresiaService(IPrecioMembresiaRepository precioRepo)
    {
        _precioRepo = precioRepo;
    }

    public async Task<IReadOnlyList<PrecioMembresiaDto>> ObtenerAsync()
    {
        var precios = await _precioRepo.GetAllAsync();
        return Ordenar(precios.Select(precio => new PrecioMembresiaDto
        {
            Tipo = precio.Tipo,
            Monto = precio.Monto
        }));
    }

    public async Task<IReadOnlyList<PrecioMembresiaDto>> ActualizarAsync(ActualizarPreciosRequest request)
    {
        if (request is null ||
            request.Precios is null ||
            request.Precios.Count != TiposEnOrden.Length ||
            request.Precios.Any(precio =>
                precio is null ||
                string.IsNullOrWhiteSpace(precio.Tipo) ||
                !TiposValidos.Contains(precio.Tipo.Trim().ToLowerInvariant()) ||
                precio.Monto <= 0 ||
                precio.Monto > 99999999.99m ||
                decimal.Round(precio.Monto, 2) != precio.Monto) ||
            request.Precios
                .GroupBy(precio => precio.Tipo.Trim().ToLowerInvariant(), StringComparer.Ordinal)
                .Any(group => group.Count() != 1))
        {
            throw new ApiException(StatusCodes.Status400BadRequest, "Envía un precio válido para cada plan.");
        }

        var precios = request.Precios
            .Select(precio => new PrecioMembresia
            {
                Tipo = precio.Tipo.Trim().ToLowerInvariant(),
                Monto = precio.Monto
            })
            .ToList();

        await _precioRepo.UpdateAllAsync(precios);
        return Ordenar(precios.Select(precio => new PrecioMembresiaDto
        {
            Tipo = precio.Tipo,
            Monto = precio.Monto
        }));
    }

    private static IReadOnlyList<PrecioMembresiaDto> Ordenar(IEnumerable<PrecioMembresiaDto> precios)
    {
        var orden = TiposEnOrden
            .Select((tipo, index) => (tipo, index))
            .ToDictionary(item => item.tipo, item => item.index, StringComparer.Ordinal);
        return precios.OrderBy(precio => orden.GetValueOrDefault(precio.Tipo, int.MaxValue)).ToList();
    }
}
