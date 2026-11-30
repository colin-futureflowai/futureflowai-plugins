#!/bin/sh
# Eén run bouwt ALLE plugins uit ../gimc-app (main) met dezelfde versie en zet de marketplace gelijk:
# eerst 'futureflowai' (FutureFlowAI), dan de plugin van elke partner uit partners.json, en de uitgefaseerde
# plugin 'gimc' (een kopie van futureflowai met een verhuismelding, voor wie nog gimc@gimc heeft).
# De partnerlijst staat alleen in partners.json; naam en plugin-id komen per partner uit de app zelf
# (https://<host>/api/brand/current, alleen GET). marketplace.json wordt uit de gebouwde plugins afgeleid.
# Gebruik: ./update.sh [x.y.z]   (zonder versie: de versie in gimc-app/plugin/brand.json; die moet dan hoger zijn)
# Er wordt eerst alles in een tijdelijke map gebouwd; bij een fout blijft plugins/ ongewijzigd.
set -e
here=$(cd "$(dirname "$0")" && pwd)
app=${GIMC_APP_DIR:-"$here/../gimc-app"}
build="$app/scripts/build-plugin.mjs"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

current=$(node -p "require('$here/.claude-plugin/marketplace.json').plugins.find(p => p.name === 'futureflowai' || p.name === 'gimc').version")
version=${1:-$(node -p "require('$app/plugin/brand.json').version")}
node -e "
const n = (v) => v.split('.').map(Number)
const [a, b] = [n('$version'), n('$current')]
const higher = /^\\d+\\.\\d+\\.\\d+\$/.test('$version') && (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0
if (!higher) { console.error('update.sh: versie $version moet hoger zijn dan de huidige $current (geef een nieuwe mee: ./update.sh x.y.z)'); process.exit(1) }"

mcp_url=$(node -p "require('$here/partners.json').futureflowai.mcpUrl")
node "$build" --mcp-url "$mcp_url" --production --brand-text --version "$version" --out "$tmp"
for host in $(node -p "require('$here/partners.json').partners.join(' ')"); do
  node "$build" --partner "$host" --production --version "$version" --out "$tmp"
done
rm -f "$tmp"/*.plugin
# Geen Python-bytecode meenemen (stond eerder per ongeluk in de repo).
find "$tmp" -name __pycache__ -prune -exec rm -rf {} +
find "$tmp" -name '*.pyc' -delete

# Uitgefaseerde plugin 'gimc': dezelfde inhoud als futureflowai (blijft dus werken), met de melding om te verhuizen.
# De MCP-servernaam blijft 'gimc', zodat een bestaande koppeling niet opnieuw hoeft in te loggen.
cp -R "$tmp/futureflowai" "$tmp/gimc"
node -e "
const fs = require('fs'), d = '$tmp/gimc'
const pj = d + '/.claude-plugin/plugin.json', p = JSON.parse(fs.readFileSync(pj))
p.name = 'gimc'
p.description = 'Verouderd: installeer futureflowai@futureflowai (/plugin install futureflowai@futureflowai). Deze plugin werkt nog, maar krijgt geen nieuwe naam meer.'
fs.writeFileSync(pj, JSON.stringify(p, null, 2) + '\\n')
const mj = d + '/.mcp.json', m = JSON.parse(fs.readFileSync(mj))
m.mcpServers = { gimc: m.mcpServers.futureflowai }
fs.writeFileSync(mj, JSON.stringify(m, null, 2) + '\\n')
const rj = d + '/README.md'
fs.writeFileSync(rj, '> **Verouderd.** Installeer \`/plugin install futureflowai@futureflowai\` en verwijder deze plugin (\`gimc\`).\\n\\n' + fs.readFileSync(rj, 'utf8'))"

# Alle plugins moeten dezelfde versie hebben, anders is er iets mis met de bouw.
node -e "
const fs = require('fs'), dir = '$tmp'
const versions = fs.readdirSync(dir).map((d) => JSON.parse(fs.readFileSync(dir + '/' + d + '/.claude-plugin/plugin.json')).version)
if (new Set(versions).size !== 1 || versions[0] !== '$version') { console.error('update.sh: versies verschillen: ' + versions); process.exit(1) }"

rm -rf "$here/plugins"
mkdir "$here/plugins"
mv "$tmp"/* "$here/plugins/"
node -e "
const fs = require('fs')
const f = '$here/.claude-plugin/marketplace.json', m = require(f)
const dir = '$here/plugins'
const plugin = (d) => JSON.parse(fs.readFileSync(dir + '/' + d + '/.claude-plugin/plugin.json'))
const names = fs.readdirSync(dir).sort((a, b) => (a === 'futureflowai' ? -1 : b === 'futureflowai' ? 1 : a === 'gimc' ? 1 : b === 'gimc' ? -1 : a.localeCompare(b)))
m.plugins = names.map((d) => ({ name: plugin(d).name, source: './plugins/' + d, description: plugin(d).description, version: plugin(d).version }))
fs.writeFileSync(f, JSON.stringify(m, null, 2) + '\n')"
claude plugin validate "$here" >/dev/null && echo "Klaar: $(ls "$here/plugins" | tr '\n' ' ')op versie $version. Nu: git add .claude-plugin/marketplace.json plugins && git commit -m \"plugins $version\" && git push"
