-- 🚨 EMERGENCY FIX SCRIPT 🚨

-- 1. Asegurar que las columnas existen (Evita error de "Column not found")
ALTER TABLE attendance_records ADD COLUMN IF NOT EXISTS accuracy_meters FLOAT;
ALTER TABLE attendance_records ADD COLUMN IF NOT EXISTS evidence_url TEXT;
ALTER TABLE attendance_records ADD COLUMN IF NOT EXISTS risk_level TEXT;
ALTER TABLE attendance_records ADD COLUMN IF NOT EXISTS device_info JSONB;

-- 2. ARREGLAR PERMISOS (RLS) - La causa más probable del error
-- Habilita seguridad a nivel de fila
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;

-- 🔥 PERMITIR INSERTAR A TODOS (Público/Anónimo) 🔥
-- Esto es necesario porque la app no tiene Login de usuario final aún.
DROP POLICY IF EXISTS "Enable insert for anon" ON attendance_records;
CREATE POLICY "Enable insert for anon"
ON attendance_records
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Permitir lectura (para el Admin Dashboard)
DROP POLICY IF EXISTS "Enable select for anon" ON attendance_records;
CREATE POLICY "Enable select for anon"
ON attendance_records
FOR SELECT
TO anon, authenticated
USING (true);

-- 3. Mensaje de éxito (opcional)
COMMENT ON TABLE attendance_records IS 'Permissions fixed for MVP demo';
