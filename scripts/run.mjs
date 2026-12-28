import { realpathSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
// Use the physical path when Desktop is a OneDrive junction.
const cwd = realpathSync('.')
const cli = spawnSync(process.execPath, ['node_modules/astro/astro.js', ...process.argv.slice(2)], {cwd, stdio:'inherit'})
process.exitCode = cli.status ?? 1

