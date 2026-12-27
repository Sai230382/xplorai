import { useEffect, useId, useRef, useState } from "react"
import type { EditionStory } from "../data/edition"
import {
  activeSimulation,
  evaluateFormula,
  formatResultWithUnit,
  type CalcInput,
  type CalculatorWidget,
  type CompareLayout,
  type CompareWidget,
  type SimulationWidget,
  type StepperWidget,
  isKitWidget,
  type KitWidget,
} from "../data/simulation"
import { KitStage } from "./SimulationKit"

type Props = {
  onOpenStory: (story: EditionStory) => void
}

function Stats({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <dl className="v4-sim-stats">
      {stats.map((stat) => (
        <div key={stat.label}>
          <dt>{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function ChoiceGroup({
  label,
  name,
  options,
  selected,
  onSelect,
}: {
  label: string
  name: string
  options: { id: string; label: string }[]
  selected: string
  onSelect: (id: string) => void
}) {
  const labelId = useId()
  return (
    <div className="v4-sim-control">
      <p id={labelId} className="v4-sim-control-label">
        {label}
      </p>
      <div className="v4-sim-choices" role="radiogroup" aria-labelledby={labelId}>
        {options.map((option) => (
          <label className="v4-sim-choice" key={option.id}>
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={selected === option.id}
              onChange={() => onSelect(option.id)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </div>
  )
}

function Stepper({ widget }: { widget: StepperWidget }) {
  const [index, setIndex] = useState(0)
  const inputId = useId()
  const item = widget.items[index] ?? widget.items[0]
  const max = widget.items.length - 1

  return (
    <div className="v4-sim-grid">
      <div className="v4-sim-controls">
        <label className="v4-sim-control-label" htmlFor={inputId}>
          {widget.label}
        </label>
        <input
          id={inputId}
          className="v4-sim-range"
          type="range"
          min={0}
          max={max}
          step={1}
          value={index}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={index}
          aria-valuetext={`${item.name}, ${index + 1} of ${widget.items.length}`}
          onChange={(event) => setIndex(Number(event.target.value))}
        />
        <div className="v4-sim-marks" aria-hidden="true">
          {widget.items.map((mark, markIndex) => (
            <button
              key={`${mark.label}-${markIndex}`}
              type="button"
              tabIndex={-1}
              aria-pressed={markIndex === index}
              onClick={() => setIndex(markIndex)}
            >
              {mark.label}
            </button>
          ))}
        </div>
      </div>
      <div className="v4-sim-readout" aria-live="polite">
        <p className="v4-sim-readout-name">{item.name}</p>
        {item.caption ? <p className="v4-sim-caption">{item.caption}</p> : null}
        <Stats stats={item.stats} />
      </div>
    </div>
  )
}

function sliderValue(input: CalcInput, raw: string) {
  const next = Number(raw)
  if (!Number.isFinite(next)) return input.value
  return Math.min(input.max, Math.max(input.min, next))
}

function Calculator({ widget }: { widget: CalculatorWidget }) {
  const baseId = useId()
  const [values, setValues] = useState(() => Object.fromEntries(widget.inputs.map((input) => [input.id, input.value])))
  const [toggleId, setToggleId] = useState(widget.toggle?.options[0].id ?? "")
  const multiplier = widget.toggle?.options.find((option) => option.id === toggleId)?.multiplier ?? 1
  const raw = evaluateFormula(widget.formula, values)
  const result = raw === null ? null : raw * multiplier
  const shown = result === null ? "—" : formatResultWithUnit(result, widget.result.unit, widget.result.decimals)

  return (
    <div className="v4-sim-grid">
      <div className="v4-sim-controls">
        {widget.inputs.map((input) => {
          const fieldId = `${baseId}-${input.id}`
          const display = input.unit ? `${values[input.id]} ${input.unit}` : String(values[input.id])
          return (
            <div className="v4-sim-field" key={input.id}>
              <div className="v4-sim-field-top">
                <label htmlFor={fieldId}>{input.label}</label>
                {input.control === "slider" ? <output htmlFor={fieldId}>{display}</output> : null}
              </div>
              {input.control === "number" ? (
                <input
                  id={fieldId}
                  className="v4-sim-number"
                  type="number"
                  inputMode="decimal"
                  min={input.min}
                  max={input.max}
                  step={input.step}
                  value={values[input.id]}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [input.id]: sliderValue(input, event.target.value) }))
                  }
                />
              ) : (
                <input
                  id={fieldId}
                  className="v4-sim-range"
                  type="range"
                  min={input.min}
                  max={input.max}
                  step={input.step}
                  value={values[input.id]}
                  aria-valuetext={display}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [input.id]: sliderValue(input, event.target.value) }))
                  }
                />
              )}
            </div>
          )
        })}
        {widget.toggle ? (
          <ChoiceGroup
            label={widget.toggle.label}
            name={`${baseId}-toggle`}
            options={widget.toggle.options}
            selected={toggleId}
            onSelect={setToggleId}
          />
        ) : null}
      </div>
      <div className="v4-sim-readout">
        <p className="v4-sim-result" aria-live="polite">
          <span className="v4-sim-result-label">{widget.result.label}</span>
          <strong>{shown}</strong>
        </p>
      </div>
    </div>
  )
}

type Pair = {
  label: string
  before: { value: string; qualifier?: string }
  after: { value: string; qualifier?: string }
}

/** Pairs the two options' stats by matching label, falling back to position. */
function pairStats(widget: CompareWidget): Pair[] {
  const [before, after] = widget.options
  const used = new Set<number>()
  const pairs: Pair[] = before.stats.map((stat, index) => {
    let matchIndex = after.stats.findIndex((other, i) => !used.has(i) && other.label === stat.label)
    if (matchIndex === -1 && after.stats[index] && !used.has(index)) matchIndex = index
    if (matchIndex >= 0) used.add(matchIndex)
    return {
      label: stat.label,
      before: stat,
      after: matchIndex >= 0 ? after.stats[matchIndex] : { value: "—" },
    }
  })
  after.stats.forEach((stat, i) => {
    if (!used.has(i)) pairs.push({ label: stat.label, before: { value: "—" }, after: stat })
  })
  return pairs
}

function SideBySide({ widget, columns }: { widget: CompareWidget; columns: 1 | 2 }) {
  const [before, after] = widget.options
  const pairs = pairStats(widget)
  const summary = pairs
    .map((pair) => `${pair.label}: ${before.label} ${pair.before.value}, ${after.label} ${pair.after.value}`)
    .join(". ")

  return (
    <div className={`v4-sim-pairs${columns === 2 ? " v4-sim-pairs-2col" : ""}`}>
      <p className="sr-only">{summary}.</p>
      {before.caption || after.caption ? (
        <div className="v4-sim-pairs-captions" aria-hidden="true">
          <span className="v4-sim-pair-option-caption">{before.caption ?? ""}</span>
          <span />
          <span className="v4-sim-pair-option-caption">{after.caption ?? ""}</span>
        </div>
      ) : null}
      <ul className="v4-sim-pair-list">
        {pairs.map((pair) => (
          <li className="v4-sim-pair" key={pair.label}>
            <p className="v4-sim-pair-label">{pair.label}</p>
            <div className="v4-sim-pair-values">
              <span className="v4-sim-pair-when">{before.label}</span>
              <span aria-hidden="true" />
              <span className="v4-sim-pair-when v4-sim-pair-when-after">{after.label}</span>
              <span className="v4-sim-pair-value v4-sim-pair-before">{pair.before.value}</span>
              <span className="v4-sim-pair-arrow" aria-hidden="true">
                →
              </span>
              <span className="v4-sim-pair-value v4-sim-pair-after">{pair.after.value}</span>
              <span className="v4-sim-pair-qualifier">{pair.before.qualifier ?? ""}</span>
              <span aria-hidden="true" />
              <span className="v4-sim-pair-qualifier">{pair.after.qualifier ?? ""}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Highlights({ items }: { items: { value: string; label: string }[] }) {
  return (
    <div className="v4-sim-highlights-block">
      <p className="v4-sim-subhead">Highlights</p>
      <ul className="v4-sim-highlights">
        {items.map((item) => (
          <li key={`${item.value}-${item.label}`}>
            <strong>{item.value}</strong>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Findings({ items, sources }: { items: string[]; sources: { label: string; url: string }[] }) {
  return (
    <div className="v4-sim-findings">
      <p className="v4-sim-subhead">Key findings from the report</p>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <ul className="v4-sim-findings-sources">
        {sources.map((source) => (
          <li key={source.url}>
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.label} <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Compare({ widget }: { widget: CompareWidget }) {
  const name = useId()
  const [selected, setSelected] = useState(widget.options[0].id)
  const option = widget.options.find((item) => item.id === selected) ?? widget.options[0]
  const summary = `${option.label}. ${option.stats.map((stat) => `${stat.label} ${stat.value}`).join(". ")}.`

  return (
    <div className="v4-sim-grid">
      <div className="v4-sim-controls">
        <ChoiceGroup
          label={widget.label}
          name={name}
          options={widget.options}
          selected={selected}
          onSelect={setSelected}
        />
        {option.caption ? <p className="v4-sim-caption">{option.caption}</p> : null}
      </div>
      <div className="v4-sim-readout">
        <p className="sr-only" aria-live="polite">
          {summary}
        </p>
        <Stats stats={option.stats} />
      </div>
    </div>
  )
}

function Widget({ widget }: { widget: SimulationWidget }) {
  if (widget.type === "stepper") return <Stepper widget={widget} />
  if (widget.type === "calculator") return <Calculator widget={widget} />
  if (isKitWidget(widget)) return <KitStage widget={widget} />
  if (widget.type === "compare" && widget.display === "sideBySide") return <SideBySide widget={widget} columns={2} />
  return <Compare widget={widget as CompareWidget} />
}

/** Adds "is-in" once the kit section scrolls into view, which starts the gentle entrance. */
const KIND_LABELS: Record<KitWidget["type"], string> = {
  bars: "Visual comparison",
  flow: "How it works",
  spotlight: "Policy spotlight",
  dial: "Interactive slider",
}

function kitKindLabel(widget: KitWidget): string {
  return widget.kindLabel ?? KIND_LABELS[widget.type]
}

function useKitEntrance(enabled: boolean) {
  const ref = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const node = ref.current
    if (!enabled || !node) return
    if (typeof IntersectionObserver === "undefined") {
      node.classList.add("is-in")
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          node.classList.add("is-in")
          observer.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [enabled])
  return ref
}

/** Minimal story-matched kit section: kicker, headline, one-sentence takeaway, one visual, footer. */
function KitSection({
  simulation,
  story,
  widget,
  onOpenStory,
}: {
  simulation: { kicker: string; title: string; intro: string; note?: string; sources: { label: string; url: string }[] }
  story: EditionStory
  widget: KitWidget
  onOpenStory: (story: EditionStory) => void
}) {
  const ref = useKitEntrance(true)
  return (
    <section
      ref={ref}
      className="v4-sim v4-kit"
      aria-labelledby="v4-sim-title"
      data-sim-widget={widget.type}
    >
      <div className="v4-kit-head">
        <p className="v4-kit-kicker">
          {simulation.kicker} <span className="v4-kit-sep" aria-hidden="true">·</span>{" "}
          <span className="v4-kit-kind">{kitKindLabel(widget)}</span>
        </p>
        {widget.pills && widget.pills.length > 0 ? (
          <div className="v4-kit-pills">
            {widget.pills.map((pill) => (
              <span className="v4-kit-pill" key={pill}>
                {pill}
              </span>
            ))}
          </div>
        ) : null}
        <h3 id="v4-sim-title">{simulation.title}</h3>
        <p className="v4-kit-take">{simulation.intro}</p>
      </div>
      <div className="v4-kit-stage">
        <KitStage widget={widget} />
      </div>
      <div className="v4-kit-foot">
        <div className="v4-kit-sources">
          <span>Source:</span>
          {simulation.sources.map((source) => (
            <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
              {source.label} <span aria-hidden="true">↗</span>
            </a>
          ))}
          {simulation.note ? <span>{simulation.note}</span> : null}
        </div>
        <button type="button" className="v4-kit-more" onClick={() => onOpenStory(story)}>
          Full story and action steps <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  )
}

/**
 * Mockup only: `?simLayout=stacked` or `?simLayout=split` previews a layout
 * without editing the JSON. The JSON `widget.layout` is used otherwise.
 */
function layoutOverride(): CompareLayout | null {
  if (typeof window === "undefined") return null
  const value = new URLSearchParams(window.location.search).get("simLayout")
  return value === "split" || value === "stacked" ? value : null
}

/** Interactive lead for one story in today's edition. Renders nothing when the file does not apply. */
export function StorySimulation({ onOpenStory }: Props) {
  const active = activeSimulation()
  if (!active) return null
  const { simulation, story } = active
  const widget = simulation.widget
  if (isKitWidget(widget)) {
    return <KitSection simulation={simulation} story={story} widget={widget} onOpenStory={onOpenStory} />
  }
  const redesigned = widget.type === "compare" && widget.display === "sideBySide"
  const layout: CompareLayout = redesigned ? (layoutOverride() ?? widget.layout) : "stacked"
  const highlights = simulation.highlights
  const findings = simulation.findings

  const heading = (
    <>
      <p className="v4-cap">{simulation.kicker}</p>
      <h3 id="v4-sim-title">{simulation.title}</h3>
      <p className="v4-sim-intro">{simulation.intro}</p>
    </>
  )
  const footer = (
    <>
      <p className="v4-sim-note">{simulation.note}</p>
      {findings && redesigned ? null : (
        <ul className="v4-sim-sources">
          {simulation.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.label} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="v4-text-link" onClick={() => onOpenStory(story)}>
        Full story and action steps <span aria-hidden="true">→</span>
      </button>
    </>
  )

  if (redesigned && layout === "split") {
    return (
      <section
        className="v4-sim v4-sim-redesign v4-sim-layout-split"
        aria-labelledby="v4-sim-title"
        data-sim-widget={widget.type}
      >
        <div className="v4-sim-split">
          <div className="v4-sim-split-left">
            {heading}
            {highlights ? <Highlights items={highlights} /> : null}
            {findings ? <Findings items={findings} sources={simulation.sources} /> : null}
          </div>
          <div className="v4-sim-split-right">
            <SideBySide widget={widget} columns={1} />
            <div className="v4-sim-split-right-foot">{footer}</div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      className={`v4-sim${redesigned ? " v4-sim-redesign v4-sim-layout-stacked" : ""}`}
      aria-labelledby="v4-sim-title"
      data-sim-widget={widget.type}
    >
      {heading}
      {redesigned && highlights ? <Highlights items={highlights} /> : null}
      <Widget widget={widget} />
      {redesigned && findings ? <Findings items={findings} sources={simulation.sources} /> : null}
      {footer}
    </section>
  )
}
