namespace Api.Repositories;

public class AccesoActivoException : Exception
{
    public AccesoActivoException()
        : base("El socio ya tiene un acceso activo.")
    {
    }
}
