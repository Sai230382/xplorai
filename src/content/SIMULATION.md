# Play with today’s story

The interactive block at the top of The Brief reads `src/content/simulation.json`. It is separate from `edition.json` so a daily briefing PR and a simulation edit do not have to land in the same diff.

If this file is missing, `enabled` is not `true`, or `storyId` is not the `id` of a story in the current edition, the page renders nothing. An invalid widget also hides the block. Check the dev-server console for a `[simulation]` warning.

## Morning routine

1. Open today’s `edition.json` and pick one story whose own text or `source.quote` contains real numbers.
2. Copy only those numbers. Do not invent a figure, and do not turn “under 7” or “more than 30%” into a precise value.
3. Set `storyId` to that story’s `id`. If no story has a number you can show honestly, set `"enabled": false`.
4. Write the `title`, `intro`, and `note` in plain words. The `note` is the caveat: what was counted, and what was left out.
5. Add at least one `sources` entry. `url` must start with `http://` or `https://`.
6. Set `widget.type` to the kit format that matches the story: `bars`, `flow`, `spotlight`, or `dial` (see "Story-matched visual kit" below). The older `stepper`, `calculator`, and `compare` types still work.

Extra keys (such as `_readme`) are ignored. The page does not run code from this file.

## Fields on every block

| Field | Required | Notes |
| --- | --- | --- |
| `enabled` | yes | `true` shows the block. Anything else hides it. |
| `storyId` | yes | Must match `stories[].id` in the current `edition.json`. The block links through to that story. |
| `kicker` | yes | Short label above the title. The live block uses “Play with today’s story”. |
| `title` | yes | One sentence, Newsreader on the page. |
| `intro` | yes | What the reader is looking at, and what to do with the control. |
| `note` | yes for older types, optional for kit formats | Assumption or caveat. Shown under the widget. For kit formats it is an optional short caveat in the footer. |
| `sources` | yes | 1–6 items of `{ "label", "url" }`. |
| `widget` | yes | One of the kit formats (`bars`, `flow`, `spotlight`, `dial`) or the older `stepper`, `calculator`, `compare`. |

## `stepper`

A slider across 2–6 items. Each item shows a name, an optional caption, and 1–6 labeled stats. Stats are text. The page does not calculate them.

```json
{
  "type": "stepper",
  "label": "Name of the slider, read by screen readers",
  "items": [
    {
      "label": "Short mark under the slider",
      "name": "Name shown beside the stats",
      "caption": "Optional",
      "stats": [{ "label": "Stat label", "value": "Figure copied from the story" }]
    }
  ]
}
```

`label` on an item is the short mark (a date, a model, a place). `name` is the longer heading. Include 2–6 items.

## `calculator`

1–3 numeric inputs and a formula from a fixed list. The result is `formula × selected multiplier`. The first toggle option is selected on load. Put a multiplier of `1` first if the opening number should be the unscaled formula.

`control` is `slider` (the default) or `number`. `min` must be less than `max`, `step` must be greater than 0, and `value` must sit inside the range. Input `id`s are short names you make up (`price`, `seats`). They are not shown.

| `formula.op` | Fields | Result |
| --- | --- | --- |
| `multiply` | `factors`: 1–3 input ids | Product of those inputs |
| `percentChange` | `from`, `to`: input ids | `(to − from) / from × 100`. If `from` is 0, the result shows a dash. |
| `unitCost` | `unit`, `quantity`: input ids | `unit × quantity` |

`result.unit` is a suffix, except `%`, which sits against the number. `result.decimals` is optional, 0–4, and defaults to 0. `result.label` must say what the number means. The page does not explain the arithmetic beyond that label, the unit, and the note.

`toggle` is optional. When present it needs a `label` and 2–4 options of `{ "id", "label", "multiplier" }`. The multiplier is a plain number (`1`, `0.5`, `2`), not an expression.

```json
{
  "type": "calculator",
  "inputs": [
    {
      "id": "price",
      "label": "Price per user",
      "min": 0,
      "max": 1,
      "step": 1,
      "value": 0,
      "unit": "USD",
      "control": "slider"
    }
  ],
  "formula": { "op": "multiply", "factors": ["price"] },
  "result": { "label": "What this number is", "unit": "USD", "decimals": 0 },
  "toggle": {
    "label": "Scale",
    "options": [
      { "id": "once", "label": "As entered", "multiplier": 1 },
      { "id": "half", "label": "Half", "multiplier": 0.5 }
    ]
  }
}
```

Replace the placeholder range with numbers that appear in the story. A slider whose ends are not in the story is an invented figure.

## `compare`

Exactly two options. A before/after or A-versus-B toggle. Each option has 1–6 labeled stats, written as text.

```json
{
  "type": "compare",
  "label": "Name of the toggle",
  "options": [
    {
      "id": "a",
      "label": "First side",
      "caption": "Optional",
      "stats": [{ "label": "Stat label", "value": "Figure copied from the story" }]
    },
    {
      "id": "b",
      "label": "Second side",
      "stats": [{ "label": "Stat label", "value": "Figure copied from the story" }]
    }
  ]
}
```

