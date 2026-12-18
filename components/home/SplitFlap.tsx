"use client";

export const FLAP_CELLS = 9;

/**
 * A 9-cell split-flap board. Each cell is keyed by its letter, so a changed
 * letter remounts and plays the flip once (staggered left to right); an
 * unchanged one stays still. Purely visual: it is aria-hidden, and the
 * headline screen readers hear is a separate, stable sentence. The flip is
 * CSS only and switched off under prefers-reduced-motion in globals.css.
 */
export default function SplitFlap({ word }: { word: string }) {
  const letters = word.toUpperCase().slice(0, FLAP_CELLS).padEnd(FLAP_CELLS, " ").split("");
  return (
    <div className="flap-board" aria-hidden="true">
      {letters.map((ch, i) => (
        <span key={i} className="flap-cell">
          <span key={`${ch}`} className="flap-char" style={{ animationDelay: `${i * 35}ms` }}>
            {ch === " " ? " " : ch}
          </span>
        </span>
      ))}
    </div>
  );
}
