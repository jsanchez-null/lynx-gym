namespace Api.Models.DTOs;

public class PrecioMembresiaDto
{
    public string Tipo { get; set; } = "";
    public decimal Monto { get; set; }
}

public class ActualizarPreciosRequest
{
    public List<PrecioMembresiaDto> Precios { get; set; } = [];
}
