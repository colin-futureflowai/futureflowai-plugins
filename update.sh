#!/bin/sh
# Eén run bouwt ALLE plugins uit ../gimc-app (main) met dezelfde versie:
# - 'futureflowai' (FutureFlowAI) in deze repo;
# - de plugin van elke partner uit partners.json in zijn eigen marketplace-repo (colin-futureflowai/<pluginId>-plugins,
#   een map naast deze, of PARTNER_REPOS_DIR);
# - in deze repo de uitgefaseerde kopieën (gimc en de partnerplugins van vóór 1.23) met een verhuismelding.
# De partnerlijst staat alleen in partners.json; naam en plugin-id komen per partner uit de app zelf
# (https://<host>/api/brand/current, alleen GET). De indeling staat in scripts/assemble.mjs.
# Gebruik: ./update.sh [x.y.z]   (zonder versie: de versie in gimc-app/plugin/brand.json; die moet dan hoger zijn;
# UPDATE_ALLOW_SAME=1 bouwt een nog niet vrijgegeven versie opnieuw)
# Er wordt eerst alles in een tijdelijke map gebouwd; bij een fout blijft alles ongewijzigd.
set -e
here=$(cd "$(dirname "$0")" && pwd)
app=${GIMC_APP_DIR:-"$here/../gimc-app"}
build="$app/scripts/build-plugin.mjs"
export PARTNER_REPOS_DIR=${PARTNER_REPOS_DIR:-"$here/.."}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

current=$(node -p "require('$here/.claude-plugin/marketplace.json').plugins.find(p => p.name === 'futureflowai' || p.name === 'gimc').version")
version=${1:-$(node -p "require('$app/plugin/brand.json').version")}
node -e "
const n = (v) => v.split('.').map(Number)
const [a, b] = [n('$version'), n('$current')]
const higher = /^\\d+\\.\\d+\\.\\d+\$/.test('$version') && (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0
if (!higher && !process.env.UPDATE_ALLOW_SAME) { console.error('update.sh: versie $version moet hoger zijn dan de huidige $current (geef een nieuwe mee: ./update.sh x.y.z)'); process.exit(1) }"

mcp_url=$(node -p "require('$here/partners.json').futureflowai.mcpUrl")
node "$build" --mcp-url "$mcp_url" --production --brand-text --version "$version" --out "$tmp"
for host in $(node -p "require('$here/partners.json').partners.join(' ')"); do
  node "$build" --partner "$host" --production --version "$version" --out "$tmp"
done
rm -f "$tmp"/*.plugin
# Geen Python-bytecode meenemen (stond eerder per ongeluk in de repo).
find "$tmp" -name __pycache__ -prune -exec rm -rf {} +
find "$tmp" -name '*.pyc' -delete

# Alle plugins moeten dezelfde versie hebben, anders is er iets mis met de bouw.
node -e "
const fs = require('fs'), dir = '$tmp'
const versions = fs.readdirSync(dir).map((d) => JSON.parse(fs.readFileSync(dir + '/' + d + '/.claude-plugin/plugin.json')).version)
if (new Set(versions).size !== 1 || versions[0] !== '$version') { console.error('update.sh: versies verschillen: ' + versions); process.exit(1) }"

# Een partner komt pas in de app (plugin-stap op /mcp) als zijn plugin-id in partnerMarketplaces staat.
for id in $(ls "$tmp" | grep -v '^futureflowai$'); do
  node -e "if (!require('$app/plugin/brand.json').partnerMarketplaces.includes('$id')) { console.error('update.sh: zet \"$id\" in partnerMarketplaces in gimc-app/plugin/brand.json (eerst de repo $id-plugins aanmaken en vullen)'); process.exit(1) }"
done
node "$here/scripts/assemble.mjs" "$tmp" "$version"
claude plugin validate "$here" >/dev/null
for id in $(ls "$tmp" | grep -v '^futureflowai$'); do claude plugin validate "$PARTNER_REPOS_DIR/$id-plugins" >/dev/null; done
echo "Klaar: versie $version. Commit en push elke repo met expliciete paden:"
echo "  hier:    git add .claude-plugin/marketplace.json plugins && git commit -m \"plugins $version\" && git push"
echo "  partner: in <pluginId>-plugins: git add .claude-plugin/marketplace.json plugins README.md .gitignore && git commit && git push"
