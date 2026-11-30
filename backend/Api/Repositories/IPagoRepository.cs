namespace Api.Repositories;

public interface IPagoRepository
{
    Task<decimal> GetTotalAsync(string periodo);
}
