using Api.Models;

namespace Api.Repositories;

public class InMemoryPrecioMembresiaRepository : IPrecioMembresiaRepository
{
    private readonly List<PrecioMembresia> _precios =
    [
        new() { Id = 1, Tipo = "mensual", Nombre = "Plan mensual", DuracionDias = 30, Monto = 599m, Activo = true },
        new() { Id = 2, Tipo = "anual", Nombre = "Plan anual", DuracionDias = 365, Monto = 4599m, Activo = true },
        new() { Id = 3, Tipo = "familiar", Nombre = "Plan familiar", DuracionDias = 30, Monto = 899m, Activo = true }
    ];
    private readonly object _lock = new();
    private int _nextId = 4;

    public Task<IReadOnlyList<PrecioMembresia>> GetAllAsync()
    {
        lock (_lock)
        {
            IReadOnlyList<PrecioMembresia> precios = _precios
                .OrderBy(item => item.Id)
                .Select(Clone)
                .ToList();

            return Task.FromResult(precios);
        }
    }

    public Task<IReadOnlyList<PrecioMembresia>> GetActivosAsync()
    {
        lock (_lock)
        {
            IReadOnlyList<PrecioMembresia> precios = _precios
                .Where(item => item.Activo)
                .OrderBy(item => item.Id)
                .Select(Clone)
                .ToList();
            return Task.FromResult(precios);
        }
    }

    public Task<PrecioMembresia?> GetByIdAsync(int id)
    {
        lock (_lock)
        {
            var precio = _precios.FirstOrDefault(item => item.Id == id);
            return Task.FromResult(precio is null ? null : Clone(precio));
        }
    }

    public Task<PrecioMembresia?> GetByTipoAsync(string tipo)
    {
        lock (_lock)
        {
            var precio = _precios.FirstOrDefault(item =>
                item.Activo && item.Tipo.Equals(tipo, StringComparison.OrdinalIgnoreCase));
            return Task.FromResult(precio is null ? null : Clone(precio));
        }
    }

    public Task<PrecioMembresia> CreateAsync(PrecioMembresia precio)
    {
        lock (_lock)
        {
            precio.Id = _nextId++;
            _precios.Add(Clone(precio));
            return Task.FromResult(Clone(precio));
        }
    }

    public Task<PrecioMembresia?> UpdateAsync(PrecioMembresia precio)
    {
        lock (_lock)
        {
            var existente = _precios.FirstOrDefault(item => item.Id == precio.Id);
            if (existente is null)
            {
                return Task.FromResult<PrecioMembresia?>(null);
            }

            _precios.Remove(existente);
            _precios.Add(Clone(precio));
            return Task.FromResult<PrecioMembresia?>(Clone(precio));
        }
    }

    public Task<bool> DeleteAsync(int id)
    {
        lock (_lock)
        {
            var existente = _precios.FirstOrDefault(item => item.Id == id);
            if (existente is null)
            {
                return Task.FromResult(false);
            }

            _precios.Remove(existente);
            return Task.FromResult(true);
        }
    }

    public Task UpdateAllAsync(IReadOnlyList<PrecioMembresia> precios)
    {
        lock (_lock)
        {
            foreach (var precio in precios)
            {
                var existente = _precios.FirstOrDefault(item =>
                    item.Tipo.Equals(precio.Tipo, StringComparison.OrdinalIgnoreCase));
                if (existente is not null)
                {
                    existente.Monto = precio.Monto;
                    existente.Nombre = string.IsNullOrWhiteSpace(precio.Nombre) ? existente.Nombre : precio.Nombre;
                    existente.DuracionDias = precio.DuracionDias > 0 ? precio.DuracionDias : existente.DuracionDias;
                    existente.Activo = precio.Activo;
                }
            }
        }

        return Task.CompletedTask;
    }

    private static PrecioMembresia Clone(PrecioMembresia item) => new()
    {
        Id = item.Id,
        Tipo = item.Tipo,
        Nombre = item.Nombre,
        DuracionDias = item.DuracionDias,
        Monto = item.Monto,
        Activo = item.Activo
    };
}
