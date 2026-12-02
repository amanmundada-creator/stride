import { describe, expect, it } from 'vitest'
import { createCryptoMeta, decryptText, deriveKey, encryptText, PBKDF2_ITERATIONS, unlockWith } from './crypto'

const FAST = 1_000 // keep most tests quick; one test uses the real iteration count

describe('journal encryption', () => {
  it('round-trips text, including Hindi and emoji', async () => {
    const { key } = await createCryptoMeta('correct horse', FAST)
    const text = 'Aaj thoda thak gaya. आज का दिन अच्छा था 🌙\nLine two.'
    const sealed = await encryptText(key, text)
    expect(await decryptText(key, sealed)).toBe(text)
  })

  it('stores ciphertext only: the plaintext is not in the bytes', async () => {
    const { key } = await createCryptoMeta('pw-12345', FAST)
    const sealed = await encryptText(key, 'my secret crush is on the cricket team')
    const raw = new TextDecoder().decode(sealed.ciphertext)
    expect(raw).not.toContain('secret')
    expect(sealed.iv).toHaveLength(12)
  })

  it('uses a fresh IV for every write', async () => {
    const { key } = await createCryptoMeta('pw-12345', FAST)
    const a = await encryptText(key, 'same')
    const b = await encryptText(key, 'same')
    expect(Buffer.from(a.iv).equals(Buffer.from(b.iv))).toBe(false)
    expect(Buffer.from(a.ciphertext).equals(Buffer.from(b.ciphertext))).toBe(false)
  })

  it('a wrong passphrase cannot unlock or decrypt', async () => {
    const { key, meta } = await createCryptoMeta('right-pass', FAST)
    const sealed = await encryptText(key, 'hello')
    expect(await unlockWith('wrong-pass', meta)).toBeNull()
    const wrong = await deriveKey('wrong-pass', meta.salt, meta.iterations)
    await expect(decryptText(wrong, sealed)).rejects.toThrow()
  })

  it('the right passphrase unlocks with a key that can read old entries', async () => {
    const { key, meta } = await createCryptoMeta('right-pass', FAST)
    const sealed = await encryptText(key, 'from last week')
    const again = await unlockWith('right-pass', meta)
    expect(again).not.toBeNull()
    expect(await decryptText(again!, sealed)).toBe('from last week')
  })

  it('detects tampering', async () => {
    const { key } = await createCryptoMeta('pw-12345', FAST)
    const sealed = await encryptText(key, 'do not change me')
    const bytes = new Uint8Array(sealed.ciphertext.slice(0))
    bytes[0] = bytes[0]! ^ 0xff
    await expect(decryptText(key, { iv: sealed.iv, ciphertext: bytes.buffer })).rejects.toThrow()
  })

  it('the key cannot be exported', async () => {
    const { key } = await createCryptoMeta('pw-12345', FAST)
    expect(key.extractable).toBe(false)
    await expect(crypto.subtle.exportKey('raw', key)).rejects.toThrow()
  })

  it('works with the real iteration count', async () => {
    const { key, meta } = await createCryptoMeta('real-cost-passphrase')
    expect(meta.iterations).toBe(PBKDF2_ITERATIONS)
    expect(await decryptText(key, await encryptText(key, 'ok'))).toBe('ok')
  }, 20_000)
})
