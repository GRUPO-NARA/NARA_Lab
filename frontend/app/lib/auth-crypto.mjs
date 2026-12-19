import { createHash, randomBytes, createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto';

/** Utilitários de armazenamento com primitivas padrão do Node; não implementa algoritmos próprios. */
export const randomToken = () => randomBytes(32).toString('base64url');
export const digest = value => createHash('sha256').update(value).digest('hex');
export function equalTokens(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== 43 || b.length !== 43) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
/** Vincula o ciphertext ao hash da sessão usando associated data do AES-256-GCM. */
export function seal(value, key, sessionHash) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(sessionHash));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
}
export function unseal(value, key, sessionHash) {
  const bytes = Buffer.from(value, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(sessionHash));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8'));
}
