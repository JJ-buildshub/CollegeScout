"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import clsx from "clsx";
import { colleges, displayedAdmitRate, formatPercent } from "@/lib/colleges";
import {
  DEFAULT_INTEREST_IDS,
  INTEREST_TAXONOMY,
  MAX_SELECTED_INTERESTS,
  degreesAcrossInterests,
  findCombinedProgram,
  getInterestById,
  getMatchTier,
  getPathwayLabel,
  matchesInterest,
  pickDiverseSlate,
} from "@/lib/interests";
import { formatUsd, isPublic } from "@/lib/netPrice";
import { schoolColor } from "@/lib/schoolColors";
import type { College } from "@/lib/types";
import SaveToggleButton from "../SaveToggleButton";
import SplitFlap from "./SplitFlap";

const SHOWN = 4;
const SELECTION_STORAGE_KEY = "collegescout:home-interests";

/** What the board says for each interest: 9 letters at most, read after "Find colleges for". */
const BOARD_WORDS: Record<string, string> = {
  engineering: "ENGINEERS",
  "cs-ai": "CODING",
  "data-science": "DATA",
  business: "BUSINESS",
  entrepreneurship: "STARTUPS",
  "medicine-health": "MEDICINE",
  psychology: "PSYCH",
  biology: "BIOLOGY",
  finance: "FINANCE",
  nursing: "NURSING",
  education: "TEACHING",
  "sports-movement": "SPORTS",
  "social-sciences": "SOCIETY",
  "music-performing": "MUSIC",
  "visual-arts": "ART",
  "design-architecture": "DESIGN",
  "media-communication": "MEDIA",
  "games-interactive": "GAMES",
  "environment-climate": "CLIMATE",
  "law-policy": "LAW",
};
const RESTING_WORD = "YOU";
/** Played once on load, then the board rests. */
const INTRO_WORDS = ["CODING", "MEDICINE", "MUSIC", "CLIMATE", RESTING_WORD];
const INTRO_STEP_MS = 650;

const POPULAR = INTEREST_TAXONOMY.filter((i) => DEFAULT_INTEREST_IDS.includes(i.id));
/** Shown when "All interests" is open; the popular six stay in the row above. */
const MORE_GROUPS: { label: string; ids: string[] }[] = [
  { label: "Health & life sciences", ids: INTEREST_TAXONOMY.filter((i) => i.group === "health-life").map((i) => i.id) },
  { label: "Social sciences & business", ids: INTEREST_TAXONOMY.filter((i) => i.group === "people-business").map((i) => i.id) },
  { label: "Creative and other paths", ids: INTEREST_TAXONOMY.filter((i) => i.group === "paths").map((i) => i.id) },
];

function admitRate(c: College): number {
  return displayedAdmitRate(c).value;
}

/**
 * Before anything is picked: the school with the most undergraduates in each
 * admit-rate band, from different states, so the example spans the whole range
 * of selectivity using schools many students will recognise. Read from the
 * data, never a hand-picked list.
 */
function exampleSlate(): College[] {
  const enrollment = (c: College) => c.scorecard?.undergradEnrollment?.value ?? 0;
  const candidates = colleges.map((college) => ({ college, tier: 0, degrees: enrollment(college) }));
  return pickDiverseSlate(candidates, SHOWN);
}

interface CardRow {
  college: College;
  program: string;
}

function programFor(college: College, ids: string[]): string {
  const combined = ids.length > 1 ? findCombinedProgram(college, ids) : null;
  if (combined) return combined.label;
  return ids
    .filter((id) => matchesInterest(college, id))
    .map((id) => getPathwayLabel(college, id) || getInterestById(id)?.label || "")
    .filter(Boolean)
    .join(" · ");
}

