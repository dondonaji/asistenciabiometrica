-- 🚨 KIOSK MODE UPDATE (RE-SEND) 🚨

-- 1. Agregar campo para el Nombre/ID del empleado
ALTER TABLE attendance_records ADD COLUMN IF NOT EXISTS employee_name TEXT;

-- 2. Asegurar permisos (RLS)
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Insert" ON attendance_records;
CREATE POLICY "Public Insert" ON attendance_records FOR INSERT WITH CHECK (true);
