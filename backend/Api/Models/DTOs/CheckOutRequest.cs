using System.ComponentModel.DataAnnotations;

namespace LynxGym.Api.Models.DTOs;

public class CheckOutRequest
{
    [Required]
    public string CodigoQr { get; set; } = string.Empty;
}
