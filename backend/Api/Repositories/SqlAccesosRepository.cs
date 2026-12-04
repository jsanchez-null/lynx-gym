using System.Data;
using Api.Models;
using Microsoft.Data.SqlClient;

namespace Api.Repositories;

public class SqlAccesosRepository : IAccesosRepository
{
    private readonly string _connectionString;

    public SqlAccesosRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:DefaultConnection.");
    }

    public async Task<Acceso?> GetByIdAsync(int id)
    {
        const string sql = """
            SELECT Id, MembresiaId, FechaHoraEntrada, FechaHoraSalida
            FROM dbo.Accesos
            WHERE Id = @Id;
            """;

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
        await connection.OpenAsync();
        await using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? ReadAcceso(reader) : null;
    }

    public async Task AddAsync(Acceso acceso)
    {
        const string sql = """
            INSERT INTO dbo.Accesos (MembresiaId, FechaHoraEntrada, FechaHoraSalida)
            OUTPUT INSERTED.Id
            VALUES (@MembresiaId, @FechaHoraEntrada, @FechaHoraSalida);
            """;

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@MembresiaId", SqlDbType.Int).Value = acceso.MembresiaId;
        command.Parameters.Add("@FechaHoraEntrada", SqlDbType.DateTime2).Value = acceso.FechaHoraEntrada;
        command.Parameters.Add("@FechaHoraSalida", SqlDbType.DateTime2).Value =
            (object?)acceso.FechaHoraSalida ?? DBNull.Value;
        await connection.OpenAsync();

        try
        {
            acceso.Id = Convert.ToInt32(await command.ExecuteScalarAsync());
        }
        catch (SqlException error) when (error.Number is 2601 or 2627)
        {
            throw new AccesoActivoException();
        }
    }

    public async Task UpdateAsync(Acceso acceso)
    {
        const string sql = """
            UPDATE dbo.Accesos
            SET FechaHoraSalida = @FechaHoraSalida
            WHERE Id = @Id;
            """;

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = acceso.Id;
        command.Parameters.Add("@FechaHoraSalida", SqlDbType.DateTime2).Value =
            (object?)acceso.FechaHoraSalida ?? DBNull.Value;
        await connection.OpenAsync();

        if (await command.ExecuteNonQueryAsync() == 0)
        {
            throw new KeyNotFoundException($"No se encontró el acceso {acceso.Id}.");
        }
    }

    public async Task<Membresia?> GetMembresiaByQrAsync(string codigoQr)
    {
        const string sql = """
            SELECT m.Id, m.UsuarioId, m.Tipo, m.PromoId, m.FechaInicio, m.FechaFin,
                   m.Estado, m.CodigoQr
            FROM dbo.Membresias AS m
            WHERE m.CodigoQr = @CodigoQr;
            """;

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@CodigoQr", SqlDbType.NVarChar, 100).Value = codigoQr;
        await connection.OpenAsync();
        await using var reader = await command.ExecuteReaderAsync();
        if (!await reader.ReadAsync())
        {
            return null;
        }

        return new Membresia
        {
            Id = reader.GetInt32(0),
            UsuarioId = reader.GetInt32(1),
            Tipo = reader.GetString(2),
            PromoId = reader.IsDBNull(3) ? null : reader.GetInt32(3),
            FechaInicio = DateOnly.FromDateTime(reader.GetDateTime(4)),
            FechaFin = DateOnly.FromDateTime(reader.GetDateTime(5)),
            Estado = reader.GetString(6),
            CodigoQr = reader.GetString(7)
        };
    }

    public async Task<List<Acceso>> GetActivosAsync()
    {
        const string sql = """
            SELECT Id, MembresiaId, FechaHoraEntrada, FechaHoraSalida
            FROM dbo.Accesos
            WHERE FechaHoraSalida IS NULL
            ORDER BY FechaHoraEntrada;
            """;

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        await connection.OpenAsync();
        await using var reader = await command.ExecuteReaderAsync();
        var accesos = new List<Acceso>();
        while (await reader.ReadAsync())
        {
            accesos.Add(ReadAcceso(reader));
        }

        return accesos;
    }

    public async Task<List<Acceso>> GetUltimosPorMembresiaAsync(int membresiaId, int limite = 10)
    {
        const string sql = """
            SELECT TOP (@Limite) Id, MembresiaId, FechaHoraEntrada, FechaHoraSalida
            FROM dbo.Accesos
            WHERE MembresiaId = @MembresiaId
            ORDER BY FechaHoraEntrada DESC;
            """;

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Limite", SqlDbType.Int).Value = limite;
        command.Parameters.Add("@MembresiaId", SqlDbType.Int).Value = membresiaId;
        await connection.OpenAsync();
        await using var reader = await command.ExecuteReaderAsync();
        var accesos = new List<Acceso>();
        while (await reader.ReadAsync())
        {
            accesos.Add(ReadAcceso(reader));
        }

        return accesos;
    }

    public async Task<int> GetAforoAsync()
    {
        const string sql = "SELECT COUNT(*) FROM dbo.Accesos WHERE FechaHoraSalida IS NULL;";
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        await connection.OpenAsync();
        return Convert.ToInt32(await command.ExecuteScalarAsync());
    }

    public Task<int> CountActivosAsync() => GetAforoAsync();

    private static Acceso ReadAcceso(SqlDataReader reader) => new()
    {
        Id = reader.GetInt32(0),
        MembresiaId = reader.GetInt32(1),
        FechaHoraEntrada = reader.GetDateTime(2),
        FechaHoraSalida = reader.IsDBNull(3) ? null : reader.GetDateTime(3)
    };
}
