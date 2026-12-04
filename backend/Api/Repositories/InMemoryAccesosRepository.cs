using Api.Models;

namespace Api.Repositories;

public class InMemoryAccesosRepository : IAccesosRepository
{
    private readonly IMembresiaRepository _membresias;
    private readonly List<Acceso> _accesos = [];
    private readonly object _lock = new();
    private int _nextId = 1;

    public InMemoryAccesosRepository(IMembresiaRepository membresias)
    {
        _membresias = membresias;
    }

    public Task<Acceso?> GetByIdAsync(int id)
    {
        lock (_lock)
        {
            return Task.FromResult(_accesos.FirstOrDefault(acceso => acceso.Id == id));
        }
    }

    public Task AddAsync(Acceso acceso)
    {
        lock (_lock)
        {
            acceso.Id = _nextId++;
            _accesos.Add(acceso);
        }

        return Task.CompletedTask;
    }

    public Task UpdateAsync(Acceso acceso)
    {
        lock (_lock)
        {
            var index = _accesos.FindIndex(item => item.Id == acceso.Id);
            if (index < 0)
            {
                throw new KeyNotFoundException($"No se encontró el acceso {acceso.Id}.");
            }

            _accesos[index] = acceso;
        }

        return Task.CompletedTask;
    }

    public Task<Membresia?> GetMembresiaByQrAsync(string codigoQr)
    {
        return _membresias.GetByCodigoQrAsync(codigoQr);
    }

    public Task<List<Acceso>> GetActivosAsync()
    {
        lock (_lock)
        {
            return Task.FromResult(_accesos
                .Where(acceso => acceso.FechaHoraSalida is null)
                .ToList());
        }
    }

    public Task<List<Acceso>> GetUltimosPorMembresiaAsync(int membresiaId, int limite = 10)
    {
        lock (_lock)
        {
            return Task.FromResult(_accesos
                .Where(acceso => acceso.MembresiaId == membresiaId)
                .OrderByDescending(acceso => acceso.FechaHoraEntrada)
                .Take(limite)
                .ToList());
        }
    }

    public Task<int> GetAforoAsync()
    {
        lock (_lock)
        {
            return Task.FromResult(_accesos.Count(acceso => acceso.FechaHoraSalida is null));
        }
    }

    public Task<int> CountActivosAsync()
    {
        return GetAforoAsync();
    }
}
