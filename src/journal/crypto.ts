// Journal encryption. AES-GCM 256 with a key derived from the passphrase via
// PBKDF2-SHA256. The key is created non-extractable: it can encrypt and
// decrypt, but its raw bytes can never be read back out, not even by our code.

export const PBKDF2_ITERATIONS = 600_000
const VERIFIER_TEXT = 'stride-journal-verifier-v1'

export interface Sealed {
  iv: Uint8Array<ArrayBuffer>
  ciphertext: ArrayBuffer
}

export interface CryptoMeta {
  salt: Uint8Array<ArrayBuffer>
  iterations: number
  verifier: Sealed
}

const enc = new TextEncoder()
const dec = new TextDecoder()

export function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(n))
}

export async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>, iterations = PBKDF2_ITERATIONS): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptText(key: CryptoKey, plaintext: string): Promise<Sealed> {
  const iv = randomBytes(12) // fresh IV for every write; never reused with a key
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext))
  return { iv, ciphertext }
}

/** Throws if the key is wrong or the ciphertext was tampered with. */
export async function decryptText(key: CryptoKey, sealed: Sealed): Promise<string> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.iv }, key, sealed.ciphertext)
  return dec.decode(plain)
}

/** Set up a new passphrase. Returns the key plus the metadata to store. */
export async function createCryptoMeta(passphrase: string, iterations = PBKDF2_ITERATIONS): Promise<{ key: CryptoKey; meta: CryptoMeta }> {
  const salt = randomBytes(16)
  const key = await deriveKey(passphrase, salt, iterations)
  const verifier = await encryptText(key, VERIFIER_TEXT)
  return { key, meta: { salt, iterations, verifier } }
}

/** Returns the key if the passphrase is right, or null. The passphrase itself is never stored. */
export async function unlockWith(passphrase: string, meta: CryptoMeta): Promise<CryptoKey | null> {
  const key = await deriveKey(passphrase, meta.salt, meta.iterations)
  try {
    return (await decryptText(key, meta.verifier)) === VERIFIER_TEXT ? key : null
  } catch {
    return null
  }
}

export function toBase64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}
