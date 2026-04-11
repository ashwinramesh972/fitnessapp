import { useState, useEffect } from 'react';
import { progressApi } from '../../api/progressApi';
import WaterCard from './WaterCard';
import SleepCard from './SleepCard';
import SleepLogModal from './SleepLogModal';
import ErrorState from '../../components/common/ErrorState';
import { Flame, TrendingDown } from 'lucide-react';
import clsx from 'clsx';

const Dashboard = () => {
  const [data, setData]               = useState(null);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [showSleepModal, setShowSleepModal] = useState(false);

  const fetchDashboard = async () => {
    try {
      setError('');
      const result = await progressApi.getDashboard();
      setData(result);
    } catch (err) {
      console.error('Dashboard load failed', err);
      setError(err.response?.data?.error || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDashboard(); }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-full min-h-screen bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400 font-medium">Loading your day...</p>
      </div>
    </div>
  );

  // FIX: Use ErrorState component instead of blank screen
  if (error) return (
    <div className="flex items-center justify-center h-full min-h-screen bg-slate-50 p-6">
      <ErrorState message={error} onRetry={() => { setLoading(true); fetchDashboard(); }} />
    </div>
  );

  const isOnTrack = data?.status === 'on_track';

  return (
    <div className="flex flex-col w-full min-h-full bg-slate-50 p-4 pb-28 space-y-4">

      {/* Header */}
      <header className="flex justify-between items-center pt-2">
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">
            {data?.userName ? `Hey, ${data.userName.split(' ')[0]} 👋` : 'Dashboard'}
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-0.5">
            Week {data?.week} · Phase {data?.phase}
            {data?.planName ? ` · ${data.planName}` : ''}
          </p>
        </div>
        <div className={clsx(
          'px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest',
          isOnTrack
            ? 'bg-emerald-100 text-emerald-700'
            : 'bg-amber-100 text-amber-700'
        )}>
          {isOnTrack ? '✓ On Track' : '⚠ Over'}
        </div>
      </header>

      {/* Net Calorie Card */}
      <section className="bg-slate-900 rounded-3xl p-6 text-white relative overflow-hidden shadow-xl shadow-slate-200">
        <div className="relative z-10">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.18em] mb-1">
            Net Calorie Balance
          </p>
          <div className="flex items-baseline gap-1.5 mb-6">
            <span className="text-4xl font-black tabular-nums">
              {(data?.netBalance || 0).toFixed(0)}
            </span>
            <span className="text-base font-bold text-slate-400">kcal</span>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-5 border-t border-white/8">
            <CaloriePill label="TDEE"   value={(data?.tdee          || 0).toFixed(0)} sub="maintenance" color="text-slate-300" />
            <CaloriePill label="Eaten"  value={`+${(data?.caloriesIn     || 0).toFixed(0)}`} sub="consumed" color="text-emerald-400" />
            <CaloriePill label="Burned" value={`−${(data?.caloriesBurned || 0).toFixed(0)}`} sub="cardio" color="text-orange-400" />
          </div>
        </div>
        <Flame className="absolute -right-3 -bottom-3 w-32 h-32 text-white/4" />
      </section>

      {/* Water + Sleep */}
      <div className="grid grid-cols-2 gap-3">
        <WaterCard totalMl={data?.waterMl} onUpdate={fetchDashboard} />
        <SleepCard totalHours={data?.sleepHours} onLogClick={() => setShowSleepModal(true)} />
      </div>

      {/* Macros */}
      <section className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Daily Macros
          </h3>
          <span className="text-[10px] text-slate-400">
            {(data?.caloriesIn || 0).toFixed(0)} kcal eaten
          </span>
        </div>
        <div className="space-y-3.5">
          <MacroBar label="Protein" current={data?.protein} target={200} color="#3B82F6" />
          <MacroBar label="Carbs"   current={data?.carbs}   target={150} color="#F59E0B" />
          <MacroBar label="Fats"    current={data?.fat}     target={60}  color="#10B981" />
        </div>
      </section>

      {/* Weight snapshot */}
      {data?.lastWeight > 0 && (
        <section className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
            Weight
          </h3>
          <div className="flex items-end justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black text-slate-800">{data.lastWeight}</span>
              <span className="text-sm text-slate-400 font-medium">kg</span>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1 justify-end text-emerald-500">
                <TrendingDown className="w-3.5 h-3.5" />
                <span className="text-xs font-bold">
                  {data.targetWeight > 0
                    ? `${(data.lastWeight - data.targetWeight).toFixed(1)}kg to go`
                    : 'Tracking'}
                </span>
              </div>
              {data.lastWeightDate && (
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Last logged {new Date(data.lastWeightDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
              )}
            </div>
          </div>
          {data.targetWeight > 0 && (
            <div className="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(
                    ((data.currentWeight - data.lastWeight) /
                     Math.max(data.currentWeight - data.targetWeight, 1)) * 100,
                    100
                  )}%`,
                }}
              />
            </div>
          )}
        </section>
      )}

      {/* Sleep Modal */}
      {showSleepModal && (
        <SleepLogModal
          onClose={() => setShowSleepModal(false)}
          onSuccess={() => {
            setShowSleepModal(false);
            fetchDashboard();
          }}
        />
      )}
    </div>
  );
};

// ── Sub-components ──────────────────────────────────────────────────────────

const CaloriePill = ({ label, value, sub, color }) => (
  <div className="text-center">
    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">{label}</p>
    <p className={`text-sm font-black tabular-nums ${color}`}>{value}</p>
    <p className="text-[9px] text-slate-600 mt-0.5">{sub}</p>
  </div>
);

const MacroBar = ({ label, current, target, color }) => {
  const pct = Math.min(((current || 0) / target) * 100, 100);
  const val = (current || 0).toFixed(0);

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-baseline">
        <span className="text-xs font-bold text-slate-600">{label}</span>
        <span className="text-xs text-slate-400 tabular-nums">
          <span className="font-bold text-slate-700">{val}</span>/{target}g
        </span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};

export default Dashboard;