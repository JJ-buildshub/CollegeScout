"use client";

import { useState } from "react";
import { gpaYearsFor, type StudentProfile, type YearGpa } from "@/lib/profile";
import type { Grade } from "@/lib/types";

const YEAR_LABEL: Record<Grade, string> = { 9: "9th grade", 10: "10th grade", 11: "11th grade", 12: "12th grade" };

const INPUT_CLASS =
  "w-28 rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-base text-navy-900 outline-none focus:border-navy-900";

function YearRow({
  grade,
  entry,
  inProgress,
  showWeighted,
  onChange,
}: {
  grade: Grade;
  entry: YearGpa;
  inProgress: boolean;
  showWeighted: boolean;
  onChange: (entry: YearGpa) => void;
}) {
  const id = `gpa-${grade}`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl border border-slate-200 px-4 py-3.5">
      <label htmlFor={id} className="flex flex-wrap items-center gap-2 font-semibold text-navy-900">
        {YEAR_LABEL[grade]}
        {inProgress && (
          <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-bold text-gold-700">So far this year</span>
        )}
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          {showWeighted && <div className="mb-1 text-xs font-semibold text-slate-500">Unweighted</div>}
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={0}
            max={4}
            step={0.01}
            value={entry.unweighted ?? ""}
            placeholder="e.g. 3.70"
            aria-label={`${YEAR_LABEL[grade]} unweighted GPA`}
            onChange={(e) => onChange({ ...entry, unweighted: e.target.value === "" ? null : parseFloat(e.target.value) })}
            className={INPUT_CLASS}
          />
        </div>
        {showWeighted && (
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-500">Weighted</div>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={5.5}
              step={0.01}
              value={entry.weighted ?? ""}
              placeholder="Optional"
              aria-label={`${YEAR_LABEL[grade]} weighted GPA (school-reported)`}
              onChange={(e) => onChange({ ...entry, weighted: e.target.value === "" ? null : parseFloat(e.target.value) })}
              className={INPUT_CLASS}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Per-year unweighted/weighted GPA entry. Only used for the student's own
 * cumulative-average trend — see lib/profile.ts's computeGpaSummary and its
 * note on why this is never used to calculate a UC or CSU GPA (that needs
 * course-level A-G data, out of scope here; see UcCappedGpaField for the
 * one UC number a student enters themselves).
 *
 * Weighted GPA is optional and collapsed by default; it opens on its own
 * when any year already has one, so a saved value is never hidden.
 */
export default function GpaByYearForm({
  profile,
  onYearChange,
}: {
  profile: StudentProfile;
  onYearChange: (grade: Grade, entry: YearGpa) => void;
}) {
  const years = gpaYearsFor(profile.grade);
  const hasWeighted = years.some((g) => profile.yearGpas[g]?.weighted != null);
  const [weightedOpen, setWeightedOpen] = useState(false);
  const showWeighted = weightedOpen || hasWeighted;

  if (years.length === 0) return null;

  return (
    <div className="space-y-3">
      {years.map((grade) => (
        <YearRow
          key={grade}
          grade={grade}
          entry={profile.yearGpas[grade] ?? { unweighted: null, weighted: null }}
          inProgress={grade === profile.grade}
          showWeighted={showWeighted}
          onChange={(entry) => onYearChange(grade, entry)}
        />
      ))}
      {showWeighted ? (
        <p className="text-sm text-slate-500">
          Weighted GPA is kept exactly as your school reports it. Only unweighted GPA is compared with schools.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setWeightedOpen(true)}
          className="min-h-[44px] text-sm font-semibold text-navy-900 underline underline-offset-2 hover:text-navy-700"
        >
          Add weighted GPA (optional)
        </button>
      )}
    </div>
  );
}
