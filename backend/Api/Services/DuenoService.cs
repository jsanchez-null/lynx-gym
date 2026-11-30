using Api.Models.DTOs;
using Api.Repositories;
using System.Threading.Tasks;

namespace Api.Services;

public interface IDuenoService
{
    Task<ApiResponse<VentasResumenDto>> GetResumenAsync(string periodo);
}

public class DuenoService : IDuenoService
{
    private readonly IPagoRepository _pagoRepo;
    private readonly IMembresiaRepository _membRepo;
    private readonly IAccesosRepository _accesoRepo;

    public DuenoService(IPagoRepository pagoRepo, IMembresiaRepository membRepo, IAccesosRepository accesoRepo)
    {
        _pagoRepo = pagoRepo;
        _membRepo = membRepo;
        _accesoRepo = accesoRepo;
    }

    public async Task<ApiResponse<VentasResumenDto>> GetResumenAsync(string periodo)
    {
        if (periodo is not ("dia" or "semana" or "mes"))
        {
            return ApiResponse<VentasResumenDto>.Fail("Periodo no válido. Usa dia, semana o mes.");
        }

        var total = await _pagoRepo.GetTotalAsync(periodo);
        var membresiasActivas = await _membRepo.CountActivasAsync();
        var sociosDentro = await _accesoRepo.CountActivosAsync();
        var resumen = new VentasResumenDto { Total = total, MembresiasActivas = membresiasActivas, SociosDentro = sociosDentro };
        return ApiResponse<VentasResumenDto>.Success(resumen);
    }
}
