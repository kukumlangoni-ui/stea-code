-- Apply once after 011, before deploying the verification handler.
ALTER TABLE verification_codes ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_verification_codes_latest ON verification_codes(email, created_at DESC);
