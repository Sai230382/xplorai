/**
 * "Play with today's story" — schema and loader.
 *
 * Content lives in src/content/simulation.json, separate from edition.json.
 * The morning content routine can fill it in without colliding with the daily
 * edition PR. Full field notes: src/content/SIMULATION.md.
 *
 * The block renders nothing when the file is missing, `enabled` is not true,
 * `storyId` is not a story in the current edition, or the widget fails
 * validation. JSON never contains executable code. Calculator results come
 * from the whitelist in `evaluateFormula`.
 */
import { currentEdition, type EditionStory } from "./edition"

export type SimStat = {
  label: string
  value: string
  /** Optional small date or period line under the value, e.g. "week of 9 November 2026". */
  qualifier?: string
}

export type SimSource = {
  label: string
  url: string
}

export type StepperItem = {
  label: string
  name: string
  caption?: string
  stats: SimStat[]
}

export type StepperWidget = {
  type: "stepper"
  label: string
  items: StepperItem[]
}

export type CalcControl = "slider" | "number"

export type CalcInput = {
  id: string
  label: string
  min: number
  max: number
  step: number
  value: number
  unit?: string
  control: CalcControl
}

export type CalcFormula =
  | { op: "multiply"; factors: string[] }
  | { op: "percentChange"; from: string; to: string }
  | { op: "unitCost"; unit: string; quantity: string }

export type CalcToggleOption = {
  id: string
  label: string
  multiplier: number
}

export type CalcToggle = {
  label: string
  options: CalcToggleOption[]
}

export type CalculatorWidget = {
  type: "calculator"
  inputs: CalcInput[]
  formula: CalcFormula
  result: {
    label: string
    unit: string
    decimals: number
  }
  toggle?: CalcToggle
}

export type CompareOption = {
  id: string
  label: string
  caption?: string
  stats: SimStat[]
}

/**
 * "sideBySide" (default) shows both options next to each other on every row and
 * drops the toggle. "toggle" keeps the older one-option-at-a-time switch.
 */
export type CompareDisplay = "sideBySide" | "toggle"
export type CompareLayout = "stacked" | "split"

export type CompareWidget = {
  type: "compare"
  label: string
  options: [CompareOption, CompareOption]
  display: CompareDisplay
  layout: CompareLayout
}

/** Big headline callout, e.g. { value: "about 4×", label: "share of tokens sent by agents" }. */
export type SimHighlight = {
  value: string
  label: string
}


/* ------------------------------------------------------------------ */
/* Story-matched visual kit: bars, flow, spotlight, dial.               */
/* Each kit format renders a minimal section: kicker (+ format label),  */
/* headline, one-sentence intro, up to 2 pills, one visual, and a       */
/* compact footer. Highlights, findings and the long note are not shown. */
/* ------------------------------------------------------------------ */

type KitCommon = {
  /** Up to 2 short metadata pills, e.g. ["0 human demos", "Apache 2.0"]. */
  pills?: string[]
  /** Optional override for the small format label beside the kicker, e.g. "Visual comparison". */
  kindLabel?: string
}

/** One paired row of horizontal bars. Values are numbers used for bar length; labels are the displayed text. */
export type BarsRow = {
  label: string
  sublabel?: string
  /** Baseline number (bar length). For percentages use 0–100. */
  baseValue: number
  /** New number (bar length). */
  newValue: number
  /** Displayed baseline figure, e.g. "11.2%". */
  baseLabel: string
  /** Displayed new figure, e.g. "79.3%". */
  newLabel: string
  /** Right-column text in Percent mode, e.g. "+68.1 pts". Defaults to the signed difference. */
  gainLabel?: string
  /** Right-column text in Multiplier mode, e.g. "7.1×". Defaults to newValue ÷ baseValue. */
  multiplierLabel?: string
}

export type BarsWidget = KitCommon & {
  type: "bars"
  /** Legend name for the baseline bars. */
  baseName: string
  /** Legend name for the new bars. */
  newName: string
  /** Show the Percent / Multiplier pill toggle. Default true. */
  toggle?: boolean
  /** Caption under the right-column figure in Percent mode. Default "gain over baseline". */
  gainCaption?: string
  /** Caption under the right-column figure in Multiplier mode. Default "<newName> vs baseline". */
  multiplierCaption?: string
  /** 1–5 rows. */
  rows: BarsRow[]
  /** Optional full-bar value. Defaults to the larger of 100 and the largest value. */
  scaleMax?: number
}

