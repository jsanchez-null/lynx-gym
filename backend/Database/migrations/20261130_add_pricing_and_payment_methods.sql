USE LynxGym;
GO

IF OBJECT_ID('dbo.PreciosMembresia', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PreciosMembresia (
        Tipo   NVARCHAR(20)   NOT NULL PRIMARY KEY
            CHECK (Tipo IN ('mensual', 'anual', 'familiar')),
        Monto  DECIMAL(10, 2) NOT NULL CHECK (Monto > 0)
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.PreciosMembresia WHERE Tipo = 'mensual')
    INSERT INTO dbo.PreciosMembresia (Tipo, Monto) VALUES ('mensual', 599.00);
IF NOT EXISTS (SELECT 1 FROM dbo.PreciosMembresia WHERE Tipo = 'anual')
    INSERT INTO dbo.PreciosMembresia (Tipo, Monto) VALUES ('anual', 4599.00);
IF NOT EXISTS (SELECT 1 FROM dbo.PreciosMembresia WHERE Tipo = 'familiar')
    INSERT INTO dbo.PreciosMembresia (Tipo, Monto) VALUES ('familiar', 899.00);
GO

DECLARE @MetodoConstraint sysname;
SELECT TOP (1) @MetodoConstraint = name
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID('dbo.Pagos')
  AND definition LIKE '%efectivo%'
  AND definition LIKE '%transferencia%'
  AND definition NOT LIKE '%credito%';

IF @MetodoConstraint IS NOT NULL
BEGIN
    EXEC (N'ALTER TABLE dbo.Pagos DROP CONSTRAINT ' + QUOTENAME(@MetodoConstraint));
END
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID('dbo.Pagos')
      AND name = 'CK_Pagos_Metodo'
)
BEGIN
    ALTER TABLE dbo.Pagos
        ADD CONSTRAINT CK_Pagos_Metodo
        CHECK (Metodo IN ('efectivo', 'credito', 'debito', 'transferencia'));
END
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE object_id = OBJECT_ID('dbo.Accesos')
      AND name = 'UX_Accesos_Membresia_Activo'
)
BEGIN
    CREATE UNIQUE INDEX UX_Accesos_Membresia_Activo
        ON dbo.Accesos (MembresiaId)
        WHERE FechaHoraSalida IS NULL;
END
GO
