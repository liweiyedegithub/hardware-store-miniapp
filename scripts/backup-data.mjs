import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
const backupRoot = path.join(repoRoot, 'backups', timestamp)

const files = [
  ['data/app.db', 'app.db'],
  ['data/uploads', 'uploads']
]

fs.mkdirSync(backupRoot, { recursive: true })

for (const [sourceRelative, targetRelative] of files) {
  const source = path.join(repoRoot, sourceRelative)
  const target = path.join(backupRoot, targetRelative)

  if (!fs.existsSync(source)) {
    console.warn(`skip missing ${sourceRelative}`)
    continue
  }

  fs.cpSync(source, target, { recursive: true })
  console.log(`backed up ${sourceRelative} -> ${path.relative(repoRoot, target)}`)
}

console.log(`backup complete: ${path.relative(repoRoot, backupRoot)}`)
