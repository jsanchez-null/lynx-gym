using Api.Models;

namespace Api.Repositories;

public interface IMembresiaRepository
{
    Task<Membresia?> GetByUsuarioIdAsync(int usuarioId);
    Task<Membresia?> GetByCodigoQrAsync(string codigoQr);
    Task<string?> GetPromoTituloByIdAsync(int promoId);
    Task<Membresia> CreateOrRenewWithPagoAsync(Membresia membresia, Pago pago);
    Task<int> CountActivasAsync();
}
