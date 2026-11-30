namespace Api.Models.DTOs;

public class RegistrarSocioCompletoRequest
{
    public string Nombre { get; set; } = "";
    public string Correo { get; set; } = "";
    public string Contrasena { get; set; } = "";
    public string? Telefono { get; set; }
    public string Tipo { get; set; } = "";
    public int? PromoId { get; set; }
    public decimal Monto { get; set; }
    public string Metodo { get; set; } = "";
}

public class RegistroSocioDto
{
    public UsuarioDto Usuario { get; set; } = new();
    public MembresiaDto Membresia { get; set; } = new();
    public decimal MontoCobrado { get; set; }
    public string Metodo { get; set; } = "";
}
