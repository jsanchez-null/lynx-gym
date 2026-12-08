using System;
using System.Threading.Tasks;
using Api.Middleware;
using Api.Models;
using Api.Repositories;
using Api.Services;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace Api.Tests;

public class Week4AdminSociosTests
{
    [Fact]
    public async Task ObtenerSociosResumen_DevuelveSociosConEstadoDeMembresia()
    {
        var usuarios = new InMemoryUsuarioRepository();
        var membresias = new InMemoryMembresiaRepository();
        var accesos = new InMemoryAccesosRepository(membresias);
        var service = new UsuarioService(usuarios, membresias, membresias, accesos);

        var socios = await service.ObtenerSociosResumenAsync();

        Assert.Single(socios);
        Assert.Equal("Alex Socio", socios[0].Nombre);
        Assert.Equal("activa", socios[0].EstadoMembresia);
        Assert.Equal("mensual", socios[0].TipoMembresia);
    }

    [Fact]
    public async Task ObtenerDetalleSocio_DevuelveMembresiaUltimoPagoYAccesos()
    {
        var usuarios = new InMemoryUsuarioRepository();
        var membresias = new InMemoryMembresiaRepository();
        var accesos = new InMemoryAccesosRepository(membresias);
        var service = new UsuarioService(usuarios, membresias, membresias, accesos);

        var hoy = DateOnly.FromDateTime(DateTime.Today);
        await membresias.CreateOrRenewWithPagoAsync(
            new Membresia
            {
                UsuarioId = 3,
                Tipo = "anual",
                PromoId = 1,
                FechaInicio = hoy,
                FechaFin = hoy.AddYears(1),
                Estado = "activa",
                CodigoQr = "LYNX-3-DEMOQR01"
            },
            new Pago
            {
                Monto = 3679.20m,
                FechaPago = hoy,
                Metodo = "transferencia",
                RegistradoPor = 1
            });

        await accesos.AddAsync(new Acceso { MembresiaId = 1, FechaHoraEntrada = DateTime.UtcNow });

        var detalle = await service.ObtenerDetalleSocioAsync(3);

        Assert.Equal("Alex Socio", detalle.Usuario.Nombre);
        Assert.NotNull(detalle.Membresia);
        Assert.Equal("anual", detalle.Membresia!.Tipo);
        Assert.NotNull(detalle.UltimoPago);
        Assert.Equal(3679.20m, detalle.UltimoPago!.Monto);
        Assert.Equal("transferencia", detalle.UltimoPago.Metodo);
        Assert.Single(detalle.UltimosAccesos);
    }

    [Fact]
    public async Task ObtenerDetalleSocio_Inexistente_Lanza404()
    {
        var usuarios = new InMemoryUsuarioRepository();
        var membresias = new InMemoryMembresiaRepository();
        var accesos = new InMemoryAccesosRepository(membresias);
        var service = new UsuarioService(usuarios, membresias, membresias, accesos);

        var error = await Assert.ThrowsAsync<ApiException>(() => service.ObtenerDetalleSocioAsync(999));

        Assert.Equal(StatusCodes.Status404NotFound, error.StatusCode);
    }

    [Fact]
    public async Task ObtenerActividadMia_CalculaDuracionEHistorial()
    {
        var usuarios = new InMemoryUsuarioRepository();
        var membresias = new InMemoryMembresiaRepository();
        var accesos = new InMemoryAccesosRepository(membresias);
        var service = new UsuarioService(usuarios, membresias, membresias, accesos);

        var entrada = DateTime.UtcNow.AddHours(-2);
        await accesos.AddAsync(new Acceso
        {
            MembresiaId = 1,
            FechaHoraEntrada = entrada,
            FechaHoraSalida = entrada.AddMinutes(90)
        });

        var actividad = await service.ObtenerActividadMiaAsync(3);

        Assert.Single(actividad.Historial);
        Assert.Equal(90, actividad.Historial[0].DuracionMinutos);
        Assert.Equal(90, actividad.PromedioMinutosPorVisita);
        Assert.True(actividad.MinutosHoy >= 90);
        Assert.True(actividad.MinutosSemana >= 90);
    }
}
