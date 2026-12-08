namespace Api.Models;

public class PrecioMembresia
{
    public int Id { get; set; }
    public string Tipo { get; set; } = "";
    public string Nombre { get; set; } = "";
    public int DuracionDias { get; set; }
    public decimal Monto { get; set; }
    public bool Activo { get; set; } = true;
}
