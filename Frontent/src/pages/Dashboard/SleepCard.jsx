// src/pages/Dashboard/SleepCard.jsx
import { useState, useEffect } from 'react';
import { sleepApi } from '../../api/metricsApi';
import { Moon, Play, StopCircle, Plus } from 'lucide-react';

const GOAL_HOURS = 8;

const getQuality = (hours) => {
  if (!hours) return { label: 'No data', color: 'text-slate-300' };
  if (hours >= 7.5) return { label: 'Well rested', color: 'text-emerald-500' };
  if (hours >= 6)   return { label: 'Adequate',    color: 'text-amber-500'   };
  return              { label: 'Rest more',   color: 'text-red-400'    };
};

const SleepCard = ({ totalHours, activeSession, onLogClick, onRefresh }) => {
  const [tapping, setTapping]             = useState(false);
  const [elapsedHours, setElapsedHours]   = useState(activeSession?.elapsed_hours || 0);

  // Tick the elapsed timer every minute while session is active
  useEffect(() => {
    if (!activeSession) { setElapsedHours(0); return; }
    setElapsedHours(activeSession.elapsed_hours || 0);
    const t = setInterval(() => {
      setElapsedHours(h => +(h + 1 / 60).toFixed(2));
    }, 60000);
    return () => clearInterval(t);
  }, [activeSession]);

  const handleStart = async () => {
    setTapping(true);
    try {
      await sleepApi.startSleep();
      onRefresh?.();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to start sleep session.');
    } finally {
      setTapping(false);
    }
  };

  const handleEnd = async () => {
    setTapping(true);
    try {
      await sleepApi.endSleep();
      onRefresh?.();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to end sleep session.');
    } finally {
      setTapping(false);
    }
  };

  const pct     = Math.min(((totalHours || 0) / GOAL_HOURS) * 100, 100);
  const quality = getQuality(totalHours);

  const R    = 28;
  const circ = 2 * Math.PI * R;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col gap-4">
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

      {/* Active session state */}
      {activeSession ? (
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center animate-pulse">
            <Moon className="w-6 h-6 text-purple-600" />
          </div>
          <p className="text-xs font-bold text-purple-700">Sleeping...</p>
          <p className="text-[10px] text-slate-400">
            {activeSession.from_time} → now ({elapsedHours.toFixed(1)}h)
          </p>
          <button
            onClick={handleEnd}
            disabled={tapping}
            className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-60"
          >
            {tapping
              ? <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              : <><StopCircle className="w-3.5 h-3.5" /> I'm awake</>}
          </button>
        </div>
      ) : (
        <>
          {/* Progress ring */}
          <div className="flex justify-between items-center">
            <div>
              <p className="text-2xl font-black text-slate-800 leading-none">
                {totalHours || 0}<span className="text-sm font-semibold text-slate-300 ml-1">hrs</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">of {GOAL_HOURS}h goal</p>
            </div>
            <div className="relative w-14 h-14">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 70 70">
                <circle cx="35" cy="35" r={R} fill="none" stroke="#F5F3FF" strokeWidth="6" />
                <circle
                  cx="35" cy="35" r={R} fill="none"
                  stroke="#A855F7" strokeWidth="6"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-purple-600">
                {Math.round(pct)}%
              </span>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            {/* Tap to start */}
            <button
              onClick={handleStart}
              disabled={tapping}
              className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-60"
            >
              <Play className="w-3 h-3" /> Sleep now
            </button>
            {/* Manual log */}
            <button
              onClick={onLogClick}
              className="flex-1 py-2.5 bg-slate-50 hover:bg-purple-50 rounded-xl text-xs font-bold text-purple-600 transition-all active:scale-95 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3 h-3" /> Manual
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default SleepCard;