namespace Api.Repositories;

public class CorreoDuplicadoException : Exception
{
    public CorreoDuplicadoException()
        : base("Ya existe un usuario con ese correo.")
    {
    }
}
