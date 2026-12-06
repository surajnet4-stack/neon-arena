# NEON ARENA

Mobile-first 3D WebGL fighting game. No build step, no libraries — open `index.html`
or run `python -m http.server` in this folder.

## Play

- **Story**: 10 chapters × 12 courts, normal / hard / nightmare.
- **Combat**: jab, heavy, kick, riser (crouch + punch), sweep (crouch + kick),
  air attacks, special (35 meter), super (100 meter).
  **Chains**: jab → jab / heavy / kick / riser / sweep, kick or sweep → heavy / riser,
  heavy → riser, air punch → air kick. A full meter cancels any hit into super.
- **Charms**: one accessory slot, bought in the armory — health, damage, speed,
  meter gain, lifesteal, damage reduction, ability cooldown, coin find.
- **Endgame**: random daily / weekly challenges, champion relic drops with pity,
  and the SEALBREAKER trial with limited cosmetics.

Progress saves to `localStorage` with an automatic backup and schema migration, so
updates keep your save. Options → Restore backup rolls back a bad write.

## Publish (GitHub Pages)

The repo root is this folder, and `.github/workflows/pages.yml` deploys it.

```bash
# one time, from this folder
git init -b main
git add .
git commit -m "NEON ARENA"
gh auth login                       # or: git remote add origin <url>
gh repo create neon-arena --public --source=. --push
```

Then in the repo: **Settings → Pages → Source: GitHub Actions**. The game is live at
`https://<user>.github.io/neon-arena/` after the first workflow run.

`version.json` drives the in-game updater (Options → Check for updates). Bump its
`version` with every release; the APK in the repo root is offered as the download.
