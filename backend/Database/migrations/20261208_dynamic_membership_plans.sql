IF OBJECT_ID('dbo.PreciosMembresia', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PreciosMembresia (
        Id INT NOT NULL IDENTITY(1,1) PRIMARY KEY,
        Tipo NVARCHAR(20) NOT NULL UNIQUE,
        Nombre NVARCHAR(80) NOT NULL,
        DuracionDias INT NOT NULL CHECK (DuracionDias > 0),
        Monto DECIMAL(10,2) NOT NULL CHECK (Monto > 0),
        Activo BIT NOT NULL DEFAULT 1
    );
END
ELSE
BEGIN
    IF COL_LENGTH('dbo.PreciosMembresia', 'Id') IS NULL
       OR COL_LENGTH('dbo.PreciosMembresia', 'Nombre') IS NULL
       OR COL_LENGTH('dbo.PreciosMembresia', 'DuracionDias') IS NULL
       OR COL_LENGTH('dbo.PreciosMembresia', 'Activo') IS NULL
    BEGIN
        IF OBJECT_ID('dbo.PreciosMembresiaMigracion', 'U') IS NOT NULL
            DROP TABLE dbo.PreciosMembresiaMigracion;

        CREATE TABLE dbo.PreciosMembresiaMigracion (
            Id INT NOT NULL IDENTITY(1,1) PRIMARY KEY,
            Tipo NVARCHAR(20) NOT NULL UNIQUE,
            Nombre NVARCHAR(80) NOT NULL,
            DuracionDias INT NOT NULL CHECK (DuracionDias > 0),
            Monto DECIMAL(10,2) NOT NULL CHECK (Monto > 0),
            Activo BIT NOT NULL DEFAULT 1
        );

        DECLARE @TieneNombre BIT = IIF(COL_LENGTH('dbo.PreciosMembresia', 'Nombre') IS NULL, 0, 1);
        DECLARE @TieneDuracion BIT = IIF(COL_LENGTH('dbo.PreciosMembresia', 'DuracionDias') IS NULL, 0, 1);
        DECLARE @TieneActivo BIT = IIF(COL_LENGTH('dbo.PreciosMembresia', 'Activo') IS NULL, 0, 1);
        DECLARE @Sql NVARCHAR(MAX);

        SET @Sql = N'
            INSERT INTO dbo.PreciosMembresiaMigracion
                (Tipo, Nombre, DuracionDias, Monto, Activo)
            SELECT Tipo,
                   ' + IIF(@TieneNombre = 1,
                       'COALESCE(NULLIF(Nombre, ''''), CASE Tipo WHEN ''mensual'' THEN ''Plan mensual'' WHEN ''anual'' THEN ''Plan anual'' WHEN ''familiar'' THEN ''Plan familiar'' ELSE Tipo END)',
                       'CASE Tipo WHEN ''mensual'' THEN ''Plan mensual'' WHEN ''anual'' THEN ''Plan anual'' WHEN ''familiar'' THEN ''Plan familiar'' ELSE Tipo END') + ',
                   ' + IIF(@TieneDuracion = 1,
                       'COALESCE(NULLIF(DuracionDias, 0), CASE Tipo WHEN ''anual'' THEN 365 ELSE 30 END)',
                       'CASE Tipo WHEN ''anual'' THEN 365 ELSE 30 END') + ',
                   Monto,
                   ' + IIF(@TieneActivo = 1, 'COALESCE(Activo, 1)', '1') + '
            FROM dbo.PreciosMembresia;';
        EXEC sys.sp_executesql @Sql;

        DROP TABLE dbo.PreciosMembresia;
        EXEC sys.sp_rename 'dbo.PreciosMembresiaMigracion', 'PreciosMembresia';
    END
END;

IF NOT EXISTS (SELECT 1 FROM dbo.PreciosMembresia WHERE Tipo = 'mensual')
    INSERT INTO dbo.PreciosMembresia (Tipo, Nombre, DuracionDias, Monto, Activo)
    VALUES ('mensual', 'Plan mensual', 30, 599.00, 1);
IF NOT EXISTS (SELECT 1 FROM dbo.PreciosMembresia WHERE Tipo = 'anual')
    INSERT INTO dbo.PreciosMembresia (Tipo, Nombre, DuracionDias, Monto, Activo)
    VALUES ('anual', 'Plan anual', 365, 4599.00, 1);
IF NOT EXISTS (SELECT 1 FROM dbo.PreciosMembresia WHERE Tipo = 'familiar')
    INSERT INTO dbo.PreciosMembresia (Tipo, Nombre, DuracionDias, Monto, Activo)
    VALUES ('familiar', 'Plan familiar', 30, 899.00, 1);

DECLARE @TipoConstraint NVARCHAR(128);
SELECT @TipoConstraint = name
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID('dbo.Membresias')
  AND definition LIKE '%Tipo%';
IF @TipoConstraint IS NOT NULL
BEGIN
    DECLARE @DropTipoSql NVARCHAR(300) =
        N'ALTER TABLE dbo.Membresias DROP CONSTRAINT ' + QUOTENAME(@TipoConstraint) + ';';
    EXEC sys.sp_executesql @DropTipoSql;
END;
