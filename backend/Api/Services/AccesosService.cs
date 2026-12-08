using Api.Models;
using Api.Models.DTOs;
using Api.Repositories;

namespace Api.Services;

public interface IAccesosService
{
    Task<ApiResponse<AccesoDto>> CheckInAsync(string codigoQr);
    Task<ApiResponse<AccesoDto>> CheckOutAsync(string codigoQr);
    Task<ApiResponse<List<AccesoDto>>> GetActivosAsync();
    Task<ApiResponse<int>> GetAforoAsync();
}

public class AccesosService : IAccesosService
{
    private readonly IAccesosRepository _repo;

    public AccesosService(IAccesosRepository repo)
    {
        _repo = repo;
    }

    public async Task<ApiResponse<AccesoDto>> CheckInAsync(string codigoQr)
    {
        var qr = codigoQr?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(qr))
        {
            return ApiResponse<AccesoDto>.Fail("El código QR es obligatorio.");
        }

        var membresia = await _repo.GetMembresiaByQrAsync(qr);
        if (membresia is null)
        {
            return ApiResponse<AccesoDto>.Fail("Código QR no encontrado.");
        }

        var hoy = DateOnly.FromDateTime(DateTime.Today);
        if (!string.Equals(membresia.Estado, "activa", StringComparison.OrdinalIgnoreCase))
        {
            return ApiResponse<AccesoDto>.Fail($"La membresía no está activa (estado: {membresia.Estado}).");
        }

        if (membresia.FechaFin < hoy)
        {
            return ApiResponse<AccesoDto>.Fail("La membresía está vencida.");
        }

        var activos = await _repo.GetActivosAsync();
        if (activos.Any(acceso => acceso.MembresiaId == membresia.Id))
        {
            return ApiResponse<AccesoDto>.Fail("El socio ya tiene un acceso activo.");
        }

        var acceso = new Acceso
        {
            MembresiaId = membresia.Id,
            FechaHoraEntrada = DateTime.UtcNow
        };
        try
        {
            await _repo.AddAsync(acceso);
        }
        catch (AccesoActivoException)
        {
            return ApiResponse<AccesoDto>.Fail("El socio ya tiene un acceso activo.");
        }

        return ApiResponse<AccesoDto>.Success(ToDto(acceso));
    }

    public async Task<ApiResponse<AccesoDto>> CheckOutAsync(string codigoQr)
    {
        var qr = codigoQr?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(qr))
        {
            return ApiResponse<AccesoDto>.Fail("El código QR es obligatorio.");
        }

        var membresia = await _repo.GetMembresiaByQrAsync(qr);
        if (membresia is null)
        {
            return ApiResponse<AccesoDto>.Fail("Código QR no encontrado.");
        }

        var acceso = (await _repo.GetActivosAsync())
            .FirstOrDefault(item => item.MembresiaId == membresia.Id);
        if (acceso is null)
        {
            return ApiResponse<AccesoDto>.Fail("No hay registro activo para ese QR.");
        }

        acceso.FechaHoraSalida = DateTime.UtcNow;
        await _repo.UpdateAsync(acceso);

        return ApiResponse<AccesoDto>.Success(ToDto(acceso));
    }

    public async Task<ApiResponse<List<AccesoDto>>> GetActivosAsync()
    {
        var activos = await _repo.GetActivosAsync();
        return ApiResponse<List<AccesoDto>>.Success(activos.Select(ToDto).ToList());
    }

    public async Task<ApiResponse<int>> GetAforoAsync()
    {
        var aforo = await _repo.GetAforoAsync();
        return ApiResponse<int>.Success(aforo);
    }

    private static AccesoDto ToDto(Acceso acceso) => new()
    {
        Id = acceso.Id,
        MembresiaId = acceso.MembresiaId,
        FechaHoraEntrada = acceso.FechaHoraEntrada,
        FechaHoraSalida = acceso.FechaHoraSalida,
        DuracionMinutos = (int)Math.Max(0, (acceso.FechaHoraSalida ?? DateTime.UtcNow)
            .Subtract(acceso.FechaHoraEntrada).TotalMinutes)
    };
}
