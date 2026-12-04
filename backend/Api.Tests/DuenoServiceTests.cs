using System.Threading.Tasks;
using Api.Models;
using Api.Models.DTOs;
using Api.Repositories;
using Api.Services;
using Xunit;

namespace Api.Tests;

public class DuenoServiceTests
{
    [Theory]
    [InlineData("dia")]
    [InlineData("semana")]
    [InlineData("mes")]
    public async Task GetResumen_ConPeriodoValido_DevuelveTotalesYMembresias(string periodo)
    {
        var membRepo = new InMemoryMembresiaRepository();
        var accesoRepo = new InMemoryAccesosRepository(membRepo);
        var service = new DuenoService(membRepo, membRepo, accesoRepo);

        await membRepo.CreateOrRenewWithPagoAsync(
            new Membresia { UsuarioId = 10, Tipo = "mensual", Estado = "activa", CodigoQr = "LYNX-10-TEST", FechaInicio = System.DateOnly.FromDateTime(System.DateTime.Today), FechaFin = System.DateOnly.FromDateTime(System.DateTime.Today.AddDays(30)) },
            new Pago { Monto = 599m, Metodo = "efectivo", FechaPago = System.DateOnly.FromDateTime(System.DateTime.Today), RegistradoPor = 2 });

        await accesoRepo.AddAsync(new Acceso { MembresiaId = 1, FechaHoraEntrada = System.DateTime.UtcNow });

        var res = await service.GetResumenAsync(periodo);

        Assert.True(res.Ok);
        var data = Assert.IsType<VentasResumenDto>(res.Data);
        Assert.Equal(599m, data.Total);
        Assert.Equal(2, data.MembresiasActivas);
        Assert.Equal(1, data.SociosDentro);
    }

    [Fact]
    public async Task GetResumen_ConPeriodoInvalido_DevuelveError()
    {
        var membRepo = new InMemoryMembresiaRepository();
        var accesoRepo = new InMemoryAccesosRepository(membRepo);
        var service = new DuenoService(membRepo, membRepo, accesoRepo);

        var res = await service.GetResumenAsync("anio");

        Assert.False(res.Ok);
        Assert.Null(res.Data);
    }
}
