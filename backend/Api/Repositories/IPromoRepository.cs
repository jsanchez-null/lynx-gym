using Api.Models;

namespace Api.Repositories;

public interface IPromoRepository
{
    Task<IReadOnlyList<Promo>> GetVigentesAsync(DateOnly hoy);
    Task<Promo?> GetByIdAsync(int id);
    Task AddAsync(Promo promo);
    Task UpdateAsync(Promo promo);
    Task DeleteAsync(int id);
}
