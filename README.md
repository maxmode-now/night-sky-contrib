# night-sky-contrib

> Your last 30 days on GitHub, drawn as a living night sky.

![Night sky demo](demo/night-sky-demo.svg)

Every element in this picture is your real data — nothing is decoration:

| In the sky | In your data |
|---|---|
| ⭐ Each star | One day. More commits → bigger, brighter, twinkling |
| ✨ The constellation | Your longest commit streak of the month |
| ☄️ The meteor | Falls on your busiest day |
| 🌙 The moon | Shows its **actual astronomical phase** tonight |
| 🌌 The aurora | Glows while your current streak is alive — longer streak, brighter glow |
| ⛰️ The mountains | Your top languages — each peak's height is that language's share |
| 🪰 The fireflies | Light up when you committed in the last 24 hours |

The SVG animates natively in your GitHub profile README — no JavaScript, no external services, no personal access token.

## Install (3 minutes)

1. In your profile repository (`<username>/<username>`), create `.github/workflows/night-sky.yml`:

```yaml
name: Night sky

on:
  schedule:
    - cron: "0 */6 * * *"
  workflow_dispatch:

permissions:
  contents: write

jobs:
  draw:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: maxmode-now/night-sky-contrib@main
        with:
          theme: night
          output: night-sky.svg
      - name: Commit the sky
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add night-sky.svg
          git diff --cached --quiet || git commit -m "🌙 redraw the night sky"
          git push
```

2. Add the image to your `README.md`:

```markdown
![My night sky](night-sky.svg)
```

3. Run the workflow once from the Actions tab (or wait for the next 6-hour tick). Done.

> The default `GITHUB_TOKEN` is enough — no PAT needed.

### Dark / light mode

Generate both themes and let GitHub pick:

```yaml
      - uses: maxmode-now/night-sky-contrib@main
        with:
          theme: night
          output: night-sky.svg
      - uses: maxmode-now/night-sky-contrib@main
        with:
          theme: dawn
          output: night-sky-dawn.svg
```

```html
<picture>
  <source media="(prefers-color-scheme: light)" srcset="night-sky-dawn.svg">
  <img alt="My night sky" src="night-sky.svg">
</picture>
```

## Options

| Input | Default | Description |
|---|---|---|
| `github_token` | workflow token | Token used to read contribution data |
| `username` | repository owner | Whose sky to draw |
| `theme` | `night` | `night`, `dawn`, or `city` |
| `output` | `night-sky.svg` | Where to write the SVG |

### Themes

**`night`** (default) — mountains under the stars, fireflies when you committed today.

**`city`** — a city skyline instead of mountains:

![City theme demo](demo/night-sky-demo-city.svg)

- Each main building is one of your top languages — taller building, bigger share.
- Windows light up when you committed in the last 24 hours; a quiet day leaves the city dark.
- The red beacon blinks on your #1 language's rooftop.

**`dawn`** — the night palette repainted for light mode (see the `<picture>` trick above).

## Run locally

```bash
node src/index.js --user <login> --token <token> --out night-sky.svg
node src/index.js --fixture fixtures/sample-data.json   # no token needed
npm test
```

Requires Node 20+. Zero dependencies.

## How the moon works

The moon's phase is computed from the synodic month (29.53 days) against a reference new moon, so the moon in your README matches the moon outside your window. If it's a full moon tonight, it's a full moon in your sky.

## License

MIT
