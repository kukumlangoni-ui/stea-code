/**
 * 6‑digit OTP helper for the SteaCode soft gate.
 *
 * Design notes:
 *  - We STORE the SHA‑256 HASH of the code in D1 — the plaintext 6‑digit
 *    number is generated in memory, emailed to the user, and immediately
 *    discarded. Never persisted, never logged.
 *  - TTL is 10 minutes. On verify we mark the row as consumed_at so the
 *    same code cannot be replayed.
 */

import type { WorkerEnv } from "./index";

export const CODE_LENGTH = 6;
export const CODE_TTL_MIN = 10;

export function randomCode(): string {
  let out = "";
  while (out.length < CODE_LENGTH) {
    const byte = crypto.getRandomValues(new Uint8Array(1))[0];
    if (byte < 250) out += byte % 10;
  }
  return out;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function isoNow() { return new Date().toISOString(); }
function isoMinutesFromNow(mins: number) {
  return new Date(Date.now() + mins * 60 * 1000).toISOString();
}

export interface SendCodeResult {
  ok: boolean;
  emailSent: boolean;
  expiresAt?: string;
  error?: string;
  /** HTTP status returned by the provider (403 = sender/domain not allowed). */
  status?: number;
  code?: "EMAIL_NOT_CONFIGURED" | "EMAIL_REJECTED" | "DB_ERROR" | "RATE_LIMITED";
}

/**
 * Generate a fresh code for `email`, save the hash, attempt to email it.
 * Limit sends per mailbox. Only the latest challenge can be verified.
 */
export async function sendVerificationCode(email: string, env: WorkerEnv): Promise<SendCodeResult> {
  const safeEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeEmail)) {
    return { ok: false, emailSent: false, error: "Invalid email address" };
  }

  if (!env.RESEND_API_KEY) {
    return { ok: false, emailSent: false, error: "Email delivery unavailable.", code: "EMAIL_NOT_CONFIGURED" };
  }
  const code = randomCode();
  const codeHash = await sha256Hex(code);
  const createdAt = isoNow();
  const expiresAt = isoMinutesFromNow(CODE_TTL_MIN);
  const id = crypto.randomUUID();

  try {
    const result = await env.DB.prepare(
      `INSERT INTO verification_codes (id, email, code_hash, created_at, expires_at, created_by)
       SELECT ?, ?, ?, ?, ?, 'soft-gate'
       WHERE (SELECT count(*) FROM verification_codes WHERE email = ? AND expires_at > ?) < 5
       AND NOT EXISTS (SELECT 1 FROM verification_codes WHERE email = ? AND created_at > ?)`
    ).bind(id, safeEmail, codeHash, createdAt, expiresAt, safeEmail, createdAt, safeEmail, isoMinutesFromNow(-0.5)).run();
    if (!result.meta.changes) {
      return { ok: false, emailSent: false, code: "RATE_LIMITED", error: "Wait before requesting another code." };
    }
  } catch {
    return {
      ok: false,
      emailSent: false,
      error: "Could not store the verification code.",
      code: "DB_ERROR",
    };
  }

  // --- Send email ---
  const apiKey = env.RESEND_API_KEY as string | undefined;
  // steacode.com is verified in Resend — default to the domain sender.
  // RESEND_FROM (secret) overrides if we ever need a different sender.
  const from = env.RESEND_FROM || "SteaCode <login@steacode.com>";

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [safeEmail],
        subject: "Your SteaCode verification code",
        html: `
          <div style="font-family:-apple-system,sans-serif;max-width:420px;margin:0 auto;padding:32px;">
            <div style="font-weight:700;font-size:18px;margin-bottom:16px;">steacode</div>
            <p style="margin:0 0 8px;color:#5c5548;">Here is your verification code:</p>
            <div style="font-family:'JetBrains Mono',monospace;font-size:48px;font-weight:700;letter-spacing:12px;color:#d94226;margin:16px 0;">${code}</div>
            <p style="margin:0;color:#8a8071;font-size:13px;">This code expires in ${CODE_TTL_MIN} minutes. If you didn't request it, ignore this email.</p>
          </div>
        `.trim(),
        text: `Your SteaCode verification code: ${code}\nExpires in ${CODE_TTL_MIN} minutes.`,
      }),
    });
    if (!resp.ok) {
      const isRestrictedSender = resp.status === 403 && from.endsWith("@resend.dev");
      return {
        ok: false,
        emailSent: false,
        status: resp.status,
        error: isRestrictedSender
          ? "Email provider refused: onboarding@resend.dev can only send to the Resend account owner. Verify steacode.com in Resend and set RESEND_FROM."
          : `Email provider rejected the send (HTTP ${resp.status}).`,
        code: "EMAIL_REJECTED",
      };
    }
    return { ok: true, emailSent: true, expiresAt };
  } catch (err: any) {
    return {
      ok: false,
      emailSent: false,
      error: "Could not reach the email provider.",
      code: "EMAIL_REJECTED",
    };
  }
}

/**
 * Verify that the hash of the supplied code matches an unconsumed,
 * non‑expired row for this email. On success, mark consumed_at.
 */
export async function verifyCode(email: string, plaintextCode: string, env: WorkerEnv): Promise<{
  ok: boolean;
  reason?: "INVALID" | "EXPIRED" | "CONSUMED";
  expiresAt?: string;
}> {
  const safeEmail = email.trim().toLowerCase();
  const code = plaintextCode.replace(/\D/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, reason: "INVALID" };

  const codeHash = await sha256Hex(code);
  const now = isoNow();

  // Claim one attempt atomically. Only one concurrent correct submission wins.
  const row = await env.DB.prepare(
    `UPDATE verification_codes
     SET attempts = attempts + 1, consumed_at = CASE WHEN code_hash = ? THEN ? ELSE NULL END
     WHERE id = (SELECT id FROM verification_codes WHERE email = ? AND created_by = 'soft-gate'
                 ORDER BY created_at DESC LIMIT 1)
       AND consumed_at IS NULL AND expires_at > ? AND attempts < 5
     RETURNING consumed_at, expires_at`
  ).bind(codeHash, now, safeEmail, now).first<{ consumed_at: string | null; expires_at: string }>();
  if (!row?.consumed_at) return { ok: false, reason: "INVALID" };

  return { ok: true, expiresAt: row.expires_at };
}