export type FlowStep = {
  /** Short uppercase tag, e.g. "Flag". */
  tag: string
  title: string
  body: string
  /** Optional big figure under the body. */
  stat?: { value: string; caption: string }
}

export type FlowWidget = KitCommon & {
  type: "flow"
  /** 2–4 steps. */
  steps: FlowStep[]
}

export type SpotlightPoint = {
  /** Big anchor word or figure, e.g. "More lawyers" or "<9,000 → 13,500+". */
  label: string
  body: string
  note?: string
}

export type SpotlightWidget = KitCommon & {
  type: "spotlight"
  /** Pull quote or anchor phrase. */
  quote: { text: string; attribution?: string }
  /** 2–3 points. */
  points: SpotlightPoint[]
}

export type DialBar = {
  label: string
  /** Bar length number. */
  value: number
  /** Displayed figure, e.g. "55.71 GB". */
  display: string
}

export type DialItem = {
  /** Full name shown above the paired bars. */
  label: string
  /** Short tick label under the slider. Defaults to label. */
  shortLabel?: string
  baseValue: number
  newValue: number
  baseLabel: string
  newLabel: string
  /** Readout figure, e.g. "91%". Defaults to rounded newValue ÷ baseValue. */
  readoutValue?: string
}

export type DialWidget = KitCommon & {
  type: "dial"
  anchor: {
    headlineValue: string
    headlineLabel: string
    /** Exactly two bars: baseline first, new second. */
    bars: [DialBar, DialBar]
  }
  baseName: string
  newName: string
  /** Text before the readout figure. Default "Keeps". */
  readoutPrefix?: string
  /** Text after the readout figure. Default "of the baseline". */
  readoutSuffix?: string
  /** 2–8 slider items. */
  items: DialItem[]
}

export type KitWidget = BarsWidget | FlowWidget | SpotlightWidget | DialWidget

export function isKitWidget(widget: SimulationWidget): widget is KitWidget {
  return widget.type === "bars" || widget.type === "flow" || widget.type === "spotlight" || widget.type === "dial"
}

export type SimulationWidget = StepperWidget | CalculatorWidget | CompareWidget | KitWidget

export type Simulation = {
  enabled: true
  storyId: string
  kicker: string
  title: string
  intro: string
  /** Required for legacy widgets. Optional short caveat for kit widgets (shown in the footer). */
  note?: string
  sources: SimSource[]
  widget: SimulationWidget
  highlights?: SimHighlight[]
  findings?: string[]
}

export type ActiveSimulation = {
  simulation: Simulation
  story: EditionStory
}

