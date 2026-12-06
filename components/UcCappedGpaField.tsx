"use client";

import { ExternalLink } from "lucide-react";

const UC_GPA_REQUIREMENT_URL =
  "https://admission.universityofcalifornia.edu/admission-requirements/first-year-requirements/gpa-requirement.html";

/**
 * The only GPA input UC campuses ever use for fit classification (see
 * evaluateUcFit in lib/gpa.ts). Deliberately not derived from anything else
 * in the profile — UC doesn't accept a school-reported unweighted or
 * weighted GPA, or an SAT/ACT score, for admission at all, so comparing
 * either against UC's 3.0/3.4 eligibility minimums or a campus's published
 * GPA range would misrepresent a real UC decision. This field only accepts
 * a number the student calculated themselves, using UC's actual A-G
 * methodology (course-by-course grade points plus eligible honors bonus
 * points) — never computed by CollegeScout.
 *
 * Rendered inside My Fit's "Applying to a University of California campus?"
 * disclosure, so it carries no card of its own.
 */
export default function UcCappedGpaField({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-slate-500">
        UC campuses use their own capped GPA, worked out course by course. Enter it only if you&apos;ve
        calculated it with UC&apos;s method — CollegeScout never works it out from your school GPA.
      </p>
      <label className="block">
        <span className="font-semibold text-navy-900">UC capped weighted GPA</span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={5}
          step={0.01}
          value={value ?? ""}
          placeholder="e.g. 4.15"
          onChange={(e) => onChange(e.target.value === "" ? null : parseFloat(e.target.value))}
          className="mt-2 block w-32 rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-base text-navy-900 outline-none focus:border-navy-900"
        />
      </label>
      <a
        href={UC_GPA_REQUIREMENT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-navy-900 underline underline-offset-2 hover:text-navy-700"
      >
        How UC calculates it <ExternalLink className="h-3.5 w-3.5" />
      </a>
      <p className="text-sm text-slate-500">
        {value === null
          ? "Without it, UC campuses show a limited-data estimate from admit rate alone — UC doesn't consider your school-reported GPA or SAT/ACT scores."
          : "UC campuses compare this number with their published UC capped GPA range. Your SAT/ACT score is never used for them."}
      </p>
    </div>
  );
}
