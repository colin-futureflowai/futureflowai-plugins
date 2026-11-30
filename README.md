# Claude-plugins van FutureFlowAI en haar partners

Marketplace met de officiële FutureFlowAI-plugin (`futureflowai`) en de plugin van elke partner: content-skills die hun
resultaat op het canvas van de app zetten, plus de connector (MCP) naar het eigen domein van dat merk.

Welke plugins er zijn staat in `.claude-plugin/marketplace.json` (afgeleid) en `partners.json` (de partners).

## Installeren

In Claude Code:

```
/plugin marketplace add colin-futureflowai/futureflowai-plugins
/plugin install futureflowai@futureflowai            # FutureFlowAI
/plugin install <plugin-id>@futureflowai             # een partner, bijvoorbeeld salesfirstsystem@futureflowai
```

**Had je `gimc@gimc`?** Die plugin heet nu `futureflowai`. De oude `gimc` blijft als uitgefaseerde kopie in de
marketplace staan en werkt door; installeer `futureflowai@futureflowai` en verwijder `gimc` bij gelegenheid.

Daarna vraagt Claude bij het eerste gebruik om in te loggen. Updates komen automatisch binnen zodra er een nieuwe
versie in deze repo staat.

## Nieuwe versie uitbrengen (beheer): één update voor alle merken

Eén run van `./update.sh` bouwt **alle** plugins met **dezelfde versie**: eerst `futureflowai`, daarna de plugin van elke
partner in `partners.json`.

1. Kies een nieuwe versie, hoger dan de huidige in `.claude-plugin/marketplace.json`.
2. Draai `./update.sh 1.24.0` in deze map (zonder argument gebruikt het script `version` uit
   `gimc-app/plugin/brand.json` en weigert het een versie die niet hoger is). Het script bouwt uit `../gimc-app`
   (of `GIMC_APP_DIR=<pad>`), op `main` van gimc-app.
3. Controleer het verschil, commit en push. Voor alle plugins is de versie gelijk verhoogd, dus alle clients updaten.

Hoe het werkt:

- **Partnerlijst op één plek**: `partners.json` (`"partners": ["app.salesfirstsystem.com", …]`). De app heeft geen
  endpoint dat alle partners opsomt, dus de lijst is deze config. Naam en plugin-id van een partner komen per run uit
  de app zelf (`GET https://<host>/api/brand/current`, `partners.plugin_id`); de MCP-URL is `https://<host>/api/mcp`.
- **`marketplace.json` wordt afgeleid** uit de gebouwde plugins (naam, beschrijving, versie): niets handmatig bijhouden.
- **Alles of niets**: het script bouwt eerst in een tijdelijke map en controleert dat elke plugin de gevraagde versie
  heeft; pas daarna vervangt het `plugins/`. Een mislukte bouw laat de repo ongemoeid.
- **Nieuwe partner**: eerst het partnerdomein en de partner in de app aanmaken (runbook `docs/runbooks/domein-cutover.md`
  in gimc-app), dan de host in `partners.json` zetten en `./update.sh <versie>` draaien.

Deze repo bevat alleen de gebouwde plugins; de bron staat in `gimc-app/plugin/` en de bouwlogica in
`gimc-app/scripts/build-plugin.mjs` en `gimc-app/lib/plugin/`.
