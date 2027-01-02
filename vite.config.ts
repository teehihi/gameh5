import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Derive the offline list from Vite output so a renamed font or atlas cannot be missed.
function offline(): Plugin {
  return {
    name: 'gameh5-offline',
    apply: 'build',
    writeBundle(options) {
      const out = resolve(options.dir ?? 'dist')
      const files = readdirSync(out, { withFileTypes: true, recursive: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) =>
          join(f.parentPath, f.name)
            .slice(out.length + 1)
            .replaceAll('\\', '/'),
        )
        .sort()
      // Source packs stay in assets/. Fail closed on accidental additions
      // instead of silently shipping a 76 MB development archive offline.
      const master = files.find(
        (path) =>
          /(^|\/)card-art-source\/|\.zip$|\.png$/i.test(path) && !/^ui\/icon-(192|512)\.png$/.test(path),
      )
      if (master) throw new Error('Unexpected source asset in the offline build: ' + master)
      const worker = readFileSync('scripts/service-worker.js', 'utf8')
      const hash = createHash('sha256').update(worker)
      for (const file of files) hash.update(file).update(readFileSync(join(out, file)))
      const preamble =
        'const version=' +
        JSON.stringify(hash.digest('hex').slice(0, 16)) +
        ';\nconst assets=' +
        JSON.stringify(files) +
        ';\n'
      writeFileSync(join(out, 'sw.js'), preamble + worker)
    },
  }
}
export default defineConfig({ base: './', assetsInclude: ['**/*.glb'], plugins: [react(), offline()] })
