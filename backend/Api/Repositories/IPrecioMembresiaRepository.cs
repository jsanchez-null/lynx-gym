using Api.Models;

namespace Api.Repositories;

public interface IPrecioMembresiaRepository
{
    Task<IReadOnlyList<PrecioMembresia>> GetAllAsync();
    Task UpdateAllAsync(IReadOnlyList<PrecioMembresia> precios);
}
