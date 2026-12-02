// Premium encrypted backup. The whole database is serialised, then encrypted
// with a key derived from the journal passphrase (fresh salt, PBKDF2-SHA256,
// AES-GCM). Without the passphrase the file is unreadable. Restoring replaces
// everything on this device.
import { db } from '../../db/schema'
import { binaryReplacer, binaryReviver, dumpTables, fromBase64 } from '../../db/exportData'
import { decryptText, deriveKey, encryptText, PBKDF2_ITERATIONS, randomBytes, toBase64, unlockWith } from '../../journal/crypto'

export const BACKUP_FORMAT = 'stride-backup-v1'

interface BackupFile { format: string; app: 'Stride'; createdAt: string; salt: string; iterations: number; iv: string; ciphertext: string }

export async function createBackup(passphrase: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const profile = await db.profile.get('me')
  if (!profile || !(await unlockWith(passphrase, profile.cryptoMeta))) throw new Error('wrong-passphrase')
  const plain = JSON.stringify(await dumpTables(), binaryReplacer)
  const salt = randomBytes(16)
  const key = await deriveKey(passphrase, salt, iterations)
  const sealed = await encryptText(key, plain)
  const file: BackupFile = { format: BACKUP_FORMAT, app: 'Stride', createdAt: new Date().toISOString(), salt: toBase64(salt), iterations, iv: toBase64(sealed.iv), ciphertext: toBase64(sealed.ciphertext) }
  return JSON.stringify(file)
}

export async function restoreBackup(fileText: string, passphrase: string): Promise<void> {
  let file: BackupFile
  try { file = JSON.parse(fileText) } catch { throw new Error('not-a-backup') }
  if (file.format !== BACKUP_FORMAT) throw new Error('not-a-backup')
  const key = await deriveKey(passphrase, fromBase64(file.salt), file.iterations)
  let plain: string
  try { plain = await decryptText(key, { iv: fromBase64(file.iv), ciphertext: fromBase64(file.ciphertext).buffer }) } catch { throw new Error('wrong-passphrase') }
  const tables = JSON.parse(plain, binaryReviver) as Record<string, unknown[]>
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear()
      const rows = tables[t.name]
      if (rows?.length) await t.bulkPut(rows as never[])
    }
  })
}
