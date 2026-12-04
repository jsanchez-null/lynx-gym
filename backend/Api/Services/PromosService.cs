using Api.Models;
using Api.Models.DTOs;
using Api.Repositories;
using Microsoft.Data.SqlClient;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Api.Services;

public interface IPromosService
{
    Task<ApiResponse<List<PromoDto>>> GetVigentesAsync();
    Task<ApiResponse<PromoDto>> CrearAsync(PromoDto dto, int creadoPor);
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
        var promos = await _repo.GetVigentesAsync(DateOnly.FromDateTime(DateTime.Today));
        var dtos = promos.Select(p => new PromoDto
        {
            Id = p.Id,
            Titulo = p.Titulo,
            Descripcion = p.Descripcion,
            Descuento = p.Descuento,
            FechaInicio = p.FechaInicio,
            FechaFin = p.FechaFin
        }).ToList();
        return new ApiResponse<List<PromoDto>> { Ok = true, Data = dtos };
    }

    public async Task<ApiResponse<PromoDto>> CrearAsync(PromoDto dto, int creadoPor)
    {
        if (!EsValida(dto))
        {
            return ApiResponse<PromoDto>.Fail("Revisa el descuento y las fechas de la promoción.");
        }

        var promo = new Promo
        {
            Titulo = dto.Titulo.Trim(),
            Descripcion = string.IsNullOrWhiteSpace(dto.Descripcion) ? null : dto.Descripcion.Trim(),
            Descuento = dto.Descuento,
            FechaInicio = dto.FechaInicio,
            FechaFin = dto.FechaFin,
            Estado = ObtenerEstado(dto.FechaFin),
            CreadoPor = creadoPor
        };
        await _repo.AddAsync(promo);
        return ApiResponse<PromoDto>.Success(ToDto(promo));
    }

    public async Task<ApiResponse<PromoDto>> ActualizarAsync(int id, PromoDto dto)
    {
        if (!EsValida(dto))
        {
            return ApiResponse<PromoDto>.Fail("Revisa el descuento y las fechas de la promoción.");
        }

        var promo = await _repo.GetByIdAsync(id);
        if (promo == null)
            return ApiResponse<PromoDto>.Fail("Promo no encontrada.");
        promo.Titulo = dto.Titulo.Trim();
        promo.Descripcion = string.IsNullOrWhiteSpace(dto.Descripcion) ? null : dto.Descripcion.Trim();
        promo.Descuento = dto.Descuento;
        promo.FechaInicio = dto.FechaInicio;
        promo.FechaFin = dto.FechaFin;
        promo.Estado = ObtenerEstado(dto.FechaFin);
        await _repo.UpdateAsync(promo);
        return ApiResponse<PromoDto>.Success(ToDto(promo));
    }

    public async Task<ApiResponse<object>> EliminarAsync(int id)
    {
        var promo = await _repo.GetByIdAsync(id);
        if (promo == null)
            return ApiResponse<object>.Fail("Promo no encontrada.");
        try
        {
            await _repo.DeleteAsync(id);
        }
        catch (SqlException error) when (error.Number == 547)
        {
            return ApiResponse<object>.Fail("No se puede eliminar la promoción porque está asignada a una o más membresías.");
        }
        return ApiResponse<object>.Success(new { });
    }

    private static bool EsValida(PromoDto dto) =>
        !string.IsNullOrWhiteSpace(dto.Titulo)
        && dto.Descuento >= 0
        && dto.FechaFin >= dto.FechaInicio;

    private static string ObtenerEstado(DateOnly fechaFin) =>
        fechaFin < DateOnly.FromDateTime(DateTime.Today) ? "vencida" : "vigente";

    private static PromoDto ToDto(Promo promo) => new()
    {
        Id = promo.Id,
        Titulo = promo.Titulo,
        Descripcion = promo.Descripcion,
        Descuento = promo.Descuento,
        FechaInicio = promo.FechaInicio,
        FechaFin = promo.FechaFin
    };
}
