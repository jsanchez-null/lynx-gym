using System.Linq;
using System.Threading.Tasks;
using Api.Middleware;
using Api.Models.DTOs;
using Api.Repositories;
using Api.Services;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace Api.Tests;

public class Week3BusinessFlowTests
{
    [Theory]
    [InlineData("efectivo")]
    [InlineData("credito")]
    [InlineData("debito")]
    [InlineData("transferencia")]
    public async Task RegistroSocioCompleto_GuardaMetodoYMontoReal(string metodo)
    {
        var usuarios = new InMemoryUsuarioRepository();
        var membresias = new InMemoryMembresiaRepository();
        var servicio = new RegistroSocioService(
            usuarios,
            new InMemoryRegistroSocioRepository(usuarios, membresias),
            new InMemoryPromoRepository());

        var registro = await servicio.CrearAsync(new RegistrarSocioCompletoRequest
        {
            Nombre = "Daniela Prueba",
            Correo = $"daniela-{metodo}@correo.com",
            Contrasena = "Prueba123!",
            Tipo = "mensual",
            PromoId = 1,
            Monto = 437.25m,
            Metodo = metodo
        }, registradoPor: 2);

        Assert.Equal("socio", registro.Usuario.Rol);
        Assert.Equal("LYNX-", registro.Membresia.CodigoQr[..5]);
        Assert.Equal("Promo de bienvenida", registro.Membresia.PromoTitulo);
        Assert.Equal(437.25m, registro.MontoCobrado);
        Assert.Equal(metodo, registro.Metodo);
        Assert.Equal(437.25m, await membresias.GetTotalAsync("dia"));
    }

    [Fact]
    public async Task RegistroSocioCompleto_CorreoDuplicadoNoRegistraOtroPago()
    {
        var usuarios = new InMemoryUsuarioRepository();
        var membresias = new InMemoryMembresiaRepository();
        var servicio = new RegistroSocioService(
            usuarios,
            new InMemoryRegistroSocioRepository(usuarios, membresias),
            new InMemoryPromoRepository());
        var request = new RegistrarSocioCompletoRequest
        {
            Nombre = "Socio de prueba",
            Correo = "nuevo@correo.com",
            Contrasena = "Prueba123!",
            Tipo = "mensual",
            Monto = 599m,
            Metodo = "efectivo"
        };

        await servicio.CrearAsync(request, registradoPor: 2);
        var error = await Assert.ThrowsAsync<ApiException>(() =>
            servicio.CrearAsync(request, registradoPor: 2));

        Assert.Equal(StatusCodes.Status409Conflict, error.StatusCode);
        Assert.Equal(599m, await membresias.GetTotalAsync("dia"));
    }

    [Fact]
    public async Task RegistroSocioCompleto_RechazaMetodoNoPermitidoSinCrearRegistros()
    {
        var usuarios = new InMemoryUsuarioRepository();
        var membresias = new InMemoryMembresiaRepository();
        var servicio = new RegistroSocioService(
            usuarios,
            new InMemoryRegistroSocioRepository(usuarios, membresias),
            new InMemoryPromoRepository());

        var error = await Assert.ThrowsAsync<ApiException>(() => servicio.CrearAsync(
            new RegistrarSocioCompletoRequest
            {
                Nombre = "Socio de prueba",
                Correo = "metodo-invalido@correo.com",
                Contrasena = "Prueba123!",
                Tipo = "mensual",
                Monto = 599m,
                Metodo = "cheque"
            },
            registradoPor: 2));

        Assert.Equal(StatusCodes.Status400BadRequest, error.StatusCode);
        Assert.Null(await usuarios.GetByCorreoAsync("metodo-invalido@correo.com"));
        Assert.Equal(0m, await membresias.GetTotalAsync("dia"));
    }

    [Fact]
    public async Task PreciosMembresia_ExponePreciosBaseYActualizaLosTresPlanes()
    {
        var servicio = new PreciosMembresiaService(new InMemoryPrecioMembresiaRepository());
        var iniciales = await servicio.ObtenerAsync();

        Assert.Equal(
            new[] { 599m, 4599m, 899m },
            iniciales.Select(precio => precio.Monto));

        var actualizados = await servicio.ActualizarAsync(new ActualizarPreciosRequest
        {
            Precios =
            [
                new PrecioMembresiaDto { Tipo = "mensual", Monto = 649m },
                new PrecioMembresiaDto { Tipo = "anual", Monto = 4799m },
                new PrecioMembresiaDto { Tipo = "familiar", Monto = 949m }
            ]
        });

        Assert.Equal(
            new[] { 649m, 4799m, 949m },
            actualizados.Select(precio => precio.Monto));
    }

    [Fact]
    public async Task PreciosMembresia_RechazaPlanesDuplicadosSinGuardarCambios()
    {
        var servicio = new PreciosMembresiaService(new InMemoryPrecioMembresiaRepository());
        var request = new ActualizarPreciosRequest
        {
            Precios =
            [
                new PrecioMembresiaDto { Tipo = "mensual", Monto = 649m },
                new PrecioMembresiaDto { Tipo = "mensual", Monto = 4799m },
                new PrecioMembresiaDto { Tipo = "familiar", Monto = 949m }
            ]
        };

        var error = await Assert.ThrowsAsync<ApiException>(() => servicio.ActualizarAsync(request));

        Assert.Equal(StatusCodes.Status400BadRequest, error.StatusCode);
        Assert.Equal(
            new[] { 599m, 4599m, 899m },
            (await servicio.ObtenerAsync()).Select(precio => precio.Monto));
    }

    [Fact]
    public async Task PreciosMembresia_PermiteCrearModificarEliminarPlan()
    {
        var servicio = new PreciosMembresiaService(new InMemoryPrecioMembresiaRepository());

        var creado = await servicio.CrearAsync(new PlanMembresiaRequest
        {
            Tipo = "trimestral",
            Nombre = "Plan trimestral",
            DuracionDias = 90,
            Monto = 1499m,
            Activo = true
        });

        Assert.Equal("Plan trimestral", creado.Nombre);

        var actualizado = await servicio.ActualizarPlanAsync(creado.Id, new PlanMembresiaRequest
        {
            Tipo = "trimestral",
            Nombre = "Plan trimestral premium",
            DuracionDias = 92,
            Monto = 1599m,
            Activo = true
        });

        Assert.Equal("Plan trimestral premium", actualizado.Nombre);
        await servicio.EliminarAsync(creado.Id);
        Assert.DoesNotContain(await servicio.ObtenerAsync(), plan => plan.Id == creado.Id);
    }
}
