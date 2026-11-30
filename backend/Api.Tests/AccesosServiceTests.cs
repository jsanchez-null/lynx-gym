using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LynxGym.Api.Models;
using LynxGym.Api.Models.DTOs;
using LynxGym.Api.Repositories;
using LynxGym.Api.Services;
using Xunit;

namespace LynxGym.Api.Tests;

public class FakeAccesosRepository : IAccesosRepository
{
    private readonly List<Acceso> _accesos = new();
    private readonly List<Membresia> _membresias = new();

    public FakeAccesosRepository()
    {
        // Add a sample membresia with QR code "QR123"
        _membresias.Add(new Membresia { Id = 1, CodigoQr = "QR123" });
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

    public Task<int> GetAforoAsync() => Task.FromResult(_accesos.FindAll(a => a.FechaHoraSalida == null).Count);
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
        Assert.NotNull(response.Data);
        Assert.Equal(1, response.Data.MembresiaId);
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
        Assert.NotNull(response.Data.FechaHoraSalida);
    }
}
