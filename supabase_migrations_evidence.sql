-- Add new columns for Smart Evidence
ALTER TABLE attendance_records 
ADD COLUMN accuracy_meters FLOAT,
ADD COLUMN evidence_url TEXT,
ADD COLUMN risk_level TEXT; -- 'low', 'medium', 'high'
