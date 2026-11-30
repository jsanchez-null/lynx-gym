using Api.Models;

namespace Api.Repositories;

public class InMemoryPrecioMembresiaRepository : IPrecioMembresiaRepository
{
    private readonly Dictionary<string, decimal> _precios = new(StringComparer.Ordinal)
    {
        ["mensual"] = 599m,
        ["anual"] = 4599m,
        ["familiar"] = 899m
    };
    private readonly object _lock = new();

    public Task<IReadOnlyList<PrecioMembresia>> GetAllAsync()
    {
        lock (_lock)
        {
            IReadOnlyList<PrecioMembresia> precios = _precios
                .OrderBy(item => item.Key, StringComparer.Ordinal)
                .Select(item => new PrecioMembresia { Tipo = item.Key, Monto = item.Value })
                .ToList();

            return Task.FromResult(precios);
        }
    }

    public Task UpdateAllAsync(IReadOnlyList<PrecioMembresia> precios)
    {
        lock (_lock)
        {
            foreach (var precio in precios)
            {
                _precios[precio.Tipo] = precio.Monto;
            }
        }

        return Task.CompletedTask;
    }
}