The live edition uses this type for Anthropic’s S-1: first-half revenue of $16.28 billion (about $13.1 billion, roughly 80%, from usage) set against compute commitments of at least $475 billion.

### Side-by-side compare (split layout)

A `compare` widget now shows both options next to each other on every row (stats are paired by matching `label`, falling back to position) and the toggle is gone. Set `"display": "toggle"` on the widget to keep the old one-option-at-a-time switch.

**Compare widgets should use the split layout** (the default): title, description, highlights and key findings on the left; the six side-by-side comparisons on the right, with the note and the "Full story and action steps" link under them. Fill in `highlights`, `findings` and a `qualifier` on each stat. `"layout": "stacked"` is the alternative full-width version kept from the mockup.

| Field | Where | Notes |
| --- | --- | --- |
| `widget.display` | widget | `"sideBySide"` (default) or `"toggle"`. |
| `widget.layout` | widget | `"split"` (default) or `"stacked"`. For local previews, `?simLayout=stacked` or `?simLayout=split` in the URL overrides it. |
| `qualifier` | each stat | Small muted line under the value, e.g. a date such as `"week of 9 November 2026"`. Compare widgets should use it instead of putting the date in brackets inside `value`. |
| `highlights` | top level | 1–4 items of `{ "value", "label" }`, e.g. `{ "value": "about 4×", "label": "share of tokens sent by agents" }`. Worked out only from figures in the source; say so in the `note` and show the arithmetic. Shown only for side-by-side compare widgets. |
| `findings` | top level | 1–6 short strings quoted or closely paraphrased from the source. Shown with the `sources` links under a "Key findings from the report" heading; the bottom source list is then omitted to avoid repeating it. |

Invalid `highlights` or `findings` are ignored; they never hide the block.

## Story-matched visual kit (preferred from Briefing 93)

Sai asked for a section that is easy to grasp in five seconds and fits the news, instead of forcing every story into one dense layout. Prefer one of the four kit formats below. Pick the one that matches the day's lead story:

| Format | `widget.type` | Pick it when the lead story… | Example |
| --- | --- | --- | --- |
| Visual comparison | `bars` | compares two models, versions or groups on 1–5 paired numbers (benchmarks, success rates, scores). | Briefing 93: ETA-RL-27B vs Qwen3.8-27B base |
| How it works | `flow` | explains a mechanism, method or sequence in 2–4 steps. | Briefing 93: Goodfire probes on Kimi K3 |
| Policy spotlight | `spotlight` | is a policy, business or trend story with a strong quote or anchor fact and no benchmark grid. | Briefing 93: House Legislative Counsel and AI-drafted bills |
| Interactive slider | `dial` | has one headline figure plus a set of 2–8 verified items a reader can step through (benchmarks, scenarios, sizes). | Briefing 92: Loyal Puli 1.5 ternary compression |

The older `compare`, `stepper` and `calculator` types still work unchanged.

### Kit layout rules

Every kit format renders the same minimal section:

1. Kicker ("Play with today's story") plus a small format label, a short clear headline, and a one-sentence plain-English takeaway (`intro`).
2. One visual centerpiece.
3. Up to 2 small pills (`widget.pills`), only if genuinely useful.
4. A compact footer: `Source:` + the `sources` links + the optional short `note` caveat + "Full story and action steps →".

For kit formats, `highlights` and `findings` are ignored, and `note` is optional. If you include `note`, keep it to a few words, e.g. "Self-reported by OpenMOSS". Keep `sources[].label` short, e.g. "OpenMOSS model card". Do not repeat the same numbers in several places.

Common optional widget fields: `pills` (0–2 short strings) and `kindLabel` (overrides the format label beside the kicker).

### `bars`

| Field | Required | Notes |
| --- | --- | --- |
| `baseName`, `newName` | yes | Legend names for the baseline and the new bars. |
| `toggle` | no | `true` (default) shows the Percent / Multiplier switch. `false` hides it. |
| `gainCaption`, `multiplierCaption` | no | Small captions under the right-hand figure. Defaults: "gain over baseline", "<newName> vs baseline". |
| `scaleMax` | no | Value at which a bar is full. Default: the larger of 100 and the largest value. |
| `rows` | yes | 1–5 rows. |

Each row: `label`, optional `sublabel`, `baseValue` and `newValue` (numbers ≥ 0, used for bar length), `baseLabel` and `newLabel` (displayed text, e.g. "23.89%"), optional `gainLabel` (right-hand text in Percent mode, default signed difference in "pts") and optional `multiplierLabel` (right-hand text in Multiplier mode, default newValue ÷ baseValue to 1 decimal + "×").

