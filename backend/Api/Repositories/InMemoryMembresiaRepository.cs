using Api.Models;

namespace Api.Repositories;

/// <summary>
/// Repositorio en memoria para pruebas locales en Swagger antes de conectar SQL Server.
/// </summary>
public class InMemoryMembresiaRepository : IMembresiaRepository, IPagoRepository
{
    private readonly List<Membresia> _membresias =
    [
        new Membresia
        {
            Id = 1,
            UsuarioId = 3,
            Tipo = "mensual",
            PromoId = null,
            FechaInicio = DateOnly.FromDateTime(DateTime.Today.AddDays(-8)),
            FechaFin = DateOnly.FromDateTime(DateTime.Today.AddDays(22)),
            Estado = "activa",
            CodigoQr = "LYNX-3-DEMOQR01"
        }
    ];

    private readonly List<Pago> _pagos = [];
    private int _nextMembresiaId = 2;
    private int _nextPagoId = 1;
    private readonly object _lock = new();

    public Task<Membresia?> GetByUsuarioIdAsync(int usuarioId)
    {
        lock (_lock)
        {
            return Task.FromResult(_membresias.FirstOrDefault(m => m.UsuarioId == usuarioId));
        }
    }

    public Task<Membresia?> GetByCodigoQrAsync(string codigoQr)
    {
        lock (_lock)
        {
            return Task.FromResult(_membresias.FirstOrDefault(m =>
                m.CodigoQr.Equals(codigoQr, StringComparison.Ordinal)));
        }
    }

    public Task<int> CountActivasAsync()
    {
        var hoy = DateOnly.FromDateTime(DateTime.Today);
        lock (_lock)
        {
            return Task.FromResult(_membresias.Count(m =>
                m.Estado == "activa" && m.FechaFin >= hoy));
        }
    }

    public Task<decimal> GetTotalAsync(string periodo)
    {
        var hoy = DateOnly.FromDateTime(DateTime.Today);
        var inicio = periodo switch
        {
            "dia" => hoy,
            "semana" => hoy.AddDays(-(((int)hoy.DayOfWeek + 6) % 7)),
            "mes" => new DateOnly(hoy.Year, hoy.Month, 1),
            _ => throw new ArgumentOutOfRangeException(nameof(periodo), "Periodo no válido.")
        };

        lock (_lock)
        {
            return Task.FromResult(_pagos
                .Where(p => p.FechaPago >= inicio && p.FechaPago <= hoy)
                .Sum(p => p.Monto));
        }
    }

    public Task<Pago?> GetUltimoPagoPorMembresiaAsync(int membresiaId)
    {
        lock (_lock)
        {
            var pago = _pagos
                .Where(p => p.MembresiaId == membresiaId)
                .OrderByDescending(p => p.FechaPago)
                .ThenByDescending(p => p.Id)
                .FirstOrDefault();
            return Task.FromResult(pago);
        }
    }

    public Task<string?> GetPromoTituloByIdAsync(int promoId)
    {
        string? titulo = promoId switch
        {
            1 => "20% menos este mes",
            2 => "Entrena en pareja",
            _ => null
        };
        return Task.FromResult(titulo);
    }

    public Task<Membresia> CreateOrRenewWithPagoAsync(Membresia membresia, Pago pago)
    {
        lock (_lock)
        {
            var existente = _membresias.FirstOrDefault(m => m.UsuarioId == membresia.UsuarioId);
            if (existente is null)
            {
                membresia.Id = _nextMembresiaId++;
                _membresias.Add(membresia);
            }
            else
            {
                // Se conserva el CodigoQr fijo del socio al renovar.
                existente.Tipo = membresia.Tipo;
                existente.PromoId = membresia.PromoId;
                existente.FechaInicio = membresia.FechaInicio;
                existente.FechaFin = membresia.FechaFin;
                existente.Estado = membresia.Estado;
                membresia = existente;
            }

            pago.Id = _nextPagoId++;
            pago.MembresiaId = membresia.Id;
            _pagos.Add(pago);

            return Task.FromResult(membresia);
        }
    }
}
