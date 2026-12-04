using System.Data;
using Api.Models;
using Microsoft.Data.SqlClient;

namespace Api.Repositories;

/// <summary>
/// Repositorio SQL Server para las tablas Membresias, Promos (lectura de título) y Pagos.
/// </summary>
public class SqlMembresiaRepository : IMembresiaRepository, IPagoRepository
{
    private readonly string _connectionString;

    public SqlMembresiaRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:DefaultConnection.");
    }

    public async Task<Membresia?> GetByUsuarioIdAsync(int usuarioId)
    {
        const string sql = """
            SELECT Id, UsuarioId, Tipo, PromoId, FechaInicio, FechaFin, Estado, CodigoQr
            FROM Membresias
            WHERE UsuarioId = @UsuarioId;
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;

        await conn.OpenAsync();
        await using var reader = await cmd.ExecuteReaderAsync();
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

    public async Task<Membresia?> GetByCodigoQrAsync(string codigoQr)
    {
        const string sql = """
            SELECT Id, UsuarioId, Tipo, PromoId, FechaInicio, FechaFin, Estado, CodigoQr
            FROM Membresias
            WHERE CodigoQr = @CodigoQr;
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@CodigoQr", SqlDbType.NVarChar, 100).Value = codigoQr;

        await conn.OpenAsync();
        await using var reader = await cmd.ExecuteReaderAsync();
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

    public async Task<int> CountActivasAsync()
    {
        const string sql = """
            SELECT COUNT(*)
            FROM Membresias
            WHERE Estado = 'activa' AND FechaFin >= @Hoy;
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@Hoy", SqlDbType.Date).Value =
            DateOnly.FromDateTime(DateTime.Today).ToDateTime(TimeOnly.MinValue);

        await conn.OpenAsync();
        return Convert.ToInt32(await cmd.ExecuteScalarAsync());
    }

    public async Task<decimal> GetTotalAsync(string periodo)
    {
        var hoy = DateOnly.FromDateTime(DateTime.Today);
        var inicio = periodo switch
        {
            "dia" => hoy,
            "semana" => hoy.AddDays(-(((int)hoy.DayOfWeek + 6) % 7)),
            "mes" => new DateOnly(hoy.Year, hoy.Month, 1),
            _ => throw new ArgumentOutOfRangeException(nameof(periodo), "Periodo no válido.")
        };

        const string sql = """
            SELECT COALESCE(SUM(Monto), 0)
            FROM Pagos
            WHERE FechaPago >= @Inicio AND FechaPago <= @Fin;
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@Inicio", SqlDbType.Date).Value = inicio.ToDateTime(TimeOnly.MinValue);
        cmd.Parameters.Add("@Fin", SqlDbType.Date).Value = hoy.ToDateTime(TimeOnly.MinValue);

        await conn.OpenAsync();
        return Convert.ToDecimal(await cmd.ExecuteScalarAsync());
    }

    public async Task<Pago?> GetUltimoPagoPorMembresiaAsync(int membresiaId)
    {
        const string sql = """
            SELECT TOP (1) Id, MembresiaId, Monto, FechaPago, Metodo, RegistradoPor
            FROM Pagos
            WHERE MembresiaId = @MembresiaId
            ORDER BY FechaPago DESC, Id DESC;
            """;

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@MembresiaId", SqlDbType.Int).Value = membresiaId;

        await conn.OpenAsync();
        await using var reader = await cmd.ExecuteReaderAsync();
        if (!await reader.ReadAsync())
        {
            return null;
        }

        return new Pago
        {
            Id = reader.GetInt32(0),
            MembresiaId = reader.GetInt32(1),
            Monto = reader.GetDecimal(2),
            FechaPago = DateOnly.FromDateTime(reader.GetDateTime(3)),
            Metodo = reader.GetString(4),
            RegistradoPor = reader.GetInt32(5)
        };
    }

    public async Task<string?> GetPromoTituloByIdAsync(int promoId)
    {
        const string sql = "SELECT Titulo FROM Promos WHERE Id = @PromoId;";

        await using var conn = new SqlConnection(_connectionString);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@PromoId", SqlDbType.Int).Value = promoId;

        await conn.OpenAsync();
        var result = await cmd.ExecuteScalarAsync();
        return result is DBNull or null ? null : Convert.ToString(result);
    }

    public async Task<Membresia> CreateOrRenewWithPagoAsync(Membresia membresia, Pago pago)
    {
        await using var conn = new SqlConnection(_connectionString);
        await conn.OpenAsync();
        await using var tx = (SqlTransaction)await conn.BeginTransactionAsync();

        try
        {
            const string findSql = "SELECT Id, CodigoQr FROM Membresias WHERE UsuarioId = @UsuarioId;";
            int? existingId = null;
            string? existingQr = null;

            await using (var findCmd = new SqlCommand(findSql, conn, tx))
            {
                findCmd.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = membresia.UsuarioId;
                await using var reader = await findCmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    existingId = reader.GetInt32(0);
                    existingQr = reader.GetString(1);
                }
            }

            if (existingId is null)
            {
                const string insertSql = """
                    INSERT INTO Membresias (UsuarioId, Tipo, PromoId, FechaInicio, FechaFin, Estado, CodigoQr)
                    OUTPUT INSERTED.Id
                    VALUES (@UsuarioId, @Tipo, @PromoId, @FechaInicio, @FechaFin, @Estado, @CodigoQr);
                    """;

                await using var insertCmd = new SqlCommand(insertSql, conn, tx);
                insertCmd.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = membresia.UsuarioId;
                insertCmd.Parameters.Add("@Tipo", SqlDbType.NVarChar, 20).Value = membresia.Tipo;
                insertCmd.Parameters.Add("@PromoId", SqlDbType.Int).Value = (object?)membresia.PromoId ?? DBNull.Value;
                insertCmd.Parameters.Add("@FechaInicio", SqlDbType.Date).Value = membresia.FechaInicio.ToDateTime(TimeOnly.MinValue);
                insertCmd.Parameters.Add("@FechaFin", SqlDbType.Date).Value = membresia.FechaFin.ToDateTime(TimeOnly.MinValue);
                insertCmd.Parameters.Add("@Estado", SqlDbType.NVarChar, 20).Value = membresia.Estado;
                insertCmd.Parameters.Add("@CodigoQr", SqlDbType.NVarChar, 100).Value = membresia.CodigoQr;

                membresia.Id = Convert.ToInt32(await insertCmd.ExecuteScalarAsync());
            }
            else
            {
                const string updateSql = """
                    UPDATE Membresias
                    SET Tipo = @Tipo,
                        PromoId = @PromoId,
                        FechaInicio = @FechaInicio,
                        FechaFin = @FechaFin,
                        Estado = @Estado
                    WHERE Id = @Id;
                    """;

                await using var updateCmd = new SqlCommand(updateSql, conn, tx);
                updateCmd.Parameters.Add("@Id", SqlDbType.Int).Value = existingId.Value;
                updateCmd.Parameters.Add("@Tipo", SqlDbType.NVarChar, 20).Value = membresia.Tipo;
                updateCmd.Parameters.Add("@PromoId", SqlDbType.Int).Value = (object?)membresia.PromoId ?? DBNull.Value;
                updateCmd.Parameters.Add("@FechaInicio", SqlDbType.Date).Value = membresia.FechaInicio.ToDateTime(TimeOnly.MinValue);
                updateCmd.Parameters.Add("@FechaFin", SqlDbType.Date).Value = membresia.FechaFin.ToDateTime(TimeOnly.MinValue);
                updateCmd.Parameters.Add("@Estado", SqlDbType.NVarChar, 20).Value = membresia.Estado;
                await updateCmd.ExecuteNonQueryAsync();

                membresia.Id = existingId.Value;
                membresia.CodigoQr = existingQr!;
            }

            const string pagoSql = """
                INSERT INTO Pagos (MembresiaId, Monto, FechaPago, Metodo, RegistradoPor)
                OUTPUT INSERTED.Id
                VALUES (@MembresiaId, @Monto, @FechaPago, @Metodo, @RegistradoPor);
                """;

            await using (var pagoCmd = new SqlCommand(pagoSql, conn, tx))
            {
                pagoCmd.Parameters.Add("@MembresiaId", SqlDbType.Int).Value = membresia.Id;
                var monto = pagoCmd.Parameters.Add("@Monto", SqlDbType.Decimal);
                monto.Precision = 10;
                monto.Scale = 2;
                monto.Value = pago.Monto;
                pagoCmd.Parameters.Add("@FechaPago", SqlDbType.Date).Value = pago.FechaPago.ToDateTime(TimeOnly.MinValue);
                pagoCmd.Parameters.Add("@Metodo", SqlDbType.NVarChar, 20).Value = pago.Metodo;
                pagoCmd.Parameters.Add("@RegistradoPor", SqlDbType.Int).Value = pago.RegistradoPor;
                pago.Id = Convert.ToInt32(await pagoCmd.ExecuteScalarAsync());
                pago.MembresiaId = membresia.Id;
            }

            await tx.CommitAsync();
            return membresia;
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }
}
