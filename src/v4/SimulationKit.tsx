import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react"
import type { BarsWidget, DialWidget, FlowWidget, KitWidget, SpotlightWidget } from "../data/simulation"


function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** False on first paint, true once mounted and the section has scrolled into view, so bars fill in visibly. */
function useFillIn(): [RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement | null>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      setOn(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setOn(true)
          observer.disconnect()
        }
      },
      { threshold: 0.2 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, on]
}

function pct(value: number, max: number): string {
  if (max <= 0) return "0%"
  return Math.min(100, (value / max) * 100) + "%"
}

function trimNumber(value: number, decimals: number): string {
  return Number(value.toFixed(decimals)).toString()
}

/* ---------------- bars ---------------- */

export function BarsKit({ widget }: { widget: BarsWidget }) {
  const [mode, setMode] = useState<"pct" | "mult">("pct")
  const [shownMode, setShownMode] = useState<"pct" | "mult">("pct")
  const [swap, setSwap] = useState(false)
  const [ref, filled] = useFillIn()
  const showToggle = widget.toggle !== false
  const max = widget.scaleMax ?? Math.max(100, ...widget.rows.flatMap((row) => [row.baseValue, row.newValue]))

  const choose = (next: "pct" | "mult") => {
    if (next === mode) return
    setMode(next)
    if (prefersReducedMotion()) {
      setShownMode(next)
      return
    }
    setSwap(true)
    window.setTimeout(() => {
      setShownMode(next)
      setSwap(false)
    }, 180)
  }

  const gainCaption = widget.gainCaption ?? "gain over baseline"
  const multCaption = widget.multiplierCaption ?? widget.newName + " vs baseline"

  return (
    <div ref={ref} className={"v4-kit-bars" + (filled ? " is-filled" : "") + (swap ? " is-swap" : "")}>
      <div className="v4-kit-bars-tools">
        <div className="v4-kit-legend">
          <span className="v4-kit-lg-base">
            <i aria-hidden="true" />
            {widget.baseName}
          </span>
          <span className="v4-kit-lg-after">
            <i aria-hidden="true" />
            {widget.newName}
          </span>
        </div>
        {showToggle ? (
          <div className="v4-kit-seg" role="group" aria-label="Show results as">
            <button type="button" aria-pressed={mode === "pct"} onClick={() => choose("pct")}>
              Percent
            </button>
            <button type="button" aria-pressed={mode === "mult"} onClick={() => choose("mult")}>
              Multiplier
            </button>
          </div>
        ) : null}
      </div>
      {widget.rows.map((row, index) => {
        const diff = row.newValue - row.baseValue
        const gain = row.gainLabel ?? (diff >= 0 ? "+" : "−") + trimNumber(Math.abs(diff), 2) + " pts"
        const mult =
          row.multiplierLabel ?? (row.baseValue > 0 ? (row.newValue / row.baseValue).toFixed(1) + "×" : "—")
        const delay = index * 90
        return (
          <div className="v4-kit-bar-row" key={row.label}>
            <p className="v4-kit-bar-label">
              {row.label}
              {row.sublabel ? <small>{row.sublabel}</small> : null}
            </p>
            <div className="v4-kit-bar-pair">
              <div className="v4-kit-bar-line is-base">
                <div className="v4-kit-track">
                  <div
                    className="v4-kit-fill is-base"
                    style={{ width: filled ? pct(row.baseValue, max) : "0%", transitionDelay: delay + "ms" }}
                  />
                </div>
                <span className="v4-kit-bar-val">{row.baseLabel}</span>
              </div>
              <div className="v4-kit-bar-line is-after">
                <div className="v4-kit-track">
                  <div
                    className="v4-kit-fill is-after"
                    style={{ width: filled ? pct(row.newValue, max) : "0%", transitionDelay: delay + 120 + "ms" }}
                  />
                </div>
                <span className="v4-kit-bar-val">{row.newLabel}</span>
              </div>
            </div>
            <div className="v4-kit-bar-delta">
              <strong>{shownMode === "mult" && showToggle ? mult : gain}</strong>
              <span>{shownMode === "mult" && showToggle ? multCaption : gainCaption}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- flow ---------------- */

const FLOW_MS = 4200

export function FlowKit({ widget }: { widget: FlowWidget }) {
  const steps = widget.steps
  const [active, setActive] = useState(0)
  const [stopped, setStopped] = useState(false)
  const count = steps.length

  useEffect(() => {
    if (stopped || prefersReducedMotion()) return
    const timer = window.setTimeout(() => setActive((current) => (current + 1) % count), FLOW_MS)
    return () => window.clearTimeout(timer)
  }, [active, stopped, count])

  const style = { "--v4-kit-steps": count } as CSSProperties

  return (
    <div
      className={"v4-kit-flow" + (stopped ? " is-paused" : "")}
      style={style}
      data-steps={count}
    >
      {steps.map((step, index) => (
        <button
          type="button"
          className="v4-kit-step"
          key={step.title}
          aria-pressed={index === active}
          onClick={() => {
            setStopped(true)
            setActive(index)
          }}
          style={{ gridColumn: index * 2 + 1 }}
        >
          <span className="v4-kit-step-top">
            <span className="v4-kit-step-num">{index + 1}</span>
            <span className="v4-kit-step-k">{step.tag}</span>
          </span>
          <span className="v4-kit-step-title">{step.title}</span>
          <span className="v4-kit-step-body">{step.body}</span>
          {step.stat ? (
            <span className="v4-kit-step-fig">
              <b>{step.stat.value}</b>
              <span>{step.stat.caption}</span>
            </span>
          ) : null}
          <span className="v4-kit-step-progress" aria-hidden="true">
            <i key={index === active ? "on-" + active : "off"} />
          </span>
        </button>
      ))}
      {steps.slice(1).map((step, index) => (
        <span className="v4-kit-flow-arrow" aria-hidden="true" key={"arrow-" + step.title} style={{ gridColumn: index * 2 + 2 }}>
          →
        </span>
      ))}
    </div>
  )
}

/* ---------------- spotlight ---------------- */

function pointClass(label: string): string {
  if (/\d/.test(label)) return label.length > 9 ? " is-figure is-long" : " is-figure"
  return " is-words"
}

export function SpotlightKit({ widget }: { widget: SpotlightWidget }) {
  return (
    <div className="v4-kit-spot">
      <figure className="v4-kit-spot-anchor">
        <blockquote className="v4-kit-spot-quote">{widget.quote.text}</blockquote>
        {widget.quote.attribution ? <figcaption className="v4-kit-spot-by">{widget.quote.attribution}</figcaption> : null}
      </figure>
      <ul className="v4-kit-spot-points">
        {widget.points.map((point) => (
          <li key={point.label}>
            <strong className={pointClass(point.label).trim()}>{point.label}</strong>
            <span>
              {point.body}
              {point.note ? <small>{point.note}</small> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------------- dial ---------------- */

export function DialKit({ widget }: { widget: DialWidget }) {
  const id = useId()
  const [index, setIndex] = useState(0)
  const [ref, filled] = useFillIn()
  const items = widget.items
  const item = items[index] ?? items[0]
  const [baseBar, newBar] = widget.anchor.bars
  const anchorMax = Math.max(baseBar.value, newBar.value, 1)
  const itemMax = Math.max(100, ...items.flatMap((entry) => [entry.baseValue, entry.newValue]))
  const readout =
    item.readoutValue ?? (item.baseValue > 0 ? Math.round((item.newValue / item.baseValue) * 100) + "%" : "—")
  const progress = items.length > 1 ? (index / (items.length - 1)) * 100 : 0
  const last = items.length - 1

  return (
    <div ref={ref} className={"v4-kit-dial" + (filled ? " is-filled" : "")}>
      <div className="v4-kit-dial-anchor">
        <div className="v4-kit-dial-size">
          <b>{widget.anchor.headlineValue}</b>
          <span>{widget.anchor.headlineLabel}</span>
        </div>
        <div className="v4-kit-dial-sizes">
          {[baseBar, newBar].map((bar, i) => (
            <div className="v4-kit-size-line" key={bar.label}>
              <span className="v4-kit-size-name">{bar.label}</span>
              <div className="v4-kit-track">
                <div
                  className={"v4-kit-fill " + (i === 0 ? "is-base" : "is-after")}
                  style={{ width: filled ? pct(bar.value, anchorMax) : "0%" }}
                />
              </div>
              <span className={"v4-kit-bar-val" + (i === 1 ? " is-new" : "")}>{bar.display}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="v4-kit-dial-panel">
        <div className="v4-kit-dial-top">
          <p className="v4-kit-dial-bench">{item.label}</p>
          <p className="v4-kit-dial-ret">
            {widget.readoutPrefix ?? "Keeps"} <b>{readout}</b> {widget.readoutSuffix ?? "of the baseline"}
          </p>
        </div>
        <div className="v4-kit-dial-bars" aria-live="polite">
          <div className="v4-kit-bar-line is-base">
            <span className="v4-kit-who">{widget.baseName}</span>
            <div className="v4-kit-track">
              <div className="v4-kit-fill is-base" style={{ width: pct(item.baseValue, itemMax) }} />
            </div>
            <span className="v4-kit-bar-val">{item.baseLabel}</span>
          </div>
          <div className="v4-kit-bar-line is-after">
            <span className="v4-kit-who">{widget.newName}</span>
            <div className="v4-kit-track">
              <div className="v4-kit-fill is-after" style={{ width: pct(item.newValue, itemMax) }} />
            </div>
            <span className="v4-kit-bar-val">{item.newLabel}</span>
          </div>
        </div>
        <div className="v4-kit-range-wrap">
          <input
            id={id}
            type="range"
            className="v4-kit-dial-range"
            min={0}
            max={last}
            step={1}
            value={index}
            aria-label="Choose an item"
            aria-valuetext={item.label + ", " + (index + 1) + " of " + items.length}
            style={{ "--p": progress + "%" } as CSSProperties}
            onChange={(event) => setIndex(Number(event.target.value))}
          />
          <div className="v4-kit-ticks" style={{ gridTemplateColumns: "repeat(" + items.length + ", minmax(0, 1fr))" }}>
            {items.map((entry, i) => (
              <button type="button" key={entry.label} aria-pressed={i === index} onClick={() => setIndex(i)}>
                <span className="v4-kit-t-long">{entry.shortLabel ?? entry.label}</span>
                <span className="v4-kit-t-short">{i + 1}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function KitStage({ widget }: { widget: KitWidget }) {
  if (widget.type === "bars") return <BarsKit widget={widget} />
  if (widget.type === "flow") return <FlowKit widget={widget} />
  if (widget.type === "spotlight") return <SpotlightKit widget={widget} />
  return <DialKit widget={widget} />
}
