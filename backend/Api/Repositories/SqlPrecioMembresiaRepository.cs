using System.Data;
using Api.Models;
using Microsoft.Data.SqlClient;

namespace Api.Repositories;

public class SqlPrecioMembresiaRepository : IPrecioMembresiaRepository
{
    private readonly string _connectionString;

    public SqlPrecioMembresiaRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:DefaultConnection.");
    }

    public async Task<IReadOnlyList<PrecioMembresia>> GetAllAsync()
    {
        const string sql = """
            SELECT Id, Tipo, Nombre, DuracionDias, Monto, Activo
            FROM dbo.PreciosMembresia
            ORDER BY Id;
            """;
        return await ReadManyAsync(sql);
    }

    public async Task<IReadOnlyList<PrecioMembresia>> GetActivosAsync()
    {
        const string sql = """
            SELECT Id, Tipo, Nombre, DuracionDias, Monto, Activo
            FROM dbo.PreciosMembresia
            WHERE Activo = 1
            ORDER BY Id;
            """;
        return await ReadManyAsync(sql);
    }

    public async Task<PrecioMembresia?> GetByIdAsync(int id)
    {
        const string sql = """
            SELECT Id, Tipo, Nombre, DuracionDias, Monto, Activo
            FROM dbo.PreciosMembresia
            WHERE Id = @Id;
            """;
        return await ReadOneAsync(sql, command => command.Parameters.Add("@Id", SqlDbType.Int).Value = id);
    }

    public async Task<PrecioMembresia?> GetByTipoAsync(string tipo)
    {
        const string sql = """
            SELECT Id, Tipo, Nombre, DuracionDias, Monto, Activo
            FROM dbo.PreciosMembresia
            WHERE Tipo = @Tipo;
            """;
        return await ReadOneAsync(sql, command => command.Parameters.Add("@Tipo", SqlDbType.NVarChar, 20).Value = tipo);
    }

    public async Task<PrecioMembresia> CreateAsync(PrecioMembresia precio)
    {
        const string sql = """
            INSERT INTO dbo.PreciosMembresia (Tipo, Nombre, DuracionDias, Monto, Activo)
            OUTPUT INSERTED.Id
            VALUES (@Tipo, @Nombre, @DuracionDias, @Monto, @Activo);
            """;
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        AddParameters(command, precio);
        await connection.OpenAsync();
        precio.Id = Convert.ToInt32(await command.ExecuteScalarAsync());
        return precio;
    }

    public async Task<PrecioMembresia?> UpdateAsync(PrecioMembresia precio)
    {
        const string sql = """
            UPDATE dbo.PreciosMembresia
            SET Tipo = @Tipo, Nombre = @Nombre, DuracionDias = @DuracionDias,
                Monto = @Monto, Activo = @Activo
            WHERE Id = @Id;
            """;
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        AddParameters(command, precio);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = precio.Id;
        await connection.OpenAsync();
        return await command.ExecuteNonQueryAsync() == 0 ? null : precio;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        const string sql = "DELETE FROM dbo.PreciosMembresia WHERE Id = @Id;";
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
        await connection.OpenAsync();
        return await command.ExecuteNonQueryAsync() > 0;
    }

    public async Task UpdateAllAsync(IReadOnlyList<PrecioMembresia> precios)
    {
        foreach (var precio in precios)
        {
            var existente = await GetByTipoAsync(precio.Tipo);
            if (existente is null)
            {
                await CreateAsync(precio);
            }
            else
            {
                existente.Nombre = precio.Nombre;
                existente.DuracionDias = precio.DuracionDias;
                existente.Monto = precio.Monto;
                existente.Activo = precio.Activo;
                await UpdateAsync(existente);
            }
        }
    }

    private async Task<IReadOnlyList<PrecioMembresia>> ReadManyAsync(string sql)
    {
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        await connection.OpenAsync();
        await using var reader = await command.ExecuteReaderAsync();
        var precios = new List<PrecioMembresia>();
        while (await reader.ReadAsync())
        {
            precios.Add(Read(reader));
        }
        return precios;
    }

    private async Task<PrecioMembresia?> ReadOneAsync(string sql, Action<SqlCommand> configure)
    {
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        configure(command);
        await connection.OpenAsync();
        await using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Read(reader) : null;
    }

    private static void AddParameters(SqlCommand command, PrecioMembresia precio)
    {
        command.Parameters.Add("@Tipo", SqlDbType.NVarChar, 20).Value = precio.Tipo;
        command.Parameters.Add("@Nombre", SqlDbType.NVarChar, 80).Value = precio.Nombre;
        command.Parameters.Add("@DuracionDias", SqlDbType.Int).Value = precio.DuracionDias;
        var monto = command.Parameters.Add("@Monto", SqlDbType.Decimal);
        monto.Precision = 10;
        monto.Scale = 2;
        monto.Value = precio.Monto;
        command.Parameters.Add("@Activo", SqlDbType.Bit).Value = precio.Activo;
    }

    private static PrecioMembresia Read(SqlDataReader reader) => new()
    {
        Id = reader.GetInt32(0),
        Tipo = reader.GetString(1),
        Nombre = reader.GetString(2),
        DuracionDias = reader.GetInt32(3),
        Monto = reader.GetDecimal(4),
        Activo = reader.GetBoolean(5)
    };
}
