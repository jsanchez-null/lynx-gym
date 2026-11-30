using Api.Models;

namespace Api.Repositories;

public class InMemoryPromoRepository : IPromoRepository
{
    private readonly List<Promo> _promos =
    [
        new Promo
        {
            Id = 1,
            Titulo = "Promo de bienvenida",
            Descripcion = "Descuento para nuevos socios.",
            Descuento = 10m,
            FechaInicio = DateOnly.FromDateTime(DateTime.Today),
            FechaFin = DateOnly.FromDateTime(DateTime.Today.AddMonths(1)),
            CreadoPor = 1,
            Estado = "vigente"
        }
    ];
    private int _nextId = 2;
    private readonly object _lock = new();

    public Task<IReadOnlyList<Promo>> GetVigentesAsync(DateOnly hoy)
    {
        lock (_lock)
        {
            IReadOnlyList<Promo> vigentes = _promos
                .Where(promo => promo.Estado == "vigente"
                                && promo.FechaInicio <= hoy
                                && promo.FechaFin >= hoy)
                .OrderBy(promo => promo.FechaFin)
                .ThenBy(promo => promo.Titulo)
                .ToList();

            return Task.FromResult(vigentes);
        }
    }

    public Task<Promo?> GetByIdAsync(int id)
    {
        lock (_lock)
        {
            return Task.FromResult(_promos.FirstOrDefault(promo => promo.Id == id));
        }
    }

    public Task AddAsync(Promo promo)
    {
        lock (_lock)
        {
            promo.Id = _nextId++;
            _promos.Add(promo);
        }

        return Task.CompletedTask;
    }

    public Task UpdateAsync(Promo promo)
    {
        lock (_lock)
        {
            var index = _promos.FindIndex(item => item.Id == promo.Id);
            if (index < 0)
            {
                throw new KeyNotFoundException($"No se encontró la promoción {promo.Id}.");
            }

            _promos[index] = promo;
        }

        return Task.CompletedTask;
    }

    public Task DeleteAsync(int id)
    {
        lock (_lock)
        {
            _promos.RemoveAll(promo => promo.Id == id);
        }

        return Task.CompletedTask;
    }
}
