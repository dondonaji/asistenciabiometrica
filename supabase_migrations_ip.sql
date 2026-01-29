-- Add Trusted IP support columns
ALTER TABLE attendance_records 
ADD COLUMN ip_address TEXT,
ADD COLUMN is_trusted_ip BOOLEAN DEFAULT FALSE;
