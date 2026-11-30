using System.Data;
using Api.Models;
using Microsoft.Data.SqlClient;

namespace Api.Repositories;

public class SqlPromoRepository : IPromoRepository
{
    private readonly string _connectionString;

    public SqlPromoRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:DefaultConnection.");
    }

    public async Task<IReadOnlyList<Promo>> GetVigentesAsync(DateOnly hoy)
    {
        const string sql = """
            SELECT Id, Titulo, Descripcion, Descuento, FechaInicio, FechaFin, CreadoPor, Estado
            FROM Promos
            WHERE Estado = 'vigente'
              AND FechaInicio <= @Hoy
              AND FechaFin >= @Hoy
            ORDER BY FechaFin ASC, Titulo ASC;
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@Hoy", SqlDbType.Date).Value = hoy.ToDateTime(TimeOnly.MinValue);

        await conn.OpenAsync();
        await using var reader = await cmd.ExecuteReaderAsync();

        var promos = new List<Promo>();
        while (await reader.ReadAsync())
        {
            promos.Add(new Promo
            {
                Id = reader.GetInt32(0),
                Titulo = reader.GetString(1),
                Descripcion = reader.IsDBNull(2) ? null : reader.GetString(2),
                Descuento = reader.GetDecimal(3),
                FechaInicio = DateOnly.FromDateTime(reader.GetDateTime(4)),
                FechaFin = DateOnly.FromDateTime(reader.GetDateTime(5)),
                CreadoPor = reader.GetInt32(6),
                Estado = reader.GetString(7)
            });
        }

        return promos;
    }

    public async Task<Promo?> GetByIdAsync(int id)
    {
        const string sql = """
            SELECT Id, Titulo, Descripcion, Descuento, FechaInicio, FechaFin, CreadoPor, Estado
            FROM Promos
            WHERE Id = @Id;
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@Id", SqlDbType.Int).Value = id;

        await conn.OpenAsync();
        await using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? ReadPromo(reader) : null;
    }

    public async Task AddAsync(Promo promo)
    {
        const string sql = """
            INSERT INTO Promos (Titulo, Descripcion, Descuento, FechaInicio, FechaFin, CreadoPor, Estado)
            OUTPUT INSERTED.Id
            VALUES (@Titulo, @Descripcion, @Descuento, @FechaInicio, @FechaFin, @CreadoPor, @Estado);
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        AddPromoParameters(cmd, promo);

        await conn.OpenAsync();
        promo.Id = Convert.ToInt32(await cmd.ExecuteScalarAsync());
    }

    public async Task UpdateAsync(Promo promo)
    {
        const string sql = """
            UPDATE Promos
            SET Titulo = @Titulo,
                Descripcion = @Descripcion,
                Descuento = @Descuento,
                FechaInicio = @FechaInicio,
                FechaFin = @FechaFin,
                Estado = @Estado
            WHERE Id = @Id;
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        AddPromoParameters(cmd, promo);
        cmd.Parameters.Add("@Id", SqlDbType.Int).Value = promo.Id;

        await conn.OpenAsync();
        await cmd.ExecuteNonQueryAsync();
    }

    public async Task DeleteAsync(int id)
    {
        const string sql = "DELETE FROM Promos WHERE Id = @Id;";

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@Id", SqlDbType.Int).Value = id;

        await conn.OpenAsync();
        await cmd.ExecuteNonQueryAsync();
    }

    private static Promo ReadPromo(SqlDataReader reader) => new()
    {
        Id = reader.GetInt32(0),
        Titulo = reader.GetString(1),
        Descripcion = reader.IsDBNull(2) ? null : reader.GetString(2),
        Descuento = reader.GetDecimal(3),
        FechaInicio = DateOnly.FromDateTime(reader.GetDateTime(4)),
        FechaFin = DateOnly.FromDateTime(reader.GetDateTime(5)),
        CreadoPor = reader.GetInt32(6),
        Estado = reader.GetString(7)
    };

    private static void AddPromoParameters(SqlCommand cmd, Promo promo)
    {
        cmd.Parameters.Add("@Titulo", SqlDbType.NVarChar, 120).Value = promo.Titulo;
        cmd.Parameters.Add("@Descripcion", SqlDbType.NVarChar, 500).Value =
            (object?)promo.Descripcion ?? DBNull.Value;
        var descuento = cmd.Parameters.Add("@Descuento", SqlDbType.Decimal);
        descuento.Precision = 10;
        descuento.Scale = 2;
        descuento.Value = promo.Descuento;
        cmd.Parameters.Add("@FechaInicio", SqlDbType.Date).Value =
            promo.FechaInicio.ToDateTime(TimeOnly.MinValue);
        cmd.Parameters.Add("@FechaFin", SqlDbType.Date).Value =
            promo.FechaFin.ToDateTime(TimeOnly.MinValue);
        cmd.Parameters.Add("@CreadoPor", SqlDbType.Int).Value = promo.CreadoPor;
        cmd.Parameters.Add("@Estado", SqlDbType.NVarChar, 20).Value = promo.Estado;
    }
}
