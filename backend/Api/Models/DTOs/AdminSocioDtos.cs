namespace Api.Models.DTOs;

public class SocioResumenDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Correo { get; set; } = "";
    public string? Telefono { get; set; }
    public string? TipoMembresia { get; set; }
    public string? EstadoMembresia { get; set; }
    public DateOnly? FechaFin { get; set; }
}

public class UltimoPagoDto
{
    public int Id { get; set; }
    public decimal Monto { get; set; }
    public DateOnly FechaPago { get; set; }
    public string Metodo { get; set; } = "";
}

public class SocioDetalleDto
{
    public UsuarioDto Usuario { get; set; } = null!;
    public MembresiaDto? Membresia { get; set; }
    public UltimoPagoDto? UltimoPago { get; set; }
    public List<AccesoDto> UltimosAccesos { get; set; } = [];
}

public class ActividadSocioDto
{
    public double MinutosHoy { get; set; }
    public double MinutosSemana { get; set; }
    public double PromedioMinutosPorVisita { get; set; }
    public int VisitasCompletadas { get; set; }
    public int VisitasSemana { get; set; }
    public List<AccesoDto> Historial { get; set; } = [];
}