export default function HomeDiscover() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notSure, setNotSure] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [boardWord, setBoardWord] = useState(RESTING_WORD);
  const introTimer = useRef<number | null>(null);

  const stopIntro = () => {
    if (introTimer.current !== null) window.clearInterval(introTimer.current);
    introTimer.current = null;
  };

  // A student returning from a school page within the same visit gets their
  // picks back (session only, so a new visit starts empty). Restored after
  // mount so the first render matches the server's.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let had = false;
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(SELECTION_STORAGE_KEY) ?? "null");
      if (saved) {
        const ids: string[] = Array.isArray(saved.selectedIds)
          ? saved.selectedIds.filter((id: unknown) => typeof id === "string" && getInterestById(id)).slice(0, MAX_SELECTED_INTERESTS)
          : [];
        setSelectedIds(ids);
        setNotSure(saved.notSure === true);
        setShowAll(saved.showAll === true);
        if (ids.length) {
          setBoardWord(BOARD_WORDS[ids[ids.length - 1]] ?? RESTING_WORD);
          had = true;
        }
      }
    } catch {
      // Storage unavailable: start empty.
    }
    setRestored(true);

    // The intro flip plays once, and not at all for reduced motion or a
    // returning selection.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!had && !reduce) {
      let i = 0;
      setBoardWord(INTRO_WORDS[0]);
      introTimer.current = window.setInterval(() => {
        i += 1;
        setBoardWord(INTRO_WORDS[i]);
        if (i >= INTRO_WORDS.length - 1) stopIntro();
      }, INTRO_STEP_MS);
    }
    return stopIntro;
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      window.sessionStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify({ selectedIds, notSure, showAll }));
    } catch {
      // Storage unavailable: the picks just won't survive leaving the page.
    }
  }, [restored, selectedIds, notSure, showAll]);

  const atLimit = selectedIds.length >= MAX_SELECTED_INTERESTS;

  const toggleInterest = (id: string) => {
    stopIntro();
    setNotSure(false);
    if (selectedIds.includes(id)) {
      const next = selectedIds.filter((x) => x !== id);
      setSelectedIds(next);
      setBoardWord(next.length ? BOARD_WORDS[next[next.length - 1]] ?? RESTING_WORD : RESTING_WORD);
    } else if (!atLimit) {
      setSelectedIds([...selectedIds, id]);
      setBoardWord(BOARD_WORDS[id] ?? RESTING_WORD);
    }
  };

  const chooseNotSure = () => {
    stopIntro();
    setNotSure((v) => !v);
    setSelectedIds([]);
    setBoardWord(RESTING_WORD);
  };

  const examples = useMemo(exampleSlate, []);

  // Every school offering at least one picked field. The four shown come from
  // those offering the most of them, spread across admit-rate bands, then
  // ordered hardest to easiest to get into.
  const results = useMemo(() => {
    if (notSure || selectedIds.length === 0) return null;
    const rows = colleges
      .map((college) => ({ college, matchedIds: selectedIds.filter((id) => matchesInterest(college, id)) }))
      .filter((r) => r.matchedIds.length > 0);
    const allCount = rows.filter((r) => r.matchedIds.length === selectedIds.length).length;
    let pool: typeof rows = [];
    for (let n = selectedIds.length; n >= 1 && pool.length < SHOWN; n--) {
      pool = pool.concat(rows.filter((r) => r.matchedIds.length === n));
    }
    const best = Math.max(0, ...pool.map((r) => r.matchedIds.length));
    const candidates = pool.map((r) => ({
      college: r.college,
      // Schools offering more of the picks sort first within each band.
      tier: (best - r.matchedIds.length) * 10 + Math.min(4, ...r.matchedIds.map((id) => getMatchTier(r.college, id))),
      degrees: degreesAcrossInterests(r.college, r.matchedIds) + (best - r.matchedIds.length === 0 ? 1e6 : 0),
      combined: selectedIds.length > 1 ? findCombinedProgram(r.college, r.matchedIds) : null,
    }));
    const shown = pickDiverseSlate(candidates, SHOWN);
    return { total: rows.length, allCount, shown };
  }, [selectedIds, notSure]);

  const cards: CardRow[] = (results ? results.shown : examples)
    .map((college) => ({
      college,
      program: results ? programFor(college, selectedIds) : college.flagshipPrograms?.[0]?.name ?? "",
    }))
    .sort((a, b) => admitRate(a.college) - admitRate(b.college));

  const labels = selectedIds.map((id) => getInterestById(id)?.label ?? id);
  const multi = selectedIds.length > 1;
  const status = !results
    ? "For example"
    : results.total === 0
      ? `No schools found for ${labels.join(", ")}`
      : multi
        ? `${results.total} schools offer at least one of these${results.allCount ? `, ${results.allCount} offer ${selectedIds.length === 2 ? "both" : "all three"}` : ""}`
        : `${results.total} school${results.total === 1 ? "" : "s"} offer ${labels[0]}`;

  return (
    <>
      <section
        id="interests"
        aria-labelledby="home-headline"
        className="hero-surface overflow-hidden rounded-3xl border border-white/10 px-4 pb-6 pt-7 text-white shadow-card ring-1 ring-inset ring-white/5 sm:px-10 sm:pb-9 sm:pt-10"
      >
        <h1 id="home-headline" className="font-display text-[28px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
          <span aria-hidden="true">Find colleges for</span>
          <span className="sr-only">Find colleges for what you&apos;re into</span>
        </h1>
        <div className="mt-3 sm:mt-4">
          <SplitFlap word={boardWord} />
        </div>

        <div className="mt-6 sm:mt-8">
          <p id="interest-hint" className="text-sm font-semibold hero-sub">
            Pick up to {MAX_SELECTED_INTERESTS} interests
          </p>
          <div role="group" aria-describedby="interest-hint" className="mt-3 flex flex-wrap gap-2">
            {POPULAR.map((i) => (
              <Chip
                key={i.id}
                label={i.label}
                selected={selectedIds.includes(i.id)}
                disabled={!selectedIds.includes(i.id) && atLimit}
                onClick={() => toggleInterest(i.id)}
              />
            ))}
            <button
              type="button"
              aria-expanded={showAll}
              aria-controls="all-interests"
              onClick={() => setShowAll((v) => !v)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/40 px-4 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
            >
              All interests
              <ChevronDown className={clsx("h-4 w-4 transition-transform motion-reduce:transition-none", showAll && "rotate-180")} aria-hidden="true" />
            </button>
          </div>

          {showAll && (
            <div id="all-interests" className="mt-4 space-y-4 rounded-2xl bg-navy-950/60 p-4 sm:p-5">
              {MORE_GROUPS.map((g) => (
                <div key={g.label}>
                  <h2 className="text-xs font-bold uppercase tracking-wide text-white/80">{g.label}</h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {g.ids.map((id) => (
                      <Chip
                        key={id}
                        label={getInterestById(id)?.label ?? id}
                        selected={selectedIds.includes(id)}
                        disabled={!selectedIds.includes(id) && atLimit}
                        onClick={() => toggleInterest(id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
              <div className="border-t border-white/10 pt-4">
                <Chip label="Not sure yet" selected={notSure} disabled={false} onClick={chooseNotSure} />
              </div>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="results-status" className="mt-6 sm:mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="results-status" aria-live="polite" className="font-display text-xl font-extrabold tracking-tight text-navy-900 sm:text-2xl">
            {status}
          </h2>
          {results && results.total > 0 && (
            <Link
              href={`/directory?interests=${selectedIds.join(",")}`}
              className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-navy-900 underline underline-offset-2 hover:text-gold-600"
            >
              See all {results.total} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        {notSure && (
          <p className="mt-2 text-sm text-slate-600">
            Most students don&apos;t know yet.{" "}
            <Link href="/directory" className="font-semibold text-navy-900 underline underline-offset-2">
              Browse all {colleges.length} schools
            </Link>{" "}
            or{" "}
            <a href="#compare" className="font-semibold text-navy-900 underline underline-offset-2">
              compare what two of them cost
            </a>
            .
          </p>
        )}

        {results && results.total === 0 ? (
          <p className="mt-3 max-w-xl text-sm text-slate-600">
            No school in this dataset has a program in {labels.join(", ")} that we can point to. That doesn&apos;t mean
            none exist.{" "}
            <Link href="/directory" className="font-semibold text-navy-900 underline underline-offset-2">
              Browse every school
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((row) => (
              <li key={row.college.id}>
                <SchoolCard row={row} interestsQuery={results ? selectedIds.join(",") : ""} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Chip({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={clsx(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400",
        selected
          ? "bg-gold-400 text-navy-950"
          : disabled
            ? "cursor-not-allowed bg-white/5 text-white/40"
            : "bg-white/10 text-white hover:bg-white/20"
      )}
    >
      {selected && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
      {label}
    </button>
  );
}

function SchoolCard({ row, interestsQuery }: { row: CardRow; interestsQuery: string }) {
  const { college, program } = row;
  const rate = admitRate(college);
  const pub = isPublic(college);
  const { coaInState, coaOutOfState } = college.financials;
  const inStateOnly = pub && coaOutOfState !== null && coaOutOfState !== coaInState;
  const href = `/directory/${college.id}${interestsQuery ? `?interests=${interestsQuery}` : ""}`;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="flex items-start justify-between gap-2 px-4 pb-3 pt-3 text-white" style={{ backgroundColor: schoolColor(college.id) }}>
        <div className="min-w-0">
          <p className="text-xs font-semibold">
            {college.location} &middot; {pub ? "Public" : "Private"}
          </p>
          <h3 className="mt-1 text-base font-bold leading-snug">
            <Link href={href} className="after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-gold-500">
              {college.name}
            </Link>
          </h3>
        </div>
        <SaveToggleButton collegeId={college.id} size="lg" className="relative z-10 -mr-1.5 -mt-0.5" />
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        {program && <p className="text-sm font-semibold text-gold-600">{program}</p>}
        <div className="mt-auto pt-3">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-slate-600">Admit rate</span>
            <span className="font-bold tabular-nums text-navy-900">{formatPercent(rate)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
            <div className="h-full rounded-full bg-navy-900" style={{ width: `${Math.max(rate * 100, 2)}%` }} />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2 text-sm">
            <span className="text-slate-600">Listed price{inStateOnly ? ", in-state" : ""}</span>
            <span className="font-bold tabular-nums text-navy-900">
              {coaInState !== null ? `${formatUsd(coaInState)}/yr` : "Not reported"}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
