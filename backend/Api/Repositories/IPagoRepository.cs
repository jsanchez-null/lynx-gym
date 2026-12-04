using Api.Models;

namespace Api.Repositories;

public interface IPagoRepository
{
    Task<decimal> GetTotalAsync(string periodo);
    Task<Pago?> GetUltimoPagoPorMembresiaAsync(int membresiaId);
}
