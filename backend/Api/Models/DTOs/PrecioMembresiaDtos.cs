namespace Api.Models.DTOs;

public class PrecioMembresiaDto
{
    public int Id { get; set; }
    public string Tipo { get; set; } = "";
    public string Nombre { get; set; } = "";
    public int DuracionDias { get; set; }
    public decimal Monto { get; set; }
    public bool Activo { get; set; }
}

public class ActualizarPreciosRequest
{
    public List<PrecioMembresiaDto> Precios { get; set; } = [];
}

public class PlanMembresiaRequest
{
    public string Tipo { get; set; } = "";
    public string Nombre { get; set; } = "";
    public int DuracionDias { get; set; }
    public decimal Monto { get; set; }
    public bool Activo { get; set; } = true;
}
