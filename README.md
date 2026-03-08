# Strength Allocation Performance Reviews — MVP (v5)

This is a single-page static prototype (HTML/CSS/JS) built to run cleanly on GitHub Pages.

## What changed in v5

### Internal mobility scoring
- Rebalanced match logic so strong employees can now reach **Excellent fit / Strong match** more naturally
- Matching now rewards:
  - strong signals in the requested skills
  - overlap across multiple requested skills
  - especially strong alignment on the first 1–2 requested skills

### Org Insights redesign
- Cleaner executive summary layout
- Dynamic chart scaling so differences are visually obvious
- Strength capital portfolio strip + legend
- Better gap / cluster callouts
- Expanded strength capital table showing:
  - points by skill
  - % of total by skill
  - coverage
  - 5-density
- Heatmap remains drillable and is easier to read

### Richer demo population
- 50 demo employees across a real hierarchy
- More varied job families across teams:
  - Strategy
  - Product
  - Sales
  - Engineering
  - Client Services
  - Marketing
  - Finance
  - Operations
  - People
  - Design
  - Data
- More meaningful skill clusters and gaps across teams / job families

## Core strength allocation model
- Max **5 strengths** can receive points
- Max **5 points** per skill
- Rating → budget mapping:
  - Does not meet: **8**
  - Meets some: **10**
  - Meets: **12**
  - Exceeds: **15**
  - Significantly exceeds: **18**
- Meets+ requires **≥1 skill at 4+**
- Exceeds+ requires **≥2 skills at 4+**
- Max **2** skills can be a **5**
- Evidence required for top strengths
- Growth focus required (1–2 items)

## Hosting on GitHub Pages

Upload these files to the root of your repo:
- `index.html`
- `styles.css`
- `app.js`
- `README.md`

Then enable GitHub Pages:
- Settings → Pages → Deploy from branch → `main` → `/(root)`

## Local testing

```bash
python3 -m http.server 8000
```

Open: http://localhost:8000

## Troubleshooting blank pages on GitHub Pages
- Make sure the repo root contains the actual files, not a nested folder
- Make sure `index.html` references:
  - `./styles.css`
  - `./app.js`
- Hard refresh: Cmd/Ctrl + Shift + R
- This build includes startup self-tests and visible boot errors instead of a silent white screen
