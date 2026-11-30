using System.Data;
using Api.Models;
using Microsoft.Data.SqlClient;

namespace Api.Repositories;

public class SqlRegistroSocioRepository : IRegistroSocioRepository
{
    private readonly string _connectionString;

    public SqlRegistroSocioRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:DefaultConnection.");
    }

    public async Task<(Usuario Usuario, Membresia Membresia, Pago Pago)> CrearSocioCompletoAsync(
        Usuario usuario,
        Membresia membresia,
        Pago pago)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync();

        const string usuarioSql = """
            INSERT INTO dbo.Usuarios (Nombre, Correo, ContrasenaHash, Rol, Telefono, CreadoEn)
            OUTPUT INSERTED.Id, INSERTED.CreadoEn
            VALUES (@Nombre, @Correo, @ContrasenaHash, @Rol, @Telefono, SYSUTCDATETIME());
            """;

        try
        {
            await using var usuarioCommand = new SqlCommand(usuarioSql, connection, transaction);
            usuarioCommand.Parameters.Add("@Nombre", SqlDbType.NVarChar, 120).Value = usuario.Nombre;
            usuarioCommand.Parameters.Add("@Correo", SqlDbType.NVarChar, 150).Value = usuario.Correo;
            usuarioCommand.Parameters.Add("@ContrasenaHash", SqlDbType.NVarChar, 255).Value = usuario.ContrasenaHash;
            usuarioCommand.Parameters.Add("@Rol", SqlDbType.NVarChar, 20).Value = usuario.Rol;
            usuarioCommand.Parameters.Add("@Telefono", SqlDbType.NVarChar, 20).Value =
                (object?)usuario.Telefono ?? DBNull.Value;

            await using (var reader = await usuarioCommand.ExecuteReaderAsync())
            {
                if (!await reader.ReadAsync())
                {
                    throw new InvalidOperationException("No se pudo crear el usuario.");
                }

                usuario.Id = reader.GetInt32(0);
                usuario.CreadoEn = reader.GetDateTime(1);
            }
        }
        catch (SqlException error) when (error.Number is 2601 or 2627)
        {
            throw new CorreoDuplicadoException();
        }

        const string membresiaSql = """
            INSERT INTO dbo.Membresias
                (UsuarioId, Tipo, PromoId, FechaInicio, FechaFin, Estado, CodigoQr)
            OUTPUT INSERTED.Id
            VALUES (@UsuarioId, @Tipo, @PromoId, @FechaInicio, @FechaFin, @Estado, @CodigoQr);
            """;

        membresia.UsuarioId = usuario.Id;
        await using (var membresiaCommand = new SqlCommand(membresiaSql, connection, transaction))
        {
            membresiaCommand.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = membresia.UsuarioId;
            membresiaCommand.Parameters.Add("@Tipo", SqlDbType.NVarChar, 20).Value = membresia.Tipo;
            membresiaCommand.Parameters.Add("@PromoId", SqlDbType.Int).Value = (object?)membresia.PromoId ?? DBNull.Value;
            membresiaCommand.Parameters.Add("@FechaInicio", SqlDbType.Date).Value =
                membresia.FechaInicio.ToDateTime(TimeOnly.MinValue);
            membresiaCommand.Parameters.Add("@FechaFin", SqlDbType.Date).Value =
                membresia.FechaFin.ToDateTime(TimeOnly.MinValue);
            membresiaCommand.Parameters.Add("@Estado", SqlDbType.NVarChar, 20).Value = membresia.Estado;
            membresiaCommand.Parameters.Add("@CodigoQr", SqlDbType.NVarChar, 100).Value = membresia.CodigoQr;
            membresia.Id = Convert.ToInt32(await membresiaCommand.ExecuteScalarAsync());
        }

        const string pagoSql = """
            INSERT INTO dbo.Pagos (MembresiaId, Monto, FechaPago, Metodo, RegistradoPor)
            OUTPUT INSERTED.Id
            VALUES (@MembresiaId, @Monto, @FechaPago, @Metodo, @RegistradoPor);
            """;

        await using (var pagoCommand = new SqlCommand(pagoSql, connection, transaction))
        {
            pagoCommand.Parameters.Add("@MembresiaId", SqlDbType.Int).Value = membresia.Id;
            var monto = pagoCommand.Parameters.Add("@Monto", SqlDbType.Decimal);
            monto.Precision = 10;
            monto.Scale = 2;
            monto.Value = pago.Monto;
            pagoCommand.Parameters.Add("@FechaPago", SqlDbType.Date).Value =
                pago.FechaPago.ToDateTime(TimeOnly.MinValue);
            pagoCommand.Parameters.Add("@Metodo", SqlDbType.NVarChar, 20).Value = pago.Metodo;
            pagoCommand.Parameters.Add("@RegistradoPor", SqlDbType.Int).Value = pago.RegistradoPor;
            pago.Id = Convert.ToInt32(await pagoCommand.ExecuteScalarAsync());
            pago.MembresiaId = membresia.Id;
        }

        await transaction.CommitAsync();
        return (usuario, membresia, pago);
    }
}
