"use client";

/**
 * ExplainVisual — renders every `ExplainVisualKind` as a fully self-contained
 * inline SVG/CSS diagram. No external assets, no canvas image fetch — safe under
 * the app's offline CSP. Each visual is driven by a numeric `value` (from the
 * lesson's slider/toggle) and a `running` flag; when `running` is false (reduced
 * motion or paused) looping animations freeze but the diagram stays fully
 * legible. Every visual exposes `role="img"` + a descriptive `aria-label`.
 */
import type { ReactNode } from "react";
import type { ExplainConcept } from "@/lib/explain/types";

function Frame({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative grid min-h-[19rem] place-items-center overflow-hidden rounded-card p-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function ExplainVisual({
  concept,
  value,
  running,
}: {
  concept: ExplainConcept;
  value: number;
  running: boolean;
}) {
  const play = running ? "running" : "paused";
  const data = concept.visualData;

  switch (concept.visualKind) {
    // ---------------------------------------------------------------- MATHS
    case "fraction": {
      const degrees = (value / 8) * 360;
      return (
        <Frame label={`${value} of 8 equal slices highlighted`} className="bg-[#171536]">
          <div className="text-center">
            <div
              className="mx-auto h-44 w-44 rounded-full border-[10px] border-[#f0b655] shadow-[0_0_45px_rgba(255,183,77,.22)]"
              style={{ background: `conic-gradient(#ff5ca8 0deg ${degrees}deg, #f8d58a ${degrees}deg 360deg)` }}
            />
            <p className="mt-5 font-display text-3xl text-ink">
              <span className="text-primary">{value}</span> / 8
            </p>
            <p className="mt-1 text-sm text-ink-muted">highlighted parts / total equal parts</p>
          </div>
        </Frame>
      );
    }

    case "numberLine": {
      const ticks = Array.from({ length: 11 }, (_, i) => i - 5);
      const pct = ((value + 5) / 10) * 100;
      return (
        <Frame label={`Number line with the marker on ${value}`} className="bg-[#111b36]">
          <div className="w-full max-w-xl">
            <div className="relative mt-6 h-1 w-full rounded-pill bg-border-strong">
              {ticks.map((t) => (
                <div key={t} className="absolute top-1/2 -translate-y-1/2" style={{ left: `${((t + 5) / 10) * 100}%` }}>
                  <div className={`mx-auto h-3 w-0.5 ${t === 0 ? "bg-cyan-200" : "bg-ink-faint"}`} />
                  <span className={`mt-1 block -translate-x-1/2 text-xs ${t === value ? "font-bold text-primary" : "text-ink-muted"}`}>{t}</span>
                </div>
              ))}
              <div
                className="absolute -top-3 h-7 w-7 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_20px_rgba(34,211,238,.6)] transition-[left] duration-300"
                style={{ left: `${pct}%` }}
              />
            </div>
            <p className="mt-10 text-center font-display text-2xl text-ink">
              marker at <span className="text-primary">{value}</span>
            </p>
            <p className="mt-1 text-center text-sm text-ink-muted">negatives sit left of zero, positives to the right</p>
          </div>
        </Frame>
      );
    }

    case "barChart": {
      const bars = data?.barChart?.bars ?? [];
      const unit = data?.barChart?.unit ?? "";
      const max = Math.max(1, ...bars.map((b) => b.value));
      const total = bars.reduce((s, b) => s + b.value, 0);
      const mean = bars.length ? Math.round((total / bars.length) * 10) / 10 : 0;
      return (
        <Frame label={`${data?.barChart?.title ?? "Bar chart"}: ${bars.map((b) => `${b.label} ${b.value}`).join(", ")}`} className="bg-[#141632]">
          <div className="w-full max-w-lg">
            <p className="mb-4 text-center font-display text-ink">{data?.barChart?.title}</p>
            <div className="flex h-40 items-end justify-center gap-4">
              {bars.map((b, i) => (
                <div key={b.label} className="flex w-16 flex-col items-center gap-2">
                  <span className={`text-sm font-bold ${i === value ? "text-primary" : "text-ink-muted"}`}>{b.value}{unit}</span>
                  <div
                    className={`w-full rounded-t-md transition-[height,background-color] duration-300 ${i === value ? "bg-primary" : "bg-purple-400/70"}`}
                    style={{ height: `${(b.value / max) * 100}%` }}
                  />
                  <span className="text-xs text-ink-muted">{b.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-dashed border-cyan-300/40 pt-2 text-center text-sm text-cyan-200">
              mean ≈ {mean}{unit}
            </div>
          </div>
        </Frame>
      );
    }

    case "rectangleArea": {
      const width = value;
      const height = 4;
      const area = width * height;
      const perimeter = 2 * (width + height);
      return (
        <Frame label={`Rectangle ${width} by ${height}, area ${area}, perimeter ${perimeter}`} className="bg-[#141632]">
          <div className="text-center">
            <div
              className="mx-auto grid place-items-center rounded-md bg-gradient-to-br from-cyan-400/30 to-purple-500/30 ring-2 ring-cyan-300 transition-[width] duration-300"
              style={{ width: `${width * 22 + 20}px`, height: `${height * 22 + 20}px` }}
            >
              <span className="font-display text-2xl text-ink">{area}</span>
            </div>
            <p className="mt-5 font-display text-xl text-ink">{width} × {height} = <span className="text-primary">{area}</span></p>
            <p className="mt-1 text-sm text-ink-muted">area (inside) · perimeter = {perimeter}</p>
          </div>
        </Frame>
      );
    }

    case "angle": {
      const deg = value;
      const kind = deg < 90 ? "acute" : deg === 90 ? "right" : deg < 180 ? "obtuse" : "straight";
      return (
        <Frame label={`Angle of ${deg} degrees (${kind})`} className="bg-[#111b36]">
          <div className="text-center">
            <div className="relative mx-auto h-40 w-56">
              <div className="absolute bottom-0 left-1/2 h-1.5 w-28 origin-left rounded-pill bg-cyan-200" />
              <div
                className="absolute bottom-0 left-1/2 h-1.5 w-28 origin-left rounded-pill bg-primary transition-transform duration-300"
                style={{ transform: `rotate(-${deg}deg)` }}
              />
              <div className="absolute bottom-0 left-1/2 h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-ink" />
            </div>
            <p className="mt-6 font-display text-2xl text-ink">{deg}° · <span className="text-primary">{kind}</span></p>
          </div>
        </Frame>
      );
    }

    case "percentBar": {
      const pct = value;
      return (
        <Frame label={`Bar filled to ${pct} percent`} className="bg-[#141632]">
          <div className="w-full max-w-md text-center">
            <div className="h-14 w-full overflow-hidden rounded-pill bg-space-900 ring-1 ring-border">
              <div
                className="flex h-full items-center justify-end rounded-pill bg-gradient-to-r from-cyan-400 to-purple-400 pr-3 font-bold text-on-primary transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              >
                {pct >= 12 ? `${pct}%` : ""}
              </div>
            </div>
            <p className="mt-6 font-display text-2xl text-ink">{pct}% of the whole</p>
            <p className="mt-1 text-sm text-ink-muted">100% would fill the whole bar</p>
          </div>
        </Frame>
      );
    }

    case "balance": {
      const rotation = Math.max(-10, Math.min(10, (4 - value) * 3));
      return (
        <Frame label={`Balance model: x is ${value}, plus 3, compared with 7`} className="bg-[#111b36]">
          <div className="w-full max-w-xl">
            <div className="mx-auto h-32 w-3 rounded-pill bg-purple-300" />
            <div className="relative -mt-24 h-3 w-full rounded-pill bg-cyan-200 transition-transform duration-500" style={{ transform: `rotate(${rotation}deg)` }}>
              <div className="absolute -left-2 top-4 rounded-field bg-surface-raised px-5 py-4 text-xl font-bold text-ink ring-1 ring-border">x ({value}) + 3</div>
              <div className="absolute -right-2 top-4 rounded-field bg-surface-raised px-7 py-4 text-xl font-bold text-ink ring-1 ring-border">7</div>
            </div>
            <p className="mt-28 text-center font-display text-2xl text-cyan-200">x + 3 = 7</p>
            <p className="mt-1 text-center text-sm text-ink-muted">the scale is level when x = 4</p>
          </div>
        </Frame>
      );
    }

    case "triangle": {
      const hyp = Math.sqrt(value * value + 16).toFixed(1);
      return (
        <Frame label={`Right triangle with sides ${value}, 4, and hypotenuse ${hyp}`} className="bg-[#141632]">
          <div className="text-center">
            <div className="relative mx-auto h-40 w-56 border-b-[12px] border-l-[12px] border-cyan-300">
              <div className="absolute bottom-[59px] left-[-11px] h-3 w-[17rem] origin-left -rotate-[38deg] rounded-pill bg-primary shadow-[0_0_20px_rgba(255,92,168,.35)]" />
              <span className="absolute -left-11 top-14 font-bold text-cyan-200">a={value}</span>
              <span className="absolute -bottom-9 left-24 font-bold text-cyan-200">b=4</span>
              <span className="absolute right-10 top-6 font-bold text-primary">c≈{hyp}</span>
            </div>
            <p className="mt-12 font-display text-xl text-ink">{value}² + 4² = {hyp}²</p>
          </div>
        </Frame>
      );
    }

    // -------------------------------------------------------------- SCIENCE
    case "leaf": {
      const bubbles = Math.max(2, Math.round(value / 15));
      return (
        <Frame label={`Photosynthesis model at ${value} percent light`} className="bg-gradient-to-b from-[#173b4a] to-[#0a2421]">
          <div className="absolute inset-0">
            <div className="absolute right-8 top-7 grid h-20 w-20 place-items-center rounded-full bg-yellow-300 text-4xl shadow-[0_0_48px_rgba(253,224,71,.65)]" style={{ opacity: 0.4 + (value / 100) * 0.6 }}>☀️</div>
            <div className="absolute bottom-14 left-1/2 h-40 w-60 -translate-x-1/2 rotate-[-8deg] rounded-[80%_15%_80%_15%] bg-gradient-to-br from-green-300 to-green-700 shadow-[0_0_38px_rgba(74,222,128,.28)]">
              <div className="absolute left-1/2 top-3 h-32 w-1 -rotate-[36deg] bg-green-950/55" />
            </div>
            {Array.from({ length: bubbles }).map((_, i) => (
              <span key={i} aria-hidden className="nova-lab-flow absolute h-4 w-4 rounded-full bg-cyan-200 shadow-[0_0_14px_#67e8f9]" style={{ left: `${32 + i * 7}%`, bottom: `${25 + (i % 3) * 12}%`, animationDelay: `${i * 0.2}s`, animationPlayState: play }} />
            ))}
            <span className="absolute bottom-5 left-5 rounded-pill bg-space-950/70 px-3 py-1 text-sm font-bold text-cyan-100">CO₂ + H₂O enter</span>
            <span className="absolute bottom-5 right-5 rounded-pill bg-space-950/70 px-3 py-1 text-sm font-bold text-green-200">glucose + O₂</span>
          </div>
        </Frame>
      );
    }

    case "orbit": {
      const planetSize = 70 + value * 5;
      const duration = Math.max(2.8, 8 - value * 0.4);
      return (
        <Frame label={`Orbit model, control value ${value}`} className="bg-[#070b24] nova-starfield">
          <div className="absolute left-1/2 top-1/2 rounded-full bg-gradient-to-br from-yellow-200 via-orange-400 to-[#6b2a12] shadow-[0_0_50px_rgba(251,191,36,.5)]" style={{ width: planetSize, height: planetSize, transform: "translate(-50%, -50%)" }} />
          <div className="nova-lab-orbit absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/35" style={{ animationDuration: `${duration}s`, animationPlayState: play }}>
            <span className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full bg-cyan-200 shadow-[0_0_22px_#67e8f9]" />
          </div>
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-pill bg-space-950/75 px-4 py-2 font-display text-cyan-100">{concept.control.label}: {value}</p>
        </Frame>
      );
    }

    case "circuit": {
      const closed = value >= 1;
      return (
        <Frame label={`Electric circuit with switch ${closed ? "closed and lamp on" : "open and lamp off"}`} className="bg-[#11182c]">
          <div className="absolute inset-0 p-8">
            <div className={`absolute left-[15%] right-[15%] top-[22%] bottom-[22%] rounded-[2rem] border-[8px] ${closed ? "border-cyan-300" : "border-slate-500"}`} />
            <div className="absolute bottom-[13%] left-[20%] rounded-field bg-purple-500 px-4 py-5 font-bold text-white ring-4 ring-purple-200">+ &nbsp; BATTERY &nbsp; −</div>
            <div className={`absolute right-[18%] top-[13%] grid h-20 w-20 place-items-center rounded-full text-4xl transition ${closed ? "bg-yellow-200 shadow-[0_0_60px_rgba(253,224,71,.75)]" : "bg-slate-700 grayscale"}`}>💡</div>
            <div className="absolute left-[17%] top-[14%] rounded-field bg-space-950 p-3 ring-1 ring-border">
              <span className={`block h-2 w-20 origin-left rounded-pill bg-primary transition-transform ${closed ? "rotate-0" : "-rotate-[28deg]"}`} />
              <span className="mt-3 block text-sm font-bold text-ink">Switch: {closed ? "closed" : "open"}</span>
            </div>
            {closed && running ? <span aria-hidden className="nova-lab-circuit-dot absolute left-[15%] top-[20%] h-4 w-4 rounded-full bg-white shadow-[0_0_18px_#fff]" /> : null}
          </div>
        </Frame>
      );
    }

    case "statesOfMatter": {
      const state = value <= 33 ? "solid" : value <= 66 ? "liquid" : "gas";
      const spread = value <= 33 ? 0 : value <= 66 ? 6 : 16;
      const cols = 4;
      return (
        <Frame label={`Particles as a ${state} at ${value} degrees`} className="bg-[#101828]">
          <div className="text-center">
            <div className="mx-auto grid h-40 w-40 grid-cols-4 place-items-center rounded-xl bg-space-950/60 ring-1 ring-border">
              {Array.from({ length: 16 }).map((_, i) => {
                const row = Math.floor(i / cols);
                const col = i % cols;
                const dx = ((col - 1.5) * spread) + (state === "gas" ? (i % 3 - 1) * spread : 0);
                const dy = ((row - 1.5) * spread) + (state === "gas" ? (i % 2 - 0.5) * spread : 0);
                return (
                  <span
                    key={i}
                    aria-hidden
                    className={`h-3 w-3 rounded-full transition-transform duration-500 ${state === "gas" ? "bg-orange-300" : state === "liquid" ? "bg-cyan-300" : "bg-purple-300"}`}
                    style={{ transform: `translate(${dx}px, ${dy}px)` }}
                  />
                );
              })}
            </div>
            <p className="mt-5 font-display text-2xl text-ink capitalize">{state}</p>
            <p className="mt-1 text-sm text-ink-muted">more heat → particles gain energy & spread</p>
          </div>
        </Frame>
      );
    }

    case "forcesArrows": {
      const friction = 4;
      const moves = value > friction;
      const shift = moves ? Math.min(90, (value - friction) * 16) : 0;
      return (
        <Frame label={`A box pushed with force ${value} against friction ${friction}; box ${moves ? "moves" : "stays still"}`} className="bg-[#111b2e]">
          <div className="w-full max-w-lg">
            <div className="relative h-28">
              <div className="absolute bottom-6 left-6 h-16 w-16 rounded-md bg-gradient-to-br from-cyan-400 to-purple-500 ring-2 ring-cyan-200 transition-transform duration-500" style={{ transform: `translateX(${shift}px)` }} />
              <div className="absolute bottom-9 left-24 h-2 rounded-pill bg-primary transition-[width] duration-300" style={{ width: `${value * 8 + 4}px` }} />
              <span className="absolute bottom-11 left-24 text-xs font-bold text-primary" style={{ left: `${value * 8 + 30}px` }}>push {value}N →</span>
              <div className="absolute bottom-4 left-8 h-2 w-10 rounded-pill bg-danger" />
              <span className="absolute bottom-0 left-8 text-xs font-bold text-danger">← friction {friction}N</span>
            </div>
            <div className="mt-4 border-t border-border pt-3 text-center font-display text-lg text-ink">{moves ? "Push beats friction → it moves" : "Friction wins → it stays still"}</div>
          </div>
        </Frame>
      );
    }

    case "bodyDiagram": {
      const stages = ["Heart pumps", "Lungs add oxygen", "Body uses oxygen"];
      const colors = ["#ff5ca8", "#6ff0ff", "#34e2b0"];
      return (
        <Frame label={`Circulation: stage ${value + 1} of 3, ${stages[value] ?? ""}`} className="bg-[#12172c]">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3">
              {stages.map((s, i) => (
                <div key={s} className="flex items-center gap-3">
                  <div className={`grid h-24 w-24 place-items-center rounded-2xl text-center text-xs font-bold ring-2 transition ${i === value ? "scale-110 ring-cyan-200" : "ring-border opacity-60"}`} style={{ background: `${colors[i]}22`, color: colors[i] }}>
                    <span>{i === 0 ? "❤️" : i === 1 ? "🫁" : "🏃"}<br />{s}</span>
                  </div>
                  {i < stages.length - 1 ? <span className="text-2xl text-cyan-300">→</span> : null}
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm text-ink-muted">blood loops: heart → lungs → body → heart</p>
          </div>
        </Frame>
      );
    }

    case "waves": {
      const freq = value;
      const points = 60;
      const width = 320;
      const amp = 26;
      const path = Array.from({ length: points + 1 }, (_, i) => {
        const x = (i / points) * width;
        const y = 40 - Math.sin((i / points) * Math.PI * 2 * freq) * amp;
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");
      return (
        <Frame label={`Sound wave at frequency ${freq}`} className="bg-[#0d1430]">
          <div className="text-center">
            <svg width={width} height={80} viewBox={`0 0 ${width} 80`} className="mx-auto">
              <path d={path} fill="none" stroke="#6ff0ff" strokeWidth={3} strokeLinecap="round" />
            </svg>
            <p className="mt-5 font-display text-2xl text-ink">frequency {freq} → {freq <= 3 ? "low" : freq <= 7 ? "medium" : "high"} pitch</p>
            <p className="mt-1 text-sm text-ink-muted">more waves in the same space = higher pitch</p>
          </div>
        </Frame>
      );
    }

    // ------------------------------------------------- PARAMETERISED KINDS
    case "cycle": {
      const nodes = data?.cycle?.nodes ?? [];
      const n = Math.max(1, nodes.length);
      const radius = 96;
      return (
        <Frame label={`${data?.cycle?.title ?? "Cycle"}: ${nodes.join(" → ")}. Highlighted: ${nodes[value] ?? ""}`} className="bg-[#0e1630]">
          <div className="relative h-64 w-64">
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-sm font-semibold text-ink-muted">{data?.cycle?.title}</span>
            {nodes.map((node, i) => {
              const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
              const x = 128 + Math.cos(angle) * radius;
              const y = 128 + Math.sin(angle) * radius;
              const active = i === value;
              return (
                <div
                  key={node}
                  className={`absolute w-24 -translate-x-1/2 -translate-y-1/2 rounded-xl px-2 py-2 text-center text-xs font-bold ring-2 transition ${active ? "scale-110 bg-primary text-on-primary ring-cyan-100" : "bg-surface-raised text-ink ring-border"}`}
                  style={{ left: x, top: y }}
                >
                  {node}
                </div>
              );
            })}
            <span aria-hidden className="absolute left-1/2 top-1/2 text-3xl text-cyan-300/70" style={{ transform: "translate(-50%,-50%)" }}>↻</span>
          </div>
        </Frame>
      );
    }

    case "timeline": {
      const events = data?.timeline?.events ?? [];
      const active = events[value];
      return (
        <Frame label={`Timeline. Highlighted: ${active ? `${active.label} (${active.year})` : ""}`} className="bg-[#120e28]">
          <div className="w-full max-w-xl">
            <div className="relative mt-4 h-1 w-full rounded-pill bg-border-strong">
              {events.map((e, i) => {
                const left = events.length > 1 ? (i / (events.length - 1)) * 100 : 50;
                const activeDot = i === value;
                return (
                  <div key={e.label} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${left}%` }}>
                    <div className={`mx-auto h-5 w-5 rounded-full transition ${activeDot ? "scale-125 bg-primary shadow-[0_0_18px_rgba(34,211,238,.7)]" : "bg-purple-400"}`} />
                  </div>
                );
              })}
            </div>
            <div className="mt-8 rounded-card bg-surface/80 p-5 text-center ring-1 ring-border">
              <p className="font-display text-sm uppercase tracking-wide text-cyan-300">{active?.year}</p>
              <p className="mt-1 font-display text-2xl text-ink">{active?.label}</p>
            </div>
          </div>
        </Frame>
      );
    }

    case "map": {
      const regions = data?.map?.regions ?? [];
      const style = data?.map?.style ?? "pins";
      const active = regions[value];
      return (
        <Frame label={`${data?.map?.title ?? "Map"}. Highlighted: ${active?.label ?? ""}`} className="bg-gradient-to-b from-[#0c2036] to-[#081426]">
          <div className="relative h-64 w-full max-w-md rounded-xl bg-[#0a1a2e] ring-1 ring-border">
            {style === "bands"
              ? regions.map((r) => (
                  <div key={r.label} className="absolute left-0 right-0 h-1/3 opacity-60" style={{ top: `${r.y - 16}%`, background: r.color ?? "#34e2b0" }} />
                ))
              : null}
            {regions.map((r, i) => {
              const activePin = i === value;
              return (
                <div key={r.label} className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${r.x}%`, top: `${r.y}%` }}>
                  <div className={`mx-auto grid h-6 w-6 place-items-center rounded-full text-xs transition ${activePin ? "scale-125 ring-2 ring-cyan-100" : ""}`} style={{ background: r.color ?? "#6ff0ff" }}>📍</div>
                  <span className={`mt-1 block whitespace-nowrap rounded-pill px-2 text-xs font-bold ${activePin ? "bg-space-950/80 text-cyan-100" : "text-ink-muted"}`}>{r.label}</span>
                </div>
              );
            })}
          </div>
        </Frame>
      );
    }

    case "layeredDiagram": {
      const layers = data?.layered?.layers ?? [];
      const radial = data?.layered?.orientation === "radial";
      const active = layers[value];
      if (radial) {
        return (
          <Frame label={`${data?.layered?.title ?? "Layers"}. Highlighted: ${active?.label ?? ""}`} className="bg-[#0a1020]">
            <div className="relative h-56 w-56">
              {layers.map((layer, i) => {
                const size = 224 - i * (224 / (layers.length + 0.5));
                const activeRing = i === value;
                return (
                  <div key={layer.label} className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition ${activeRing ? "ring-4 ring-cyan-100" : ""}`} style={{ width: size, height: size, background: layer.color }} />
                );
              })}
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-pill bg-space-950/80 px-3 py-1 text-sm font-bold text-cyan-100">{active?.label}</span>
            </div>
          </Frame>
        );
      }
      return (
        <Frame label={`${data?.layered?.title ?? "Layers"}. Highlighted: ${active?.label ?? ""}`} className="bg-[#0e1226]">
          <div className="w-full max-w-sm">
            <p className="mb-3 text-center text-sm font-semibold text-ink-muted">{data?.layered?.title}</p>
            <div className="flex flex-col gap-2">
              {layers.map((layer, i) => {
                const activeRow = i === value;
                return (
                  <div key={layer.label} className={`rounded-lg px-4 py-3 text-center font-bold text-space-950 transition ${activeRow ? "scale-[1.03] ring-4 ring-cyan-100" : "opacity-80"}`} style={{ background: layer.color }}>
                    {layer.label}
                  </div>
                );
              })}
            </div>
          </div>
        </Frame>
      );
    }

    case "globeGrid": {
      const lat = value;
      const y = 50 - (lat / 90) * 40;
      return (
        <Frame label={`Globe grid with latitude highlighted at ${lat} degrees`} className="bg-[#081026]">
          <div className="relative h-56 w-56 overflow-hidden rounded-full bg-gradient-to-br from-[#123049] to-[#06101f] ring-2 ring-cyan-300/40">
            {[-60, -30, 0, 30, 60].map((l) => (
              <div key={`lat${l}`} className={`absolute left-0 right-0 h-px ${l === 0 ? "bg-cyan-300/70" : "bg-cyan-300/25"}`} style={{ top: `${50 - (l / 90) * 40}%` }} />
            ))}
            {[25, 50, 75].map((l) => (
              <div key={`lon${l}`} className="absolute top-0 bottom-0 w-px bg-cyan-300/20" style={{ left: `${l}%` }} />
            ))}
            <div className="absolute left-0 right-0 h-1 bg-primary shadow-[0_0_14px_rgba(34,211,238,.8)] transition-[top] duration-300" style={{ top: `${y}%` }} />
            <span className="absolute left-1/2 top-1 -translate-x-1/2 text-xs text-cyan-200">N</span>
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-xs text-cyan-200">S</span>
          </div>
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-pill bg-space-950/75 px-3 py-1 font-display text-cyan-100">latitude {lat}° {lat === 0 ? "(equator)" : lat > 0 ? "N" : "S"}</p>
        </Frame>
      );
    }

    // ------------------------------------------------------------- FALLBACK
    default: {
      const steps = data?.generic?.steps ?? ["Define", "Break down", "Connect"];
      const query = data?.generic?.query ?? concept.title;
      return (
        <Frame label={`Concept map for ${query}, revealing step ${value}`} className="bg-gradient-to-b from-[#141a3a] to-[#0a0e24]">
          <div className="text-center">
            <div className="mx-auto grid h-20 w-40 place-items-center rounded-2xl bg-primary/20 px-3 font-display text-lg font-bold text-primary ring-2 ring-cyan-300">{query}</div>
            <div className="mt-4 flex items-start justify-center gap-4">
              {steps.map((s, i) => (
                <div key={s} className="flex flex-col items-center">
                  <span className="text-cyan-300">↓</span>
                  <div className={`mt-1 w-24 rounded-xl px-2 py-3 text-xs font-bold ring-2 transition ${i < value ? "bg-surface-raised text-ink ring-cyan-200" : "bg-space-900/50 text-ink-faint ring-border"}`}>{s}</div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-sm text-ink-muted">a reliable way to understand any new idea</p>
          </div>
        </Frame>
      );
    }
  }
}
