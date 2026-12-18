"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { colleges, displayedAdmitRate, formatPercent, getCollegeById } from "@/lib/colleges";
import { INCOME_BANDS, formatUsd, isPublic, netPriceFor, type IncomeChoice } from "@/lib/netPrice";
import type { College } from "@/lib/types";

/**
 * Two schools, one household income range: what aided families paid on
 * average, against the listed price. The income choice lives only in this
 * component's state — never stored, never in the URL, never sent anywhere.
 *
 * The starting pair is the one the old homepage used: a very selective private
 * school and a large public one, so the first view already shows the gap.
 */
const START = ["stanford-university", "university-of-illinois-urbana-champaign"];
const SORTED = [...colleges].sort((a, b) => a.name.localeCompare(b.name));
const SCORECARD_URL = "https://collegescorecard.ed.gov/";

export default function PriceComparison() {
  const [ids, setIds] = useState<[string, string]>([
    getCollegeById(START[0]) ? START[0] : SORTED[0].id,
    getCollegeById(START[1]) ? START[1] : SORTED[1].id,
  ]);
  const [income, setIncome] = useState<IncomeChoice>("all");
  const formId = useId();

  const schools = ids.map((id) => getCollegeById(id)).filter((c): c is College => Boolean(c));
  const same = ids[0] === ids[1];
  const years = useMemo(() => {
    const ys = new Set(schools.map((c) => netPriceFor(c, income).year).filter(Boolean));
    return [...ys].join(" and ");
  }, [schools, income]);
  const band = INCOME_BANDS.find((b) => b.key === income);
  const incomeLabel = band ? `household incomes of ${band.label.replace(/^(Under|Over)/, (w) => w.toLowerCase())}` : "all household incomes";

  const selectClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400";

  return (
    <section id="compare" aria-labelledby="compare-heading" className="scroll-mt-24 rounded-3xl border border-sand-200 bg-sand-100 px-4 py-7 sm:px-10 sm:py-10">
      <h2 id="compare-heading" className="font-display text-2xl font-extrabold tracking-tight text-navy-900 sm:text-[28px]">
        The listed price isn&apos;t always what families pay
      </h2>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1].map((slot) => (
          <label key={slot} htmlFor={`${formId}-school-${slot}`} className="block min-w-0 text-xs font-bold uppercase tracking-wide text-slate-600">
            School {slot + 1}
            <select
              id={`${formId}-school-${slot}`}
              value={ids[slot]}
              onChange={(e) => {
                const next = [...ids] as [string, string];
                next[slot] = e.target.value;
                setIds(next);
              }}
              className={selectClass}
            >
              {SORTED.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label htmlFor={`${formId}-income`} className="block min-w-0 text-xs font-bold uppercase tracking-wide text-slate-600">
          Household income
          <select
            id={`${formId}-income`}
            value={income}
            onChange={(e) => setIncome(e.target.value as IncomeChoice)}
            className={selectClass}
          >
            <option value="all">All incomes</option>
            {INCOME_BANDS.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div aria-live="polite">
        {same ? (
          <p className="mt-5 rounded-2xl bg-white p-4 text-sm text-slate-600">
            You picked {schools[0]?.name} twice. Choose a different second school to compare.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4">
            {schools.map((c) => (
              <SchoolPrice key={c.id} college={c} income={income} />
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-600">
        Average net price is what students who received federal financial aid paid after grants and scholarships,
        for {incomeLabel}. For public schools it covers in-state students. Admit rates are university-wide. Source:{" "}
        <a href={SCORECARD_URL} target="_blank" rel="noopener noreferrer" className="py-3.5 font-semibold text-navy-900 underline underline-offset-2">
          College Scorecard
          <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" aria-hidden="true" />
        </a>
        {years ? `, ${years}` : ""}.
      </p>
    </section>
  );
}

function SchoolPrice({ college, income }: { college: College; income: IncomeChoice }) {
  const net = netPriceFor(college, income);
  const pub = isPublic(college);
  const { coaInState, coaOutOfState } = college.financials;
  const listedInStateOnly = pub && coaOutOfState !== null && coaOutOfState !== coaInState;

  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-card sm:p-5">
      <h3 className="text-sm font-bold leading-snug text-navy-900 sm:text-base">
        <Link href={`/directory/${college.id}`} className="-my-3 inline-block py-3 underline-offset-2 hover:underline">
          {college.name}
        </Link>
      </h3>

      <p className="mt-3 text-xs font-semibold text-slate-600">Average net price</p>
      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-display text-2xl font-extrabold leading-none tabular-nums text-navy-900 sm:text-[32px]">
          {net.value === null ? "Not reported" : net.value < 0 ? "$0 or less" : formatUsd(net.value)}
        </span>
        {pub && net.value !== null && (
          <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[11px] font-bold text-gold-700">In-state students</span>
        )}
      </div>
      {net.value !== null && net.value < 0 && (
        <p className="mt-1 text-[11px] leading-snug text-slate-600">Aid averaged more than the full listed cost.</p>
      )}
      {net.value === null && (
        <p className="mt-1 text-[11px] leading-snug text-slate-600">College Scorecard doesn&apos;t report this for this school.</p>
      )}

      <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <dt className="text-slate-600">Listed price{listedInStateOnly ? ", in-state" : ""}</dt>
          <dd className="font-bold tabular-nums text-navy-900">{coaInState !== null ? formatUsd(coaInState) : "Not reported"}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <dt className="text-slate-600">Admit rate</dt>
          <dd className="font-bold tabular-nums text-navy-900">{formatPercent(displayedAdmitRate(college).value)}</dd>
        </div>
      </dl>
    </div>
  );
}
