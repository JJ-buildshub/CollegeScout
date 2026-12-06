"use client";

import { Check } from "lucide-react";
import clsx from "clsx";
import { INTEREST_TAXONOMY } from "@/lib/interests";
import { INTEREST_SUB_AREAS } from "@/lib/interestFields";
import { MAX_INTERESTS, type InterestChoice } from "@/lib/profile";

/**
 * Up to MAX_INTERESTS fields of interest, each with its own sub-areas (e.g.
 * Engineering -> Mechanical, Electrical, CS, Biomedical). "Undecided" is its
 * own state, mutually exclusive with picking fields — selecting it clears any
 * chosen fields rather than leaving them selected-but-ignored.
 */
export default function InterestPicker({
  interests,
  undecided,
  onChange,
}: {
  interests: InterestChoice[];
  undecided: boolean;
  onChange: (next: { interests: InterestChoice[]; undecided: boolean }) => void;
}) {
  const toggleUndecided = () => {
    if (undecided) onChange({ interests, undecided: false });
    else onChange({ interests: [], undecided: true });
  };

  const toggleField = (fieldId: string) => {
    const exists = interests.some((i) => i.fieldId === fieldId);
    if (exists) {
      onChange({ interests: interests.filter((i) => i.fieldId !== fieldId), undecided: false });
      return;
    }
    if (interests.length >= MAX_INTERESTS) return;
    onChange({ interests: [...interests, { fieldId, subAreas: [] }], undecided: false });
  };

  const toggleSubArea = (fieldId: string, subArea: string) => {
    onChange({
      undecided,
      interests: interests.map((i) => {
        if (i.fieldId !== fieldId) return i;
        const has = i.subAreas.includes(subArea);
        return { ...i, subAreas: has ? i.subAreas.filter((s) => s !== subArea) : [...i.subAreas, subArea] };
      }),
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {INTEREST_TAXONOMY.map((field) => {
          const selected = interests.some((i) => i.fieldId === field.id);
          const disabled = !selected && interests.length >= MAX_INTERESTS;
          return (
            <button
              key={field.id}
              type="button"
              onClick={() => toggleField(field.id)}
              disabled={disabled}
              aria-pressed={selected}
              className={clsx(
                "flex min-h-[48px] items-center gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left text-[15px] font-semibold transition-colors",
                selected
                  ? "border-navy-900 bg-navy-900 text-white"
                  : disabled
                    ? "border-slate-100 bg-white text-slate-400"
                    : "border-slate-200 bg-white text-navy-900 hover:border-navy-900"
              )}
            >
              {selected && <Check className="h-4 w-4 shrink-0 text-gold-400" strokeWidth={3} />}
              {field.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={toggleUndecided}
          aria-pressed={undecided}
          className={clsx(
            "flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-dashed px-3.5 py-2.5 text-left text-[15px] font-semibold transition-colors",
            undecided
              ? "border-navy-900 bg-navy-900 text-white"
              : "border-slate-300 bg-white text-navy-900 hover:border-navy-900"
          )}
        >
          {undecided && <Check className="h-4 w-4 shrink-0 text-gold-400" strokeWidth={3} />}
          Not sure yet
        </button>
      </div>

      <p className="text-sm text-slate-500" aria-live="polite">
        {undecided ? "Not sure yet — every school stays in view." : `${interests.length} of ${MAX_INTERESTS} picked`}
      </p>

      {interests.length > 0 && (
        <div className="space-y-3">
          {interests.map((choice) => {
            const field = INTEREST_TAXONOMY.find((f) => f.id === choice.fieldId);
            const subAreas = INTEREST_SUB_AREAS[choice.fieldId] ?? [];
            if (!field || subAreas.length === 0) return null;
            return (
              <div key={choice.fieldId} className="rounded-2xl bg-sand-100 p-4">
                <div className="text-sm font-bold text-navy-900">{field.label}: any area in particular?</div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {subAreas.map((sub) => {
                    const selected = choice.subAreas.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleSubArea(choice.fieldId, sub)}
                        aria-pressed={selected}
                        className={clsx(
                          "min-h-[40px] rounded-full border-2 px-3.5 py-1.5 text-sm font-semibold transition-colors",
                          selected
                            ? "border-gold-500 bg-gold-50 text-navy-900"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        )}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
