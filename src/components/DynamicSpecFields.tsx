import { CategorySpec } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';

interface DynamicSpecFieldsProps {
  specs: CategorySpec[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  mode: 'form' | 'filter';
}

export function DynamicSpecFields({ specs, values, onChange, mode }: DynamicSpecFieldsProps) {
  const { lang } = useApp();
  const t = useTranslations(lang);

  if (mode === 'filter') {
    const filterable = specs.filter((s) => s.is_filterable === 1);
    if (filterable.length === 0) return null;

    return (
      <div className="space-y-4 pt-3 border-t border-slate-100">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-800">{t.catalog.techSpecsFilter}</p>
        {filterable.map((spec) => {
          const label = lang === 'uz' ? spec.label_uz : spec.label_ru;
          const unit = lang === 'uz' ? spec.unit_uz : spec.unit_ru;

          if (spec.field_type === 'select') {
            return (
              <div key={spec.id}>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</label>
                <select
                  value={values[spec.field_key] || ''}
                  onChange={(e) => onChange(spec.field_key, e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600"
                >
                  <option value="">{t.catalog.all}</option>
                  {spec.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {lang === 'uz' ? opt.label_uz : opt.label_ru}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          if (spec.field_type === 'number') {
            return (
              <div key={spec.id}>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {label} {unit ? `(${unit})` : ''}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={values[`${spec.field_key}_min`] || ''}
                    onChange={(e) => onChange(`${spec.field_key}_min`, e.target.value)}
                    placeholder={lang === 'uz' ? 'Dan' : 'От'}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={values[`${spec.field_key}_max`] || ''}
                    onChange={(e) => onChange(`${spec.field_key}_max`, e.target.value)}
                    placeholder={lang === 'uz' ? 'Gacha' : 'До'}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            );
          }

          return (
            <div key={spec.id}>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {label} {unit ? `(${unit})` : ''}
              </label>
              <input
                type="text"
                value={values[spec.field_key] || ''}
                onChange={(e) => onChange(spec.field_key, e.target.value)}
                placeholder={label}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          );
        })}
      </div>
    );
  }

  // Publish / Edit Form mode
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      {specs.map((spec) => {
        const label = lang === 'uz' ? spec.label_uz : spec.label_ru;
        const unit = lang === 'uz' ? spec.unit_uz : spec.unit_ru;
        const val = values[spec.field_key] ?? '';

        return (
          <div key={spec.id}>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {label}
              {unit ? ` (${unit})` : ''}
              {spec.is_required === 1 && <span className="text-red-600 ml-0.5">*</span>}
            </label>

            {spec.field_type === 'select' ? (
              <select
                value={val}
                onChange={(e) => onChange(spec.field_key, e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-blue-600"
              >
                <option value="">{lang === 'uz' ? 'Tanlang...' : 'Выберите...'}</option>
                {spec.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {lang === 'uz' ? opt.label_uz : opt.label_ru}
                  </option>
                ))}
              </select>
            ) : spec.field_type === 'number' ? (
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={val}
                  onChange={(e) => onChange(spec.field_key, e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                />
                {unit && (
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
                    {unit}
                  </span>
                )}
              </div>
            ) : (
              <input
                type="text"
                value={val}
                onChange={(e) => onChange(spec.field_key, e.target.value)}
                placeholder={unit ? `... ${unit}` : label}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
