using System;
using System.Threading.Tasks;
using Api.Models.DTOs;
using Api.Repositories;
using Api.Services;
using Xunit;

namespace Api.Tests;

public class PromosServiceTests
{
    [Fact]
    public async Task CrearYListarVigentes_CreaPromoYLaDevuelveEnVigentes()
    {
        var repo = new InMemoryPromoRepository();
        var service = new PromosService(repo);
        var hoy = DateOnly.FromDateTime(DateTime.Today);

        var creada = await service.CrearAsync(new PromoDto
        {
            Titulo = "  Semana Fit  ",
            Descripcion = "Descuento de semana 4",
            Descuento = 150m,
            FechaInicio = hoy,
            FechaFin = hoy.AddDays(10)
        }, creadoPor: 1);

        Assert.True(creada.Ok);
        Assert.NotNull(creada.Data);
        Assert.Equal("Semana Fit", creada.Data.Titulo);

        var vigentes = await service.GetVigentesAsync();
        Assert.True(vigentes.Ok);
        Assert.Contains(vigentes.Data!, p => p.Id == creada.Data.Id);
    }

    [Fact]
    public async Task Crear_ConFechasInvalidas_RechazaConError()
    {
        var service = new PromosService(new InMemoryPromoRepository());
        var hoy = DateOnly.FromDateTime(DateTime.Today);

        var res = await service.CrearAsync(new PromoDto
        {
            Titulo = "Promo Inválida",
            Descuento = 50m,
            FechaInicio = hoy.AddDays(5),
            FechaFin = hoy
        }, creadoPor: 1);

        Assert.False(res.Ok);
        Assert.Null(res.Data);
    }

    [Fact]
    public async Task ActualizarYEliminar_ActualizaYRemuevePromo()
    {
        var service = new PromosService(new InMemoryPromoRepository());
        var hoy = DateOnly.FromDateTime(DateTime.Today);

        var creada = await service.CrearAsync(new PromoDto
        {
            Titulo = "Promo Original",
            Descuento = 100m,
            FechaInicio = hoy,
            FechaFin = hoy.AddDays(5)
        }, creadoPor: 1);

        var actualizada = await service.ActualizarAsync(creada.Data!.Id, new PromoDto
        {
            Titulo = "Promo Editada",
            Descuento = 200m,
            FechaInicio = hoy,
            FechaFin = hoy.AddDays(7)
        });

        Assert.True(actualizada.Ok);
        Assert.Equal("Promo Editada", actualizada.Data!.Titulo);
        Assert.Equal(200m, actualizada.Data.Descuento);

        var eliminada = await service.EliminarAsync(creada.Data.Id);
        Assert.True(eliminada.Ok);

        var eliminarInexistente = await service.EliminarAsync(creada.Data.Id);
        Assert.False(eliminarInexistente.Ok);
    }
}
