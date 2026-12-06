import React, { useMemo, useState } from 'react';
import { BodyPartCondition, BodyPartKey } from '../types';
import { BODY_PART_KEYS } from '../constants/uzbekistan';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';

interface BodyDiagramProps {
  value: Partial<Record<BodyPartKey, BodyPartCondition>>;
  onChange?: (next: Partial<Record<BodyPartKey, BodyPartCondition>>) => void;
  readOnly?: boolean;
}

const CONDITION_STYLES: Record<
  BodyPartCondition,
  { fill: string; stroke: string; badgeBg: string; badgeText: string; dot: string }
> = {
  original: {
    fill: '#A7F3D0',
    stroke: '#059669',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-emerald-800',
    dot: 'bg-emerald-500',
  },
  repainted: {
    fill: '#FDE68A',
    stroke: '#D97706',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-800',
    dot: 'bg-amber-500',
  },
  replaced: {
    fill: '#BFDBFE',
    stroke: '#2563EB',
    badgeBg: 'bg-blue-50 border-blue-200',
    badgeText: 'text-blue-800',
    dot: 'bg-blue-500',
  },
  putty: {
    fill: '#DDD6FE',
    stroke: '#7C3AED',
    badgeBg: 'bg-violet-50 border-violet-200',
    badgeText: 'text-violet-800',
    dot: 'bg-violet-500',
  },
  damaged: {
    fill: '#FECACA',
    stroke: '#DC2626',
    badgeBg: 'bg-red-50 border-red-200',
    badgeText: 'text-red-800',
    dot: 'bg-red-500',
  },
};

const CONDITIONS_ORDER: BodyPartCondition[] = ['original', 'repainted', 'replaced', 'putty', 'damaged'];

export function computeBodyCounters(parts: Partial<Record<BodyPartKey, BodyPartCondition>> = {}) {
  const counts: Record<BodyPartCondition, number> = {
    original: 0,
    repainted: 0,
    replaced: 0,
    putty: 0,
    damaged: 0,
  };
  for (const key of BODY_PART_KEYS) {
    const cond = parts[key];
    if (cond && cond in counts) {
      counts[cond] += 1;
    }
  }
  return counts;
}

