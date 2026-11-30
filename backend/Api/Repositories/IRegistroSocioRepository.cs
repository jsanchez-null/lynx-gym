using Api.Models;

namespace Api.Repositories;

public interface IRegistroSocioRepository
{
    Task<(Usuario Usuario, Membresia Membresia, Pago Pago)> CrearSocioCompletoAsync(
        Usuario usuario,
        Membresia membresia,
        Pago pago);
}
