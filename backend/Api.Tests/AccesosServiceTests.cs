using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Api.Models;
using Api.Models.DTOs;
using Api.Repositories;
using Api.Services;
using Xunit;

namespace Api.Tests;

public class FakeAccesosRepository : IAccesosRepository
{
    private readonly List<Acceso> _accesos = new();
    private readonly List<Membresia> _membresias = new();

    public FakeAccesosRepository()
    {
        var hoy = DateOnly.FromDateTime(DateTime.Today);
        _membresias.Add(new Membresia
        {
            Id = 1,
            UsuarioId = 3,
            Tipo = "mensual",
            FechaInicio = hoy.AddDays(-5),
            FechaFin = hoy.AddDays(25),
            Estado = "activa",
            CodigoQr = "QR123"
        });
        _membresias.Add(new Membresia
        {
            Id = 2,
            UsuarioId = 4,
            Tipo = "mensual",
            FechaInicio = hoy.AddDays(-35),
            FechaFin = hoy.AddDays(-5),
            Estado = "activa",
            CodigoQr = "QR-VENCIDA"
        });
        _membresias.Add(new Membresia
        {
            Id = 3,
            UsuarioId = 5,
            Tipo = "anual",
            FechaInicio = hoy.AddDays(-10),
            FechaFin = hoy.AddDays(300),
            Estado = "suspendida",
            CodigoQr = "QR-SUSPENDIDA"
        });
    }

    public Task AddAsync(Acceso acceso)
    {
        _accesos.Add(acceso);
        return Task.CompletedTask;
    }

    public Task<Acceso?> GetByIdAsync(int id) => Task.FromResult<Acceso?>(_accesos.Find(a => a.Id == id));

    public Task<Membresia?> GetMembresiaByQrAsync(string codigoQr) => Task.FromResult<Membresia?>(_membresias.Find(m => m.CodigoQr == codigoQr));

    public Task UpdateAsync(Acceso acceso)
    {
        var idx = _accesos.FindIndex(a => a.Id == acceso.Id);
        if (idx >= 0) _accesos[idx] = acceso;
        return Task.CompletedTask;
    }

    public Task<List<Acceso>> GetActivosAsync() => Task.FromResult(_accesos.FindAll(a => a.FechaHoraSalida == null));

    public Task<List<Acceso>> GetUltimosPorMembresiaAsync(int membresiaId, int limite = 10) =>
        Task.FromResult(_accesos.FindAll(a => a.MembresiaId == membresiaId));

    public Task<int> GetAforoAsync() => Task.FromResult(_accesos.FindAll(a => a.FechaHoraSalida == null).Count);

    public Task<int> CountActivosAsync() => GetAforoAsync();
}

public class AccesosServiceTests
{
    [Fact]
    public async Task CheckIn_WithValidQr_ReturnsOkAndAddsAcceso()
    {
        var repo = new FakeAccesosRepository();
        var service = new AccesosService(repo);
        var response = await service.CheckInAsync("QR123");
        Assert.True(response.Ok);
        var data = Assert.IsType<AccesoDto>(response.Data);
        Assert.Equal(1, data.MembresiaId);
        // Ensure aforo count is 1
        var aforo = await service.GetAforoAsync();
        Assert.True(aforo.Ok);
        Assert.Equal(1, aforo.Data);
    }

    [Fact]
    public async Task CheckOut_WithExistingAcceso_ClosesAcceso()
    {
        var repo = new FakeAccesosRepository();
        var service = new AccesosService(repo);
        await service.CheckInAsync("QR123");
        var response = await service.CheckOutAsync("QR123");
        Assert.True(response.Ok);
        var data = Assert.IsType<AccesoDto>(response.Data);
        Assert.NotNull(data.FechaHoraSalida);
        Assert.Equal(0, (await service.GetAforoAsync()).Data);
    }

    [Fact]
    public async Task CheckIn_WithUnknownQr_IsRejected()
    {
        var service = new AccesosService(new FakeAccesosRepository());

        var response = await service.CheckInAsync("QR-INVALIDO");

        Assert.False(response.Ok);
        Assert.Null(response.Data);
        Assert.Equal(0, (await service.GetAforoAsync()).Data);
    }

    [Fact]
    public async Task CheckIn_WhenSocioIsAlreadyInside_DoesNotIncreaseAforo()
    {
        var service = new AccesosService(new FakeAccesosRepository());
        await service.CheckInAsync("QR123");

        var duplicate = await service.CheckInAsync("QR123");

        Assert.False(duplicate.Ok);
        Assert.Equal(1, (await service.GetAforoAsync()).Data);
    }

    [Fact]
    public async Task CheckIn_WithExpiredMembership_IsRejected()
    {
        var service = new AccesosService(new FakeAccesosRepository());

        var response = await service.CheckInAsync("QR-VENCIDA");

        Assert.False(response.Ok);
        Assert.Null(response.Data);
        Assert.Equal(0, (await service.GetAforoAsync()).Data);
    }

    [Fact]
    public async Task CheckIn_WithSuspendedMembership_IsRejected()
    {
        var service = new AccesosService(new FakeAccesosRepository());

        var response = await service.CheckInAsync("QR-SUSPENDIDA");

        Assert.False(response.Ok);
        Assert.Null(response.Data);
        Assert.Equal(0, (await service.GetAforoAsync()).Data);
    }

    [Fact]
    public async Task CheckOut_WithoutActiveAcceso_IsRejected()
    {
        var service = new AccesosService(new FakeAccesosRepository());

        var response = await service.CheckOutAsync("QR123");

        Assert.False(response.Ok);
        Assert.Null(response.Data);
    }
}