const simulationModules = import.meta.glob("../content/simulation.json", {
  eager: true,
  import: "default",
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function text(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

function optionalCaption(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") return undefined
  return text(value) ?? undefined
}

function stats(value: unknown): SimStat[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 6) return null
  const out: SimStat[] = []
  for (const item of value) {
    if (!isRecord(item)) return null
    const label = text(item.label)
    const statValue = text(item.value)
    if (!label || !statValue) return null
    const qualifier = optionalCaption(item.qualifier)
    out.push(qualifier ? { label, value: statValue, qualifier } : { label, value: statValue })
  }
  return out
}

function highlights(value: unknown): SimHighlight[] | undefined {
  if (value === undefined || value === null) return undefined
  if (!Array.isArray(value) || value.length < 1 || value.length > 4) return undefined
  const out: SimHighlight[] = []
  for (const item of value) {
    if (!isRecord(item)) return undefined
    const highlightValue = text(item.value)
    const label = text(item.label)
    if (!highlightValue || !label) return undefined
    out.push({ value: highlightValue, label })
  }
  return out
}

function findings(value: unknown): string[] | undefined {
  if (value === undefined || value === null) return undefined
  if (!Array.isArray(value) || value.length < 1 || value.length > 6) return undefined
  const out: string[] = []
  for (const item of value) {
    const line = text(item)
    if (!line) return undefined
    out.push(line)
  }
  return out
}

function sources(value: unknown): SimSource[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 6) return null
  const out: SimSource[] = []
  for (const item of value) {
    if (!isRecord(item)) return null
    const label = text(item.label)
    const url = text(item.url)
    if (!label || !url || !/^https?:\/\//i.test(url)) return null
    out.push({ label, url })
  }
  return out
}

function stepper(widget: Record<string, unknown>): StepperWidget | null {
  const label = text(widget.label)
  if (!label || !Array.isArray(widget.items) || widget.items.length < 2 || widget.items.length > 6) return null
  const items: StepperItem[] = []
  for (const item of widget.items) {
    if (!isRecord(item)) return null
    const itemLabel = text(item.label)
    const name = text(item.name)
    const itemStats = stats(item.stats)
    if (!itemLabel || !name || !itemStats) return null
    const caption = optionalCaption(item.caption)
    items.push(caption ? { label: itemLabel, name, caption, stats: itemStats } : { label: itemLabel, name, stats: itemStats })
  }
  return { type: "stepper", label, items }
}

function inputIds(inputs: CalcInput[]): Set<string> {
  return new Set(inputs.map((input) => input.id))
}

function knownId(ids: Set<string>, value: unknown): string | null {
  const id = text(value)
  if (!id || !ids.has(id)) return null
  return id
}

function formula(value: unknown, inputs: CalcInput[]): CalcFormula | null {
  if (!isRecord(value) || !text(value.op)) return null
  const ids = inputIds(inputs)
  if (value.op === "multiply") {
    if (!Array.isArray(value.factors) || value.factors.length < 1 || value.factors.length > 3) return null
    const factors: string[] = []
    for (const factor of value.factors) {
      const id = knownId(ids, factor)
      if (!id || factors.includes(id)) return null
      factors.push(id)
    }
    return { op: "multiply", factors }
  }
  if (value.op === "percentChange") {
    const from = knownId(ids, value.from)
    const to = knownId(ids, value.to)
    if (!from || !to || from === to) return null
    return { op: "percentChange", from, to }
  }
  if (value.op === "unitCost") {
    const unit = knownId(ids, value.unit)
    const quantity = knownId(ids, value.quantity)
    if (!unit || !quantity || unit === quantity) return null
    return { op: "unitCost", unit, quantity }
  }
  return null
}

function toggle(value: unknown): CalcToggle | null {
  if (!isRecord(value)) return null
  const label = text(value.label)
  if (!label || !Array.isArray(value.options) || value.options.length < 2 || value.options.length > 4) return null
  const options: CalcToggleOption[] = []
  for (const option of value.options) {
    if (!isRecord(option)) return null
    const id = text(option.id)
    const optionLabel = text(option.label)
    const multiplier = finite(option.multiplier)
    if (!id || !optionLabel || multiplier === null || options.some((item) => item.id === id)) return null
    options.push({ id, label: optionLabel, multiplier })
  }
  return { label, options }
}

function calculator(widget: Record<string, unknown>): CalculatorWidget | null {
  if (!Array.isArray(widget.inputs) || widget.inputs.length < 1 || widget.inputs.length > 3) return null
  const inputs: CalcInput[] = []
  for (const item of widget.inputs) {
    if (!isRecord(item)) return null
    const id = text(item.id)
    const label = text(item.label)
    const min = finite(item.min)
    const max = finite(item.max)
    const step = finite(item.step)
    const value = finite(item.value)
    if (!id || !label || min === null || max === null || step === null || value === null) return null
    if (inputs.some((input) => input.id === id)) return null
    if (max <= min || step <= 0 || value < min || value > max) return null
    const control = item.control === undefined || item.control === "slider" ? "slider" : item.control === "number" ? "number" : null
    if (!control) return null
    const unit = item.unit === undefined || item.unit === "" ? undefined : text(item.unit) ?? undefined
    if (item.unit !== undefined && item.unit !== "" && !unit) return null
    inputs.push(unit ? { id, label, min, max, step, value, unit, control } : { id, label, min, max, step, value, control })
  }
  const parsedFormula = formula(widget.formula, inputs)
  if (!parsedFormula || !isRecord(widget.result)) return null
  const resultLabel = text(widget.result.label)
  const unit = text(widget.result.unit)
  const decimals = widget.result.decimals === undefined ? 0 : finite(widget.result.decimals)
  if (!resultLabel || !unit || decimals === null || !Number.isInteger(decimals) || decimals < 0 || decimals > 4) return null
  const parsed: CalculatorWidget = {
    type: "calculator",
    inputs,
    formula: parsedFormula,
    result: { label: resultLabel, unit, decimals },
  }
  if (widget.toggle !== undefined) {
    const parsedToggle = toggle(widget.toggle)
    if (!parsedToggle) return null
    parsed.toggle = parsedToggle
  }
  return parsed
}

function compare(widget: Record<string, unknown>): CompareWidget | null {
  const label = text(widget.label)
  if (!label || !Array.isArray(widget.options) || widget.options.length !== 2) return null
  const options: CompareOption[] = []
  for (const item of widget.options) {
    if (!isRecord(item)) return null
    const id = text(item.id)
    const optionLabel = text(item.label)
    const optionStats = stats(item.stats)
    if (!id || !optionLabel || !optionStats || options.some((option) => option.id === id)) return null
    const caption = optionalCaption(item.caption)
    options.push(caption ? { id, label: optionLabel, caption, stats: optionStats } : { id, label: optionLabel, stats: optionStats })
  }
  const display: CompareDisplay = widget.display === "toggle" ? "toggle" : "sideBySide"
  const layout: CompareLayout = widget.layout === "stacked" ? "stacked" : "split"
  return { type: "compare", label, options: [options[0], options[1]], display, layout }
}


function pills(value: unknown): string[] | null | undefined {
  if (value === undefined || value === null) return undefined
  if (!Array.isArray(value) || value.length > 2) return null
  const out: string[] = []
  for (const item of value) {
    const t = text(item)
    if (!t) return null
    out.push(t)
  }
  return out
}

function kitCommon(widget: Record<string, unknown>): KitCommon | null {
  const out: KitCommon = {}
  const p = pills(widget.pills)
  if (p === null) return null
  if (p && p.length > 0) out.pills = p
  if (widget.kindLabel !== undefined) {
    const k = text(widget.kindLabel)
    if (!k) return null
    out.kindLabel = k
  }
  return out
}

/** undefined when absent, null when present but invalid. */
function optionalText(value: unknown): string | undefined | null {
  if (value === undefined || value === null || value === "") return undefined
  return text(value)
}

function nonNegative(value: unknown): number | null {
  const n = finite(value)
  return n !== null && n >= 0 ? n : null
}

function bars(widget: Record<string, unknown>): BarsWidget | null {
  const common = kitCommon(widget)
  const baseName = text(widget.baseName)
  const newName = text(widget.newName)
  if (!common || !baseName || !newName) return null
  if (!Array.isArray(widget.rows) || widget.rows.length < 1 || widget.rows.length > 5) return null
  const rows: BarsRow[] = []
  for (const item of widget.rows) {
    if (!isRecord(item)) return null
    const label = text(item.label)
    const baseValue = nonNegative(item.baseValue)
    const newValue = nonNegative(item.newValue)
    const baseLabel = text(item.baseLabel)
    const newLabel = text(item.newLabel)
    if (!label || baseValue === null || newValue === null || !baseLabel || !newLabel) return null
    const row: BarsRow = { label, baseValue, newValue, baseLabel, newLabel }
    for (const key of ["sublabel", "gainLabel", "multiplierLabel"] as const) {
      const v = optionalText(item[key])
      if (v === null) return null
      if (v !== undefined) row[key] = v
    }
    rows.push(row)
  }
  const out: BarsWidget = { type: "bars", ...common, baseName, newName, rows }
  if (widget.toggle !== undefined) {
    if (typeof widget.toggle !== "boolean") return null
    out.toggle = widget.toggle
  }
  for (const key of ["gainCaption", "multiplierCaption"] as const) {
    const v = optionalText(widget[key])
    if (v === null) return null
    if (v !== undefined) out[key] = v
  }
  if (widget.scaleMax !== undefined) {
    const m = finite(widget.scaleMax)
    if (m === null || m <= 0) return null
    out.scaleMax = m
  }
  return out
}

function flow(widget: Record<string, unknown>): FlowWidget | null {
  const common = kitCommon(widget)
  if (!common) return null
  if (!Array.isArray(widget.steps) || widget.steps.length < 2 || widget.steps.length > 4) return null
  const steps: FlowStep[] = []
  for (const item of widget.steps) {
    if (!isRecord(item)) return null
    const tag = text(item.tag)
    const title = text(item.title)
    const body = text(item.body)
    if (!tag || !title || !body) return null
    const step: FlowStep = { tag, title, body }
    if (item.stat !== undefined && item.stat !== null) {
      if (!isRecord(item.stat)) return null
      const value = text(item.stat.value)
      const caption = text(item.stat.caption)
      if (!value || !caption) return null
      step.stat = { value, caption }
    }
    steps.push(step)
  }
  return { type: "flow", ...common, steps }
}

function spotlight(widget: Record<string, unknown>): SpotlightWidget | null {
  const common = kitCommon(widget)
  if (!common || !isRecord(widget.quote)) return null
  const quoteText = text(widget.quote.text)
  if (!quoteText) return null
  const attribution = optionalText(widget.quote.attribution)
  if (attribution === null) return null
  if (!Array.isArray(widget.points) || widget.points.length < 2 || widget.points.length > 3) return null
  const points: SpotlightPoint[] = []
  for (const item of widget.points) {
    if (!isRecord(item)) return null
    const label = text(item.label)
    const body = text(item.body)
    if (!label || !body) return null
    const note = optionalText(item.note)
    if (note === null) return null
    points.push(note ? { label, body, note } : { label, body })
  }
  return {
    type: "spotlight",
    ...common,
    quote: attribution ? { text: quoteText, attribution } : { text: quoteText },
    points,
  }
}

function dialBar(value: unknown): DialBar | null {
  if (!isRecord(value)) return null
  const label = text(value.label)
  const v = nonNegative(value.value)
  const display = text(value.display)
  if (!label || v === null || !display) return null
  return { label, value: v, display }
}

function dial(widget: Record<string, unknown>): DialWidget | null {
  const common = kitCommon(widget)
  const baseName = text(widget.baseName)
  const newName = text(widget.newName)
  if (!common || !baseName || !newName || !isRecord(widget.anchor)) return null
  const headlineValue = text(widget.anchor.headlineValue)
  const headlineLabel = text(widget.anchor.headlineLabel)
  if (!headlineValue || !headlineLabel || !Array.isArray(widget.anchor.bars) || widget.anchor.bars.length !== 2) return null
  const b0 = dialBar(widget.anchor.bars[0])
  const b1 = dialBar(widget.anchor.bars[1])
  if (!b0 || !b1) return null
  if (!Array.isArray(widget.items) || widget.items.length < 2 || widget.items.length > 8) return null
  const items: DialItem[] = []
  for (const item of widget.items) {
    if (!isRecord(item)) return null
    const label = text(item.label)
    const baseValue = nonNegative(item.baseValue)
    const newValue = nonNegative(item.newValue)
    const baseLabel = text(item.baseLabel)
    const newLabel = text(item.newLabel)
    if (!label || baseValue === null || newValue === null || !baseLabel || !newLabel) return null
    const out: DialItem = { label, baseValue, newValue, baseLabel, newLabel }
    for (const key of ["shortLabel", "readoutValue"] as const) {
      const v = optionalText(item[key])
      if (v === null) return null
      if (v !== undefined) out[key] = v
    }
    items.push(out)
  }
  const result: DialWidget = {
    type: "dial",
    ...common,
    anchor: { headlineValue, headlineLabel, bars: [b0, b1] },
    baseName,
    newName,
    items,
  }
  for (const key of ["readoutPrefix", "readoutSuffix"] as const) {
    const v = optionalText(widget[key])
    if (v === null) return null
    if (v !== undefined) result[key] = v
  }
  return result
}

function widgetOf(value: unknown): SimulationWidget | null {
  if (!isRecord(value)) return null
  if (value.type === "stepper") return stepper(value)
  if (value.type === "calculator") return calculator(value)
  if (value.type === "compare") return compare(value)
  if (value.type === "bars") return bars(value)
  if (value.type === "flow") return flow(value)
  if (value.type === "spotlight") return spotlight(value)
  if (value.type === "dial") return dial(value)
  return null
}

type LoadResult =
  | { ok: true; value: ActiveSimulation }
  | { ok: false; warn: boolean; reason: string }

function rawSimulation(): unknown {
  const values = Object.values(simulationModules)
  return values.length > 0 ? values[0] : null
}

export function loadSimulation(stories: readonly EditionStory[]): LoadResult {
  const raw = rawSimulation()
  if (raw === null || raw === undefined) {
    return { ok: false, warn: false, reason: "simulation.json is missing, so the block is hidden." }
  }
  if (!isRecord(raw)) {
    return { ok: false, warn: true, reason: "simulation.json is not an object, so the block is hidden." }
  }
  if (raw.enabled !== true) {
    return { ok: false, warn: false, reason: "simulation.json is disabled, so the block is hidden." }
  }
  const storyId = text(raw.storyId)
  const story = storyId ? stories.find((item) => item.id === storyId) : undefined
  if (!storyId || !story) {
    return {
      ok: false,
      warn: true,
      reason: "simulation.json storyId does not match a story in this edition, so the block is hidden.",
    }
  }
  const kicker = text(raw.kicker)
  const title = text(raw.title)
  const intro = text(raw.intro)
  const note = optionalText(raw.note)
  const parsedSources = sources(raw.sources)
  const widget = widgetOf(raw.widget)
  const parsedHighlights = highlights(raw.highlights)
  const parsedFindings = findings(raw.findings)
  const kit = widget ? isKitWidget(widget) : false
  if (!kicker || !title || !intro || note === null || (!note && !kit) || !parsedSources || !widget) {
    return { ok: false, warn: true, reason: "simulation.json failed validation, so the block is hidden." }
  }
  return {
    ok: true,
    value: {
      story,
      simulation: {
        enabled: true,
        storyId,
        kicker,
        title,
        intro,
        ...(note ? { note } : {}),
        sources: parsedSources,
        widget,
        ...(parsedHighlights ? { highlights: parsedHighlights } : {}),
        ...(parsedFindings ? { findings: parsedFindings } : {}),
      },
    },
  }
}

let warned = false

/** The simulation to render, or null when the block should disappear. */
export function activeSimulation(stories: readonly EditionStory[] = currentEdition.stories): ActiveSimulation | null {
  const loaded = loadSimulation(stories)
  if (!loaded.ok) {
    if (import.meta.env.DEV && loaded.warn && !warned) {
      warned = true
      console.warn(`[simulation] ${loaded.reason}`)
    }
    return null
  }
  return loaded.value
}

/**
 * Whitelisted arithmetic. Returns null when a percent change divides by zero.
 * The optional toggle is applied by the caller: result × multiplier.
 */
export function evaluateFormula(formula: CalcFormula, values: Record<string, number>): number | null {
  const read = (id: string) => {
    const value = values[id]
    return typeof value === "number" && Number.isFinite(value) ? value : null
  }
  if (formula.op === "multiply") {
    let product = 1
    for (const id of formula.factors) {
      const value = read(id)
      if (value === null) return null
      product *= value
    }
    return product
  }
  if (formula.op === "percentChange") {
    const from = read(formula.from)
    const to = read(formula.to)
    if (from === null || to === null || from === 0) return null
    return ((to - from) / from) * 100
  }
  const unit = read(formula.unit)
  const quantity = read(formula.quantity)
  if (unit === null || quantity === null) return null
  return unit * quantity
}

export function formatResult(value: number, decimals: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatResultWithUnit(value: number, unit: string, decimals: number): string {
  const formatted = formatResult(value, decimals)
  if (unit === "%") return `${formatted}%`
  return `${formatted} ${unit}`
}
