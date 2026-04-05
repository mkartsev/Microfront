import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import readline from 'node:readline'

const children = []

function pipeWithPrefix(label, stream, target) {
  const rl = readline.createInterface({ input: stream })
  rl.on('line', (line) => target.write(`${label}: ${line}\n`))
  return rl
}

function run(label, args) {
  const child = spawn('yarn', args, {
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: process.platform === 'win32'
  })

  const out = pipeWithPrefix(label, child.stdout, process.stdout)
  const err = pipeWithPrefix(label, child.stderr, process.stderr)

  children.push({ child, out, err })

  child.on('exit', (code) => {
    shutdown(code ?? 1)
  })
}

function shutdown(exitCode = 0) {
  for (const { child, out, err } of children) {
    out.close()
    err.close()
    if (child.exitCode === null && child.signalCode === null) {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
          stdio: 'ignore',
          shell: false
        })
      } else {
        child.kill('SIGTERM')
      }
    }
  }
  process.exit(exitCode)
}

function parseAppArgs(argv) {
  const selected = []
  let includeAll = false

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]

    if (arg === '--all') {
      includeAll = true
      continue
    }

    if (arg === '--app') {
      const value = argv[i + 1]
      if (!value || value.startsWith('-')) {
        throw new Error('--app requires value, for example: --app remote')
      }
      selected.push(...String(value).split(',').map((v) => v.trim()).filter(Boolean))
      i += 1
      continue
    }

    if (arg.startsWith('--app=')) {
      selected.push(...arg.slice('--app='.length).split(',').map((v) => v.trim()).filter(Boolean))
    }
  }

  return {
    selected: [...new Set(selected)],
    includeAll
  }
}

function getManifestAppIds() {
  const manifestPath = resolve(process.cwd(), 'apps.manifest.json')
  const raw = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const apps = Array.isArray(raw?.apps) ? raw.apps : []
  return apps.map((app) => app?.id).filter((id) => typeof id === 'string' && id.length > 0)
}

process.on('SIGINT', () => shutdown(130))
process.on('SIGTERM', () => shutdown(143))

const manifestAppIds = getManifestAppIds()
const { selected: selectedAppIds, includeAll } = parseAppArgs(process.argv.slice(2))

for (const id of selectedAppIds) {
  if (!manifestAppIds.includes(id)) {
    throw new Error(`Unknown app id: ${id}`)
  }
}

const appsToRun = selectedAppIds.length > 0 ? selectedAppIds : includeAll ? manifestAppIds : []

for (const appId of appsToRun) {
  run(`${appId}:dev`, ['workspace', appId, 'dev'])
}

run('server:dev', ['workspace', 'server', 'dev'])
run('host:dev', ['workspace', 'host', 'dev'])