export function BodyDiagram({ value, onChange, readOnly = false }: BodyDiagramProps) {
  const { lang } = useApp();
  const t = useTranslations(lang);
  const [selectedPart, setSelectedPart] = useState<BodyPartKey | null>(null);

  const counters = useMemo(() => computeBodyCounters(value), [value]);

  const setPartCondition = (part: BodyPartKey, cond: BodyPartCondition | null) => {
    if (readOnly || !onChange) return;
    const next = { ...value };
    if (cond === null) {
      delete next[part];
    } else {
      next[part] = cond;
    }
    onChange(next);
  };

  const getZoneProps = (part: BodyPartKey) => {
    const cond = value[part];
    const isSelected = selectedPart === part;
    const style = cond ? CONDITION_STYLES[cond] : null;
    return {
      fill: style ? style.fill : '#F1F5F9',
      stroke: isSelected ? '#0F172A' : style ? style.stroke : '#94A3B8',
      strokeWidth: isSelected ? 3 : 1.75,
      onClick: () => setSelectedPart(part),
      className: 'cursor-pointer transition-colors duration-150 hover:opacity-90',
      role: 'button',
      tabIndex: 0,
      'aria-label': t.inspection.bodyParts[part],
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setSelectedPart(part);
        }
      },
    };
  };

  return (
    <div className="space-y-4">
      {/* Live Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2">
          <p className="text-[11px] font-semibold text-amber-800">{t.inspection.counters.repainted}</p>
          <p className="font-mono text-lg font-extrabold text-amber-900 tabular-nums">{counters.repainted}</p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2">
          <p className="text-[11px] font-semibold text-blue-800">{t.inspection.counters.replaced}</p>
          <p className="font-mono text-lg font-extrabold text-blue-900 tabular-nums">{counters.replaced}</p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50/70 px-3 py-2">
          <p className="text-[11px] font-semibold text-red-800">{t.inspection.counters.damaged}</p>
          <p className="font-mono text-lg font-extrabold text-red-900 tabular-nums">{counters.damaged}</p>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50/70 px-3 py-2">
          <p className="text-[11px] font-semibold text-violet-800">{t.inspection.counters.putty}</p>
          <p className="font-mono text-lg font-extrabold text-violet-900 tabular-nums">{counters.putty}</p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
          <p className="text-[11px] font-semibold text-emerald-800">{t.inspection.counters.original}</p>
          <p className="font-mono text-lg font-extrabold text-emerald-900 tabular-nums">{counters.original}</p>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {CONDITIONS_ORDER.map((cond) => (
          <span
            key={cond}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium ${CONDITION_STYLES[cond].badgeBg} ${CONDITION_STYLES[cond].badgeText}`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${CONDITION_STYLES[cond].dot}`} />
            {t.inspection.partConditions[cond]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          {t.inspection.notSpecified}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Top-Down Interactive SVG Car Body */}
        <div className="md:col-span-5 bg-slate-50/80 border border-slate-200 rounded-2xl p-4 flex flex-col items-center">
          <svg
            viewBox="0 0 260 440"
            className="w-full max-w-[230px] h-auto select-none"
            role="img"
            aria-label={t.inspection.diagramTitle}
          >
            {/* Wheels */}
            <rect x="16" y="76" width="14" height="52" rx="5" fill="#1E293B" />
            <rect x="230" y="76" width="14" height="52" rx="5" fill="#1E293B" />
            <rect x="16" y="302" width="14" height="52" rx="5" fill="#1E293B" />
            <rect x="230" y="302" width="14" height="52" rx="5" fill="#1E293B" />

            {/* Side Mirrors */}
            <ellipse cx="22" cy="148" rx="9" ry="5" fill="#94A3B8" />
            <ellipse cx="238" cy="148" rx="9" ry="5" fill="#94A3B8" />

            {/* 1. Front Bumper */}
            <path d="M 48 42 Q 130 14 212 42 L 204 62 Q 130 48 56 62 Z" {...getZoneProps('front_bumper')} />

            {/* 2. Front Left Fender */}
            <path d="M 32 62 L 56 62 L 66 138 L 32 138 Z" {...getZoneProps('front_left_fender')} />

            {/* 3. Front Right Fender */}
            <path d="M 204 62 L 228 62 L 228 138 L 194 138 Z" {...getZoneProps('front_right_fender')} />

            {/* 4. Front Hood */}
            <path d="M 60 62 Q 130 50 200 62 L 192 138 L 68 138 Z" {...getZoneProps('front_hood')} />

            {/* Windshield (decorative glass) */}
            <path d="M 68 140 L 192 140 L 180 176 L 80 176 Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />

            {/* 5. Front Left Door */}
            <path d="M 32 142 L 68 142 L 76 232 L 32 232 Z" {...getZoneProps('front_left_door')} />

            {/* 6. Front Right Door */}
            <path d="M 192 142 L 228 142 L 228 232 L 184 232 Z" {...getZoneProps('front_right_door')} />

            {/* 7. Roof */}
            <rect x="80" y="180" width="100" height="104" rx="10" {...getZoneProps('roof')} />

            {/* 8. Rear Left Door */}
            <path d="M 32 236 L 76 236 L 72 316 L 32 316 Z" {...getZoneProps('rear_left_door')} />

            {/* 9. Rear Right Door */}
            <path d="M 184 236 L 228 236 L 228 316 L 188 316 Z" {...getZoneProps('rear_right_door')} />

            {/* Rear Glass (decorative) */}
            <path d="M 80 288 L 180 288 L 192 320 L 68 320 Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />

            {/* 10. Rear Left Fender */}
            <path d="M 32 320 L 68 320 L 58 378 L 32 378 Z" {...getZoneProps('rear_left_fender')} />

            {/* 11. Rear Right Fender */}
            <path d="M 192 320 L 228 320 L 228 378 L 202 378 Z" {...getZoneProps('rear_right_fender')} />

            {/* 12. Trunk Lid */}
            <path d="M 70 322 L 190 322 L 198 378 Q 130 388 62 378 Z" {...getZoneProps('trunk_lid')} />

            {/* 13. Rear Bumper */}
            <path d="M 46 382 Q 130 396 214 382 L 206 406 Q 130 420 54 406 Z" {...getZoneProps('rear_bumper')} />

            {/* Direction Labels */}
            <text x="130" y="16" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">
              {lang === 'uz' ? 'OLD' : 'ПЕРЕД'}
            </text>
            <text x="130" y="434" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">
              {lang === 'uz' ? 'ORQA' : 'ЗАД'}
            </text>
          </svg>
        </div>

        {/* Part Selector & List */}
        <div className="md:col-span-7 space-y-3">
          {/* Active Part Action Card */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
            {selectedPart ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#0F172A]">{t.inspection.bodyParts[selectedPart]}</p>
                  {!readOnly && value[selectedPart] && (
                    <button
                      type="button"
                      onClick={() => setPartCondition(selectedPart, null)}
                      className="text-xs font-semibold text-slate-500 hover:text-red-600 cursor-pointer"
                    >
                      {t.inspection.clearPart}
                    </button>
                  )}
                </div>

                {readOnly ? (
                  <div>
                    {value[selectedPart] ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold ${
                          CONDITION_STYLES[value[selectedPart]!].badgeBg
                        } ${CONDITION_STYLES[value[selectedPart]!].badgeText}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${CONDITION_STYLES[value[selectedPart]!].dot}`} />
                        {t.inspection.partConditions[value[selectedPart]!]}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">{t.inspection.notSpecified}</span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {CONDITIONS_ORDER.map((cond) => {
                      const active = value[selectedPart] === cond;
                      return (
                        <button
                          key={cond}
                          type="button"
                          onClick={() => setPartCondition(selectedPart, active ? null : cond)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? `${CONDITION_STYLES[cond].badgeBg} ${CONDITION_STYLES[cond].badgeText} ring-2 ring-offset-1 ring-slate-900/20`
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${CONDITION_STYLES[cond].dot}`} />
                          {t.inspection.partConditions[cond]}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">{t.inspection.selectPartPrompt}</p>
            )}
          </div>

          {/* All 13 Parts Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {BODY_PART_KEYS.map((part) => {
              const cond = value[part];
              const active = selectedPart === part;
              return (
                <button
                  key={part}
                  type="button"
                  onClick={() => setSelectedPart(part)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0F172A] bg-slate-50'
                      : 'border-slate-200/80 bg-white hover:border-slate-300'
                  }`}
                >
                  <span className="font-semibold text-[#0F172A] truncate">{t.inspection.bodyParts[part]}</span>
                  {cond ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold shrink-0 ${CONDITION_STYLES[cond].badgeBg} ${CONDITION_STYLES[cond].badgeText}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${CONDITION_STYLES[cond].dot}`} />
                      {t.inspection.partConditions[cond]}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 shrink-0">{t.inspection.notSpecified}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
