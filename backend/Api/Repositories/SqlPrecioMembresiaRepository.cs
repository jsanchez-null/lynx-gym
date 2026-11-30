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
            SELECT Tipo, Monto
            FROM dbo.PreciosMembresia
            ORDER BY CASE Tipo
                WHEN 'mensual' THEN 1
                WHEN 'anual' THEN 2
                WHEN 'familiar' THEN 3
                ELSE 4
            END;
            """;

        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(sql, connection);
        await connection.OpenAsync();
        await using var reader = await command.ExecuteReaderAsync();

        var precios = new List<PrecioMembresia>();
        while (await reader.ReadAsync())
        {
            precios.Add(new PrecioMembresia
            {
                Tipo = reader.GetString(0),
                Monto = reader.GetDecimal(1)
            });
        }

        return precios;
    }

    public async Task UpdateAllAsync(IReadOnlyList<PrecioMembresia> precios)
    {
        const string sql = """
            MERGE dbo.PreciosMembresia WITH (HOLDLOCK) AS target
            USING (SELECT @Tipo AS Tipo, @Monto AS Monto) AS source
            ON target.Tipo = source.Tipo
            WHEN MATCHED THEN UPDATE SET Monto = source.Monto
            WHEN NOT MATCHED THEN INSERT (Tipo, Monto) VALUES (source.Tipo, source.Monto);
            """;

        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();
        await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync();

        foreach (var precio in precios)
        {
            await using var command = new SqlCommand(sql, connection, transaction);
            command.Parameters.Add("@Tipo", SqlDbType.NVarChar, 20).Value = precio.Tipo;
            var monto = command.Parameters.Add("@Monto", SqlDbType.Decimal);
            monto.Precision = 10;
            monto.Scale = 2;
            monto.Value = precio.Monto;
            await command.ExecuteNonQueryAsync();
        }

        await transaction.CommitAsync();
    }
}
