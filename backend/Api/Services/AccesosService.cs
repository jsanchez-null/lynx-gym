using LynxGym.Api.Models;
using LynxGym.Api.Models.DTOs;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace LynxGym.Api.Services;

public interface IAccesosService
{
    Task<ApiResponse<AccesoDto>> CheckInAsync(string codigoQr);
    Task<ApiResponse<AccesoDto>> CheckOutAsync(string codigoQr);
    Task<ApiResponse<List<AccesoDto>>> GetActivosAsync();
    Task<ApiResponse<int>> GetAforoAsync();
}

public class AccesosService : IAccesosService
{
    private static readonly List<Acceso> _accesos = new();
    private readonly IAccesosRepository _repo;

    public AccesosService(IAccesosRepository repo)
    {
        _repo = repo;
    }

    public async Task<ApiResponse<AccesoDto>> CheckInAsync(string codigoQr)
    {
        // Busca la membresía por QR (simplificado: asumimos que existe una membresía con ese QR)
        var membresia = await _repo.GetMembresiaByQrAsync(codigoQr);
        if (membresia == null)
            return new ApiResponse<AccesoDto> { Ok = false, Data = null, Error = "Código QR no encontrado" };

        var acceso = new Acceso
        {
            Id = _accesos.Count + 1,
            MembresiaId = membresia.Id,
            FechaHoraEntrada = DateTime.UtcNow,
            FechaHoraSalida = null
        };
        _accesos.Add(acceso);
        await _repo.AddAccesoAsync(acceso);
        var dto = new AccesoDto { Id = acceso.Id, MembresiaId = acceso.MembresiaId, FechaHoraEntrada = acceso.FechaHoraEntrada, FechaHoraSalida = null };
        return new ApiResponse<AccesoDto> { Ok = true, Data = dto };
    }

    public async Task<ApiResponse<AccesoDto>> CheckOutAsync(string codigoQr)
    {
        var acceso = _accesos.FirstOrDefault(a => a.FechaHoraSalida == null && _repo.GetMembresiaByIdAsync(a.MembresiaId).Result?.CodigoQr == codigoQr);
        if (acceso == null)
            return new ApiResponse<AccesoDto> { Ok = false, Data = null, Error = "No hay registro activo para ese QR" };
        acceso.FechaHoraSalida = DateTime.UtcNow;
        await _repo.UpdateAccesoAsync(acceso);
        var dto = new AccesoDto { Id = acceso.Id, MembresiaId = acceso.MembresiaId, FechaHoraEntrada = acceso.FechaHoraEntrada, FechaHoraSalida = acceso.FechaHoraSalida };
        return new ApiResponse<AccesoDto> { Ok = true, Data = dto };
    }

    public Task<ApiResponse<List<AccesoDto>>> GetActivosAsync()
    {
        var activos = _accesos.Where(a => a.FechaHoraSalida == null)
            .Select(a => new AccesoDto { Id = a.Id, MembresiaId = a.MembresiaId, FechaHoraEntrada = a.FechaHoraEntrada, FechaHoraSalida = null })
            .ToList();
        return Task.FromResult(new ApiResponse<List<AccesoDto>> { Ok = true, Data = activos });
    }

    public Task<ApiResponse<int>> GetAforoAsync()
    {
        int count = _accesos.Count(a => a.FechaHoraSalida == null);
        return Task.FromResult(new ApiResponse<int> { Ok = true, Data = count });
    }
}
