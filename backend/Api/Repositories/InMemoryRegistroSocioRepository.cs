using Api.Models;

namespace Api.Repositories;

public class InMemoryRegistroSocioRepository : IRegistroSocioRepository
{
    private readonly InMemoryUsuarioRepository _usuarios;
    private readonly InMemoryMembresiaRepository _membresias;
    private readonly SemaphoreSlim _registrationLock = new(1, 1);

    public InMemoryRegistroSocioRepository(
        InMemoryUsuarioRepository usuarios,
        InMemoryMembresiaRepository membresias)
    {
        _usuarios = usuarios;
        _membresias = membresias;
    }

    public async Task<(Usuario Usuario, Membresia Membresia, Pago Pago)> CrearSocioCompletoAsync(
        Usuario usuario,
        Membresia membresia,
        Pago pago)
    {
        await _registrationLock.WaitAsync();
        try
        {
            if (await _usuarios.GetByCorreoAsync(usuario.Correo) is not null)
            {
                throw new CorreoDuplicadoException();
            }

            var usuarioCreado = await _usuarios.CreateAsync(usuario);
            membresia.UsuarioId = usuarioCreado.Id;

            try
            {
                var membresiaGuardada = await _membresias.CreateOrRenewWithPagoAsync(membresia, pago);
                return (usuarioCreado, membresiaGuardada, pago);
            }
            catch
            {
                await _usuarios.DeleteByIdAsync(usuarioCreado.Id);
                throw;
            }
        }
        finally
        {
            _registrationLock.Release();
        }
    }
}
