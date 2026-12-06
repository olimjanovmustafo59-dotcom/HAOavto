import { useEffect, useState } from 'react';
import { CAR_COLORS } from '../constants/uzbekistan';
import { resolveApiUrl } from '../services/apiClient';

interface VehicleImageProps {
  src?: string;
  alt: string;
  categorySlug?: string;
  bodyType?: string;
  color?: string;
  brand?: string;
  model?: string;
  className?: string;
}

export function VehicleImage({
  src,
  alt,
  categorySlug = 'passenger',
  bodyType = 'sedan',
  color = 'white',
  brand = '',
  model = '',
  className = '',
}: VehicleImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={resolveApiUrl(src)}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const paintHex =
    categorySlug === 'special' && color === 'silver'
      ? '#FACC15'
      : CAR_COLORS.find((c) => c.key === color)?.hex ?? '#E2E8F0';
  const isDarkPaint = color === 'black' || color === 'blue' || color === 'brown' || color === 'green';
  const strokeColor = isDarkPaint ? '#94A3B8' : '#1E293B';

  const isSpecial =
    categorySlug === 'special' ||
    ['excavator', 'bulldozer', 'crane', 'tractor', 'loader', 'road_roller', 'grader', 'forklift', 'concrete_mixer'].includes(bodyType);
  const isMoto =
    categorySlug === 'moto' ||
    ['scooter', 'motorcycle', 'electric_scooter', 'moped', 'atv', 'quad_bike', 'electric_motorcycle'].includes(bodyType);
  const isTruck =
    categorySlug === 'trucks' ||
    ['heavy_truck', 'cargo_truck', 'tractor_unit', 'refrigerated', 'flatbed', 'dump_truck', 'tank_truck'].includes(bodyType);
  const isBus =
    categorySlug === 'buses' || ['city_bus', 'tourist_bus', 'minibus', 'passenger_van'].includes(bodyType);
  const isSuv = ['suv', 'crossover', 'minivan'].includes(bodyType);
  const isHatch = ['hatchback', 'electric_car'].includes(bodyType);

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200/80 select-none ${className}`}
      role="img"
      aria-label={alt}
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, #CBD5E1 1px, transparent 1px), linear-gradient(to bottom, #CBD5E1 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <svg viewBox="0 0 320 140" className="relative z-10 w-4/5 max-w-[260px] drop-shadow-sm">
        <ellipse cx="160" cy="118" rx="124" ry="8" fill="#0F172A" fillOpacity="0.12" />

        {isSpecial ? (
          <g>
            {/* Heavy Excavator / Machinery Silhouette */}
            <rect x="64" y="96" width="128" height="22" rx="11" fill="#1E293B" />
            <circle cx="80" cy="107" r="7" fill="#94A3B8" />
            <circle cx="128" cy="107" r="7" fill="#94A3B8" />
            <circle cx="176" cy="107" r="7" fill="#94A3B8" />
            <rect x="68" y="68" width="96" height="26" rx="4" fill={paintHex} stroke={strokeColor} strokeWidth="2.5" />
            <path d="M104 68 L112 38 L152 38 L160 68 Z" fill={paintHex} stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round" />
            <rect x="116" y="43" width="32" height="20" rx="2" fill="#0F172A" fillOpacity="0.82" />
            {/* Boom & Bucket */}
            <path d="M162 76 L216 26 L254 58 L244 82" fill="none" stroke={strokeColor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M162 76 L216 26 L254 58" fill="none" stroke={paintHex} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M236 82 L262 84 L256 106 L232 98 Z" fill="#334155" stroke="#0F172A" strokeWidth="2" />
          </g>
        ) : isMoto ? (
          <g>
            {/* Motorcycle / Scooter Silhouette */}
            <circle cx="88" cy="94" r="22" fill="#0F172A" />
            <circle cx="88" cy="94" r="13" fill="#CBD5E1" />
            <circle cx="228" cy="94" r="22" fill="#0F172A" />
            <circle cx="228" cy="94" r="13" fill="#CBD5E1" />
            <path
              d="M88 94 L126 66 L186 58 L206 38 L228 94 M114 68 L164 68 L188 86 L124 86 Z"
              fill={paintHex}
              stroke={strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M196 36 L218 32" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
            <path d="M126 58 Q154 62 174 54" fill="none" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
            <circle cx="212" cy="52" r="5" fill="#3B82F6" />
          </g>
        ) : isTruck ? (
          <g>
            {/* Heavy Truck / Tractor Unit Silhouette */}
            <rect x="38" y="34" width="166" height="60" rx="4" fill="#F8FAFC" stroke={strokeColor} strokeWidth="2.5" />
            <path
              d="M210 94 L210 42 Q210 34 222 34 L264 34 Q276 34 282 54 L288 76 L288 94 Z"
              fill={paintHex}
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M236 42 L266 42 L274 62 L236 62 Z" fill="#0F172A" fillOpacity="0.85" />
            <rect x="38" y="92" width="248" height="8" fill="#334155" />
            {[74, 120, 250].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="100" r="18" fill="#0F172A" />
                <circle cx={cx} cy="100" r="10" fill="#CBD5E1" />
                <circle cx={cx} cy="100" r="4" fill="#1E293B" />
              </g>
            ))}
          </g>
        ) : isBus ? (
          <g>
            {/* Bus / Minibus Silhouette */}
            <path
              d="M34 96 L34 40 Q34 28 50 28 L270 28 Q286 28 288 46 L290 96 L262 96 A20 20 0 0 0 222 96 L98 96 A20 20 0 0 0 58 96 Z"
              fill={paintHex}
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect x="46" y="36" width="232" height="28" rx="4" fill="#0F172A" fillOpacity="0.85" />
            <line x1="94" y1="36" x2="94" y2="64" stroke={paintHex} strokeWidth="3" />
            <line x1="142" y1="36" x2="142" y2="64" stroke={paintHex} strokeWidth="3" />
            <line x1="190" y1="36" x2="190" y2="64" stroke={paintHex} strokeWidth="3" />
            <line x1="238" y1="36" x2="238" y2="64" stroke={paintHex} strokeWidth="3" />
            {[78, 242].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="98" r="18" fill="#0F172A" />
                <circle cx={cx} cy="98" r="10" fill="#CBD5E1" />
              </g>
            ))}
          </g>
        ) : (
          <g>
            {/* Passenger / EV Silhouette */}
            {isSuv ? (
              <path
                d="M36 96 L36 74 Q38 64 52 60 L90 54 L118 32 Q126 26 142 26 L236 26 Q254 26 264 42 L276 62 L286 68 Q292 72 292 84 L292 96 L264 96 A22 22 0 0 0 220 96 L104 96 A22 22 0 0 0 60 96 Z"
                fill={paintHex}
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            ) : isHatch ? (
              <path
                d="M42 96 L42 78 Q44 66 58 62 L94 56 L122 36 Q132 30 148 30 L216 30 Q238 30 256 54 L274 66 Q284 72 284 84 L284 96 L258 96 A21 21 0 0 0 216 96 L106 96 A21 21 0 0 0 64 96 Z"
                fill={paintHex}
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            ) : (
              <path
                d="M30 96 L32 76 Q36 66 56 62 L100 56 L132 34 Q142 28 162 28 L216 28 Q236 28 256 50 L282 62 Q294 68 294 82 L294 96 L264 96 A21 21 0 0 0 222 96 L104 96 A21 21 0 0 0 62 96 Z"
                fill={paintHex}
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            )}

            {isSuv ? (
              <path
                d="M100 56 L124 35 Q130 32 144 32 L232 32 Q245 32 252 44 L262 58 Z"
                fill="#0F172A"
                fillOpacity="0.82"
              />
            ) : (
              <path
                d="M110 56 L136 36 Q144 33 162 33 L212 33 Q226 33 238 48 L244 56 Z"
                fill="#0F172A"
                fillOpacity="0.82"
              />
            )}

            <line x1="176" y1="32" x2="176" y2="56" stroke={paintHex} strokeWidth="4" />

            <g>
              <circle cx="83" cy="96" r="20" fill="#0F172A" />
              <circle cx="83" cy="96" r="12" fill="#CBD5E1" />
              <circle cx="83" cy="96" r="5" fill="#1E293B" />
            </g>
            <g>
              <circle cx="242" cy="96" r="20" fill="#0F172A" />
              <circle cx="242" cy="96" r="12" fill="#CBD5E1" />
              <circle cx="242" cy="96" r="5" fill="#1E293B" />
            </g>

            <path
              d="M274 66 L290 70 L286 76 L272 72 Z"
              fill={categorySlug === 'electric' ? '#06B6D4' : '#3B82F6'}
              fillOpacity="0.9"
            />
          </g>
        )}
      </svg>

      {(brand || model) && (
        <div className="relative z-10 mt-1 text-center px-3">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 truncate max-w-[220px]">
            {brand} {model}
          </p>
        </div>
      )}
    </div>
  );
}
