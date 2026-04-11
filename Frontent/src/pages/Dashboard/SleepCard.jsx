import { Moon, Plus } from 'lucide-react';

const GOAL_HOURS = 8;

// Recovery quality label
const getQuality = (hours) => {
  if (!hours) return { label: 'No data', color: 'text-slate-300' };
  if (hours >= 7.5) return { label: 'Well rested', color: 'text-emerald-500' };
  if (hours >= 6)   return { label: 'Adequate',    color: 'text-amber-500'   };
  return              { label: 'Rest more',   color: 'text-red-400'    };
};

const SleepCard = ({ totalHours, onLogClick }) => {
  const pct = Math.min(((totalHours || 0) / GOAL_HOURS) * 100, 100);
  const quality = getQuality(totalHours);

  // Arc (half-circle) using SVG path
  const R = 36;
  const cx = 56, cy = 52;
  // Arc from left to right (bottom half hidden)
  const arcLength = Math.PI * R; // half circle circumference
  const filled = (pct / 100) * arcLength;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-purple-50 rounded-xl flex items-center justify-center">
            <Moon className="w-4 h-4 text-purple-500" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sleep</span>
        </div>
        <span className={`text-[10px] font-bold ${quality.color}`}>{quality.label}</span>
      </div>

      {/* Arc gauge */}
      <div className="flex justify-center">
        <svg width="112" height="60" viewBox="0 0 112 60">
          {/* Track */}
          <path
            d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
            fill="none" stroke="#F1F5F9" strokeWidth="8" strokeLinecap="round"
          />
          {/* Fill — use strokeDasharray trick on the half-circle path */}
          <path
            d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
            fill="none" stroke="#A855F7" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${filled} ${arcLength}`}
            className="transition-all duration-700"
          />
          {/* Center text */}
          <text x={cx} y={cy - 4} textAnchor="middle" className="text-slate-800"
            fontSize="16" fontWeight="800" fill="#1E293B"
          >
            {totalHours || 0}
          </text>
          <text x={cx} y={cy + 10} textAnchor="middle"
            fontSize="9" fontWeight="600" fill="#94A3B8"
          >
            hrs
          </text>
        </svg>
      </div>

      {/* Goal bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase">
          <span>0h</span>
          <span>Goal {GOAL_HOURS}h</span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-purple-400 rounded-full transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Log button */}
      <button
        onClick={onLogClick}
        className="w-full py-2.5 bg-slate-50 hover:bg-purple-600 hover:text-white rounded-xl text-xs font-bold text-purple-600 transition-all active:scale-95 flex items-center justify-center gap-1.5"
      >
        <Plus className="w-3.5 h-3.5" />
        Log Sleep
      </button>
    </div>
  );
};

export default SleepCard;