import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const backupArg = process.argv[2]

if (!backupArg) {
  console.error('Usage: node scripts/restore-data.mjs backups/<timestamp>')
  process.exit(1)
}

const backupRoot = path.resolve(repoRoot, backupArg)
if (!fs.existsSync(backupRoot)) {
  console.error(`Backup not found: ${backupArg}`)
  process.exit(1)
}

const files = [
  ['app.db', 'data/app.db'],
  ['uploads', 'data/uploads']
]

for (const [sourceRelative, targetRelative] of files) {
  const source = path.join(backupRoot, sourceRelative)
  const target = path.join(repoRoot, targetRelative)

  if (!fs.existsSync(source)) {
    console.warn(`skip missing ${sourceRelative}`)
    continue
  }

  fs.rmSync(target, { recursive: true, force: true })
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.cpSync(source, target, { recursive: true })
  console.log(`restored ${sourceRelative} -> ${targetRelative}`)
}

console.log('restore complete. Restart the API service before using the restored data.')
