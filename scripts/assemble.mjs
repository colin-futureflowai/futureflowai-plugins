// Zet de gebouwde plugins (door update.sh in een tijdelijke map) op hun plek:
// - de platform-marketplace (deze repo): futureflowai, de uitgefaseerde kopieën (gimc en de partnerplugins van vóór
//   1.23: dezelfde inhoud plus een zichtbare verhuismelding) en marketplace.json;
// - per partner een eigen marketplace-repo `<pluginId>-plugins` met alleen zijn plugin. Marketplace en plugin heten
//   daar gelijk aan het plugin-id; de platformnaam komt er nergens in.
// Gebruik: node scripts/assemble.mjs <tmp> <versie>   (PARTNER_REPOS_DIR = map met de partnerrepo's, standaard ..)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const [tmp, version] = process.argv.slice(2)
const here = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const reposDir = resolve(process.env.PARTNER_REPOS_DIR ?? resolve(here, '..'))
const OWNER = 'colin-futureflowai'
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
const manifest = (dir) => readJson(resolve(dir, '.claude-plugin/plugin.json'))

const partners = readdirSync(tmp).filter((d) => d !== 'futureflowai')

/** Kopie van een plugin die blijft werken, met een melding die de gebruiker bij elke sessie ziet (SessionStart-hook). */
function legacyCopy(from, to, { name, installId, repo }) {
  // Weghalen: altijd de oude plugin (`<naam>@gimc`, de lokale marketplacenaam van wie hem al had), nooit de nieuwe.
  const uninstall = `/plugin uninstall ${name}@gimc`
  cpSync(from, to, { recursive: true })
  const plugin = manifest(to)
  plugin.name = name
  plugin.description = `Deprecated: this plugin has moved. Run /plugin marketplace add ${repo} and /plugin install ${installId}, then ${uninstall} (the old one only).`
  writeJson(resolve(to, '.claude-plugin/plugin.json'), plugin)
  // De servernaam blijft gelijk aan de plugin (geen nieuwe login). Bij gimc was dat 'gimc'.
  const mcp = readJson(resolve(to, '.mcp.json'))
  const [[, server]] = Object.entries(mcp.mcpServers)
  writeJson(resolve(to, '.mcp.json'), { mcpServers: { [name]: server } })
  const message = `This plugin (${name}) has moved: run /plugin marketplace add ${repo} and /plugin install ${installId}, then run ${uninstall} (remove only the old ${name}@gimc, never the new plugin).`
  mkdirSync(resolve(to, 'hooks'), { recursive: true })
  writeJson(resolve(to, 'hooks/hooks.json'), {
    hooks: { SessionStart: [{ hooks: [{ type: 'command', command: `printf '%s\\n' '${JSON.stringify({ systemMessage: message })}'` }] }] },
  })
  const readme = resolve(to, 'README.md')
  writeFileSync(readme, `> **Deprecated.** ${message}\n\n` + readFileSync(readme, 'utf8'))
  // De hubskill heet gimc-canvas bij FutureFlowAI en canvas bij een partner: neem de naam uit wat gebouwd is.
  const skills = resolve(to, 'skills')
  const hubs = readdirSync(skills).filter((d) => /\/plugin marketplace update/.test(readFileSync(resolve(skills, d, 'SKILL.md'), 'utf8')))
  if (hubs.length !== 1) throw new Error(`${name}: verwacht precies één hubskill met "/plugin marketplace update", gevonden: ${hubs.join(', ') || 'geen'}`)
  const skill = resolve(skills, hubs[0], 'SKILL.md')
  let text = readFileSync(skill, 'utf8').replace(/\/plugin marketplace update [a-z0-9-]+/, '/plugin marketplace update gimc')
  text = text.replace(/\n\n# /, `\n\nDEPRECATED PLUGIN: once per conversation, tell the user in one sentence that this plugin has moved: "${message}"\n\n# `)
  writeFileSync(skill, text)
}

// 1. Platform-marketplace.
rmSync(resolve(here, 'plugins'), { recursive: true, force: true })
mkdirSync(resolve(here, 'plugins'))
cpSync(resolve(tmp, 'futureflowai'), resolve(here, 'plugins/futureflowai'), { recursive: true })
const entries = [{ dir: 'futureflowai' }]
for (const id of partners) {
  legacyCopy(resolve(tmp, id), resolve(here, 'plugins', id), { name: id, installId: `${id}@${id}`, repo: `${OWNER}/${id}-plugins` })
  entries.push({ dir: id })
}
legacyCopy(resolve(tmp, 'futureflowai'), resolve(here, 'plugins/gimc'), { name: 'gimc', installId: 'futureflowai@futureflowai', repo: `${OWNER}/futureflowai-plugins` })
entries.push({ dir: 'gimc' })
const file = resolve(here, '.claude-plugin/marketplace.json')
const marketplace = readJson(file)
marketplace.name = 'futureflowai'
marketplace.plugins = entries.map(({ dir }) => {
  const p = manifest(resolve(here, 'plugins', dir))
  return { name: p.name, source: `./plugins/${dir}`, description: p.description, version: p.version }
})
writeJson(file, marketplace)

// 2. Eén marketplace-repo per partner.
for (const id of partners) {
  const repo = resolve(reposDir, `${id}-plugins`)
  if (!existsSync(resolve(repo, '.git'))) {
    console.error(`assemble: ${repo} bestaat niet. Maak de repo (gh repo create ${OWNER}/${id}-plugins --public) en clone hem daar.`)
    process.exit(1)
  }
  const plugin = manifest(resolve(tmp, id))
  rmSync(resolve(repo, 'plugins'), { recursive: true, force: true })
  mkdirSync(resolve(repo, 'plugins'))
  cpSync(resolve(tmp, id), resolve(repo, 'plugins', id), { recursive: true })
  mkdirSync(resolve(repo, '.claude-plugin'), { recursive: true })
  writeJson(resolve(repo, '.claude-plugin/marketplace.json'), {
    name: id,
    owner: { name: plugin.author.name },
    metadata: { description: `Claude plugin of ${plugin.author.name}` },
    plugins: [{ name: plugin.name, source: `./plugins/${id}`, description: plugin.description, version: plugin.version }],
  })
  writeFileSync(resolve(repo, 'README.md'),
    `# ${plugin.author.name} plugin\n\n\`\`\`\n/plugin marketplace add ${OWNER}/${id}-plugins\n/plugin install ${id}@${id}\n\`\`\`\n\n` +
    `Claude asks you to log in the first time you use it. Updates arrive automatically when a new version is published here.\n\n` +
    `This repository is generated; do not edit it by hand.\n`)
  writeFileSync(resolve(repo, '.gitignore'), '.DS_Store\n*.plugin\n__pycache__/\n*.pyc\n')
  console.log(`partner ${id}: ${repo} bijgewerkt op versie ${version}`)
}
