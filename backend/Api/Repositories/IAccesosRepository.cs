using System.Collections.Generic;
using System.Threading.Tasks;
using Api.Models;

namespace Api.Repositories;

public interface IAccesosRepository
{
    Task<Acceso?> GetByIdAsync(int id);
    Task AddAsync(Acceso acceso);
    Task UpdateAsync(Acceso acceso);
    Task<Membresia?> GetMembresiaByQrAsync(string codigoQr);
    Task<List<Acceso>> GetActivosAsync();
    Task<List<Acceso>> GetUltimosPorMembresiaAsync(int membresiaId, int limite = 10);
    Task<int> GetAforoAsync();
    Task<int> CountActivosAsync();
}
