/* ============================================================
   Secret encryption for API keys at rest (AES-256-GCM).
   Stored format:  enc:v1:<iv_b64>:<tag_b64>:<ciphertext_b64>
   - encryptSecret(text)  -> encrypted blob (or "" for empty)
   - decryptSecret(blob)  -> plaintext; passes through legacy
                             plaintext values transparently.
   Key derives from ENCRYPTION_KEY (preferred) or AUTH_SECRET.
   ============================================================ */
import crypto from "crypto";

const PREFIX = "enc:v1:";

function keyBytes() {
  const raw = process.env.ENCRYPTION_KEY || process.env.AUTH_SECRET || "";
  if (!raw) throw new Error("ENCRYPTION_KEY (or AUTH_SECRET) is not set");
  return crypto.createHash("sha256").update(raw).digest(); // 32 bytes
}

export function encryptSecret(text) {
  const plain = (text ?? "").toString();
  if (!plain) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyBytes(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + [iv.toString("base64"), tag.toString("base64"), ct.toString("base64")].join(":");
}

export function decryptSecret(blob) {
  const v = (blob ?? "").toString();
  if (!v) return "";
  if (!v.startsWith(PREFIX)) return v; // legacy plaintext — pass through
  try {
    const [ivB, tagB, ctB] = v.slice(PREFIX.length).split(":");
    const decipher = crypto.createDecipheriv("aes-256-gcm", keyBytes(), Buffer.from(ivB, "base64"));
    decipher.setAuthTag(Buffer.from(tagB, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(ctB, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return ""; // tampered / wrong key
  }
}