```json
{
  "enabled": true,
  "storyId": "openmoss-eta-rl-27b",
  "kicker": "Play with today’s story",
  "title": "ETA-RL-27B lifts robot-task success far above its Qwen base",
  "intro": "OpenMOSS trained this 27B robot agent only in simulation, with no human demonstrations, and reports much higher success than the Qwen3.8-27B it started from.",
  "note": "Self-reported by OpenMOSS",
  "sources": [
    { "label": "OpenMOSS model card", "url": "https://huggingface.co/OpenMOSS-Team/ETA-RL-27B" },
    { "label": "η₀-RL project page", "url": "https://openmoss.ai/OpenETA-RL/" }
  ],
  "widget": {
    "type": "bars",
    "baseName": "Qwen3.8-27B base",
    "newName": "ETA-RL-27B",
    "toggle": true,
    "gainCaption": "gain over base",
    "multiplierCaption": "ETA-RL-27B vs base",
    "pills": ["0 human demos", "Apache 2.0"],
    "rows": [
      { "label": "438 simulated tasks", "sublabel": "Success rate, project page", "baseValue": 11.2, "newValue": 79.3, "baseLabel": "11.2%", "newLabel": "79.3%", "gainLabel": "+68.1 pts", "multiplierLabel": "7.1×" },
      { "label": "Unseen VLABench tracks", "sublabel": "59 of 247 vs 190 of 250, model card", "baseValue": 23.89, "newValue": 76, "baseLabel": "23.89%", "newLabel": "76.00%", "gainLabel": "+52.1 pts", "multiplierLabel": "3.2×" }
    ]
  }
}
```

### `flow`

`steps`: 2–4 items of `tag` (short uppercase word), `title`, `body` (one plain sentence), and optional `stat`: `{ "value", "caption" }` for a big figure. Steps advance gently on their own until the reader clicks one.

```json
{
  "type": "flow",
  "pills": ["Latent Space interview"],
  "steps": [
    { "tag": "Flag", "title": "A probe flags a moment", "body": "The probe marked Kimi K3’s activations, though the run ended without a hack and a judge saw no cheating." },
    { "tag": "Replay", "title": "Researchers replay from there", "body": "They kept the history up to that point and sampled new continuations, plus matched moments where the probe stayed quiet." },
    { "tag": "Compare", "title": "Flagged replays tried a hack more often", "body": "Replays from flagged moments versus matched controls.", "stat": { "value": "28.6%", "caption": "of flagged-moment replays, vs 1.1% of matched controls" } }
  ]
}
```

### `spotlight`

`quote`: `{ "text", "attribution"? }`, a pull quote or anchor phrase. `points`: 2–3 items of `label` (a big word or figure), `body` (one short line), optional `note` (small muted line).

```json
{
  "type": "spotlight",
  "quote": {
    "text": "“They literally can't keep up with the explosion of ideas.”",
    "attribution": "Rep. Joe Morelle, incoming House Administration Committee chair, via Axios"
  },
  "points": [
    { "label": "More lawyers", "body": "Morelle plans to “dramatically increase” Legislative Counsel staff.", "note": "Axios gives no number of new jobs and no date." },
    { "label": "<9,000 → 13,500+", "body": "Bills introduced in Congress, 2017–2018 to 2025–2026.", "note": "Library of Congress figures via Axios." },
    { "label": "More errors", "body": "AI drafts are more likely to miss references to sections of law or mis-number statutes." }
  ]
}
```

### `dial`

| Field | Required | Notes |
| --- | --- | --- |
| `anchor` | yes | `headlineValue` (big figure, e.g. "8.0×"), `headlineLabel`, and `bars`: exactly two of `{ "label", "value", "display" }`, baseline first. |
| `baseName`, `newName` | yes | Names beside the paired bars for the selected item. |
| `readoutPrefix`, `readoutSuffix` | no | Words around the readout figure. Defaults: "Keeps" … "of the baseline". |
| `items` | yes | 2–8 slider stops. |

Each item: `label`, optional `shortLabel` (tick under the slider), `baseValue`, `newValue` (numbers for bar length), `baseLabel`, `newLabel` (displayed text), optional `readoutValue` (default rounded newValue ÷ baseValue as a percentage).

```json
{
  "type": "dial",
  "pills": ["Ternary weights", "131K context"],
  "anchor": {
    "headlineValue": "8.0×",
    "headlineLabel": "smaller than the 16-bit model",
    "bars": [
      { "label": "Muse Glimmer 1.5, 16-bit", "value": 55.71, "display": "55.71 GB" },
      { "label": "Loyal Puli 1.5, ternary", "value": 6.9, "display": "6.9 GB" }
    ]
  },
  "baseName": "16-bit Glimmer 1.5",
  "newName": "Loyal Puli 1.5",
  "readoutPrefix": "Puli keeps",
  "readoutSuffix": "of the 16-bit score",
  "items": [
    { "label": "tau2-bench", "shortLabel": "tau2", "baseValue": 91.0, "newValue": 82.4, "baseLabel": "91.0", "newLabel": "82.4" },
    { "label": "IFEval", "baseValue": 93.7, "newValue": 88.2, "baseLabel": "93.7", "newLabel": "88.2" }
  ]
}
```

An invalid kit widget hides the block, like the older types.
