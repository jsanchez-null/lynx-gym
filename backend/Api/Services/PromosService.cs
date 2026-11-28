using LynxGym.Api.Models;
using LynxGym.Api.Models.DTOs;
using LynxGym.Api.Repositories;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace LynxGym.Api.Services;

public interface IPromosService
{
    Task<ApiResponse<List<PromoDto>>> GetVigentesAsync();
    Task<ApiResponse<PromoDto>> CrearAsync(PromoDto dto);
    Task<ApiResponse<PromoDto>> ActualizarAsync(int id, PromoDto dto);
    Task<ApiResponse<object>> EliminarAsync(int id);
}

public class PromosService : IPromosService
{
    private readonly IPromoRepository _repo;

    public PromosService(IPromoRepository repo)
    {
        _repo = repo;
    }

    public async Task<ApiResponse<List<PromoDto>>> GetVigentesAsync()
    {
        var promos = await _repo.GetVigentesAsync();
        var dtos = promos.Select(p => new PromoDto
        {
            Id = p.Id,
            Titulo = p.Titulo,
            Descripcion = p.Descripcion,
            Descuento = p.Descuento,
            FechaInicio = p.FechaInicio,
            FechaFin = p.FechaFin,
            Estado = p.Estado,
            CreadoPor = p.CreadoPor
        }).ToList();
        return new ApiResponse<List<PromoDto>> { Ok = true, Data = dtos };
    }

    public async Task<ApiResponse<PromoDto>> CrearAsync(PromoDto dto)
    {
        var promo = new Promo
        {
            Titulo = dto.Titulo,
            Descripcion = dto.Descripcion,
            Descuento = dto.Descuento,
            FechaInicio = dto.FechaInicio,
            FechaFin = dto.FechaFin,
            Estado = dto.Estado,
            CreadoPor = dto.CreadoPor
        };
        await _repo.AddAsync(promo);
        dto.Id = promo.Id;
        return new ApiResponse<PromoDto> { Ok = true, Data = dto };
    }

    public async Task<ApiResponse<PromoDto>> ActualizarAsync(int id, PromoDto dto)
    {
        var promo = await _repo.GetByIdAsync(id);
        if (promo == null)
            return new ApiResponse<PromoDto> { Ok = false, Data = null, Error = "Promo no encontrada" };
        promo.Titulo = dto.Titulo;
        promo.Descripcion = dto.Descripcion;
        promo.Descuento = dto.Descuento;
        promo.FechaInicio = dto.FechaInicio;
        promo.FechaFin = dto.FechaFin;
        promo.Estado = dto.Estado;
        await _repo.UpdateAsync(promo);
        dto.Id = promo.Id;
        return new ApiResponse<PromoDto> { Ok = true, Data = dto };
    }

    public async Task<ApiResponse<object>> EliminarAsync(int id)
    {
        var promo = await _repo.GetByIdAsync(id);
        if (promo == null)
            return new ApiResponse<object> { Ok = false, Error = "Promo no encontrada" };
        await _repo.DeleteAsync(id);
        return new ApiResponse<object> { Ok = true };
    }
}
