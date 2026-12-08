using Api.Models;

namespace Api.Repositories;

public interface IPrecioMembresiaRepository
{
    Task<IReadOnlyList<PrecioMembresia>> GetAllAsync();
    Task<PrecioMembresia?> GetByIdAsync(int id);
    Task<PrecioMembresia?> GetByTipoAsync(string tipo);
    Task<PrecioMembresia> CreateAsync(PrecioMembresia precio);
    Task<PrecioMembresia?> UpdateAsync(PrecioMembresia precio);
    Task<bool> DeleteAsync(int id);
    Task<IReadOnlyList<PrecioMembresia>> GetActivosAsync();
    Task UpdateAllAsync(IReadOnlyList<PrecioMembresia> precios);
}
