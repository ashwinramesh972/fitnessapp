import { useState } from 'react';
import { waterApi } from '../../api/metricsApi';
import { Droplets, Undo2 } from 'lucide-react';

const GOAL_ML = 3000;
const QUICK_AMOUNTS = [250, 500, 750];

const WaterCard = ({ totalMl, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [activeAmount, setActiveAmount] = useState(null);
  const [lastEntry, setLastEntry] = useState(null); // { id, ml } of the last tap, for undo

  const pct = Math.min(((totalMl || 0) / GOAL_ML) * 100, 100);
  const totalL = ((totalMl || 0) / 1000).toFixed(1);

  // SVG progress ring
  const R = 28;
  const circ = 2 * Math.PI * R;
  const offset = circ - (pct / 100) * circ;

  const handleAdd = async (ml) => {
    setLoading(true);
    setActiveAmount(ml);
    try {
      const res = await waterApi.log(ml);
      setLastEntry({ id: res.log_id, ml });
      onUpdate();
    } catch (err) {
      console.error('Water log failed:', err);
    } finally {
      setLoading(false);
      setActiveAmount(null);
    }
  };

  const handleUndo = async () => {
    if (!lastEntry) return;
    setLoading(true);
    try {
      await waterApi.remove(lastEntry.id);
      setLastEntry(null);
      onUpdate();
    } catch (err) {
      console.error('Water undo failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-50 rounded-xl flex items-center justify-center">
            <Droplets className="w-4 h-4 text-blue-500" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Water</span>
        </div>

        {/* Progress ring */}
        <div className="relative w-14 h-14">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 70 70">
            <circle cx="35" cy="35" r={R} fill="none" stroke="#EFF6FF" strokeWidth="6" />
            <circle
              cx="35" cy="35" r={R} fill="none"
              stroke="#3B82F6" strokeWidth="6"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-700"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-blue-600">
            {Math.round(pct)}%
          </span>
        </div>
      </div>

      {/* Amount display */}
      <div>
        <p className="text-2xl font-black text-slate-800 leading-none">
          {totalL}<span className="text-sm font-semibold text-slate-300 ml-1">L</span>
        </p>
        <p className="text-[10px] text-slate-400 mt-0.5">of {(GOAL_ML / 1000).toFixed(1)}L goal</p>
      </div>

      {/* Quick-add buttons */}
      <div className="grid grid-cols-3 gap-1.5">
        {QUICK_AMOUNTS.map((ml) => (
          <button
            key={ml}
            onClick={() => handleAdd(ml)}
            disabled={loading}
            className={`py-2 rounded-xl text-[11px] font-bold transition-all active:scale-95 disabled:opacity-50 ${
              activeAmount === ml
                ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                : 'bg-slate-50 text-blue-600 hover:bg-blue-600 hover:text-white'
            }`}
          >
            {loading && activeAmount === ml ? (
              <span className="inline-block w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              `+${ml}`
            )}
          </button>
        ))}
      </div>

      {lastEntry && (
        <button
          onClick={handleUndo}
          disabled={loading}
          className="-mt-2 flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-blue-600 disabled:opacity-50"
        >
          <Undo2 className="w-3 h-3" /> Undo +{lastEntry.ml} ml
        </button>
      )}
    </div>
  );
};

export default WaterCard;