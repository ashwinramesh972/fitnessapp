// src/pages/Stats/tabs/BodyTab.jsx
import { useMemo, useState } from 'react';
import { fmtDate } from '../../../api/statsApi';
import { progressApi } from '../../../api/progressApi';
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine,
} from 'recharts';
import {
  TrendingDown, TrendingUp, Minus, Target,
  Scale, Plus, CheckCircle2, AlertCircle,
} from 'lucide-react';

const BodyTab = ({ data, onRefresh }) => {
  const { weight } = data;

  const logs      = weight?.logs          || [];
  const startWt   = weight?.start_weight  || 0;
  const targetWt  = weight?.target_weight || 0;

  const currentWt  = logs.length ? logs[logs.length - 1].weight : startWt;
  const weightLost = startWt - currentWt;
  const toGoal     = Math.max(0, currentWt - targetWt);

  // ── Weight logging state ───────────────────────────────────────────────────
  const [showLogForm, setShowLogForm] = useState(false);
  const [inputWt,     setInputWt]     = useState('');
  const [logging,     setLogging]     = useState(false);
  const [feedback,    setFeedback]    = useState(null); // { type, msg }

  const handleLogWeight = async () => {
    const w = parseFloat(inputWt);
    if (!w || w <= 0 || w > 300) {
      setFeedback({ type: 'error', msg: 'Enter a valid weight (e.g. 83.5)' });
      return;
    }
    setLogging(true);
    setFeedback(null);
    try {
      await progressApi.logWeight(w);
      setFeedback({ type: 'success', msg: `${w} kg logged! TDEE recalculated.` });
      setInputWt('');
      setShowLogForm(false);
      // Refresh parent data after a short pause so server has committed
      setTimeout(() => onRefresh?.(), 600);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to log weight.';
      setFeedback({ type: 'error', msg });
    } finally {
      setLogging(false);
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  // ── Derived stats ──────────────────────────────────────────────────────────
  const weeklyChanges = useMemo(() => {
    if (logs.length < 2) return [];
    return logs.slice(1).map((log, i) => ({
      week:   `W${log.week_number}`,
      weight: log.weight,
      change: +(log.weight - logs[i].weight).toFixed(1),
      date:   log.date,
    }));
  }, [logs]);

  const avgWeeklyLoss = useMemo(() => {
    const losses = weeklyChanges.filter(w => w.change < 0).map(w => Math.abs(w.change));
    return losses.length ? (losses.reduce((a, b) => a + b, 0) / losses.length).toFixed(2) : 0;
  }, [weeklyChanges]);

  const weeksToGoal = avgWeeklyLoss > 0
    ? Math.ceil(toGoal / parseFloat(avgWeeklyLoss))
    : null;

  const lineData = useMemo(() => logs.map(log => ({
    week:   `W${log.week_number}`,
    weight: log.weight,
    date:   fmtDate(log.date),
  })), [logs]);

  const trend = weightLost > 0 ? 'down' : weightLost < 0 ? 'up' : 'flat';

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className="bg-slate-900 text-white rounded-2xl px-3 py-2.5 text-xs shadow-xl">
        <p className="font-bold text-slate-300">{d.date}</p>
        <p className="text-lg font-black mt-0.5">
          {d.weight} <span className="text-sm font-normal text-slate-400">kg</span>
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-5">

      {/* ── Feedback banner ── */}
      {feedback && (
        <div className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-sm font-medium ${
          feedback.type === 'success'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
            : 'bg-red-50 text-red-600 border border-red-100'
        }`}>
          {feedback.type === 'success'
            ? <CheckCircle2 className="w-4 h-4 shrink-0" />
            : <AlertCircle  className="w-4 h-4 shrink-0" />}
          {feedback.msg}
        </div>
      )}

      {/* ── Log Weight Card ── */}
      <section>
        <div className="flex items-center justify-between mb-2 ml-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Log Weigh-in
          </p>
          <button
            onClick={() => setShowLogForm(v => !v)}
            className={`flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full transition-all ${
              showLogForm
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            <Plus className="w-3 h-3" />
            {showLogForm ? 'Cancel' : 'New Entry'}
          </button>
        </div>

        {showLogForm && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-0.5">
                Current Weight (kg)
              </label>
              <div className="flex gap-3">
                <input
                  type="number"
                  step="0.1"
                  min="30"
                  max="300"
                  autoFocus
                  placeholder="e.g. 83.5"
                  value={inputWt}
                  onChange={e => setInputWt(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleLogWeight()}
                  className="flex-1 px-4 py-3.5 bg-slate-50 rounded-2xl text-xl font-black text-slate-800 border border-slate-200 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100 transition-all"
                />
                <button
                  onClick={handleLogWeight}
                  disabled={logging}
                  className="px-5 py-3.5 bg-slate-900 hover:bg-slate-700 text-white rounded-2xl font-bold text-sm shadow-md flex items-center gap-2 active:scale-95 transition-all disabled:opacity-60"
                >
                  {logging
                    ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    : <><Scale className="w-4 h-4" /> Log</>}
                </button>
              </div>
              {/* Quick pick buttons */}
              {currentWt > 0 && (
                <div className="flex gap-2 mt-3">
                  {[-0.5, -0.3, -0.1, +0.1, +0.3].map(delta => {
                    const val = (currentWt + delta).toFixed(1);
                    return (
                      <button
                        key={delta}
                        onClick={() => setInputWt(val)}
                        className={`flex-1 py-1.5 text-[10px] font-bold rounded-xl transition-all ${
                          parseFloat(inputWt) === parseFloat(val)
                            ? 'bg-slate-800 text-white'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {delta > 0 ? '+' : ''}{delta}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <p className="text-[10px] text-slate-400 text-center">
              Logging weight recalculates your TDEE automatically.
            </p>
          </div>
        )}
      </section>

      {/* ── Hero weight card ── */}
      <div className="bg-slate-900 rounded-3xl p-6 text-white">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
              Current Weight
            </p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-5xl font-black tabular-nums">{currentWt || '—'}</span>
              <span className="text-xl font-bold text-slate-400">kg</span>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold ${
            trend === 'down' ? 'bg-emerald-500/20 text-emerald-400' :
            trend === 'up'   ? 'bg-red-500/20    text-red-400'      :
                               'bg-slate-500/20  text-slate-400'
          }`}>
            {trend === 'down' ? <TrendingDown className="w-4 h-4" /> :
             trend === 'up'   ? <TrendingUp   className="w-4 h-4" /> :
                                <Minus        className="w-4 h-4" />}
            {Math.abs(weightLost).toFixed(1)}kg
          </div>
        </div>

        {startWt > 0 && targetWt > 0 && (
          <div>
            <div className="flex justify-between text-[10px] text-slate-500 mb-2">
              <span>Start {startWt}kg</span>
              <span className="flex items-center gap-1">
                <Target className="w-3 h-3" /> {targetWt}kg
              </span>
            </div>
            <div className="h-2.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-1000"
                style={{
                  width: `${Math.min(
                    Math.max(((startWt - currentWt) / Math.max(startWt - targetWt, 1)) * 100, 0),
                    100
                  )}%`,
                }}
              />
            </div>
            <div className="flex justify-between mt-1.5 text-[10px] text-slate-500">
              <span>{weightLost > 0 ? `${weightLost.toFixed(1)}kg lost` : 'No loss yet'}</span>
              <span>{toGoal.toFixed(1)}kg to go</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 gap-3">
        <MiniStat label="Lost Total"  value={weightLost > 0 ? `${weightLost.toFixed(1)}kg` : '—'} color="text-emerald-600" bg="bg-emerald-50" />
        <MiniStat label="Avg/Week"    value={avgWeeklyLoss > 0 ? `${avgWeeklyLoss}kg` : '—'}      color="text-blue-600"    bg="bg-blue-50"    />
        <MiniStat label="Weeks Left"  value={weeksToGoal ? `~${weeksToGoal}w` : '—'}              color="text-slate-700"   bg="bg-slate-100"  />
      </div>

      {/* ── Weight chart ── */}
      {lineData.length > 0 ? (
        <section>
          <SectionLabel text="Weight Over Time" />
          <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={lineData} margin={{ top: 8, right: 8, left: -28, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 600 }}
                  axisLine={false} tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                  axisLine={false} tickLine={false}
                />
                {targetWt > 0 && (
                  <ReferenceLine
                    y={targetWt}
                    stroke="#10B981"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{ value: `Goal ${targetWt}kg`, position: 'right', fontSize: 9, fill: '#10B981' }}
                  />
                )}
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#1E293B"
                  strokeWidth={2.5}
                  dot={{ fill: '#1E293B', r: 4, strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#1E293B' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      ) : (
        <EmptyState icon="⚖️" text="No weight logs yet — use the form above to log your first weigh-in" />
      )}

      {/* ── Weekly change log ── */}
      {weeklyChanges.length > 0 && (
        <section>
          <SectionLabel text="Week by Week" />
          <div className="space-y-2">
            {[...weeklyChanges].reverse().map((wk, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black ${
                    wk.change < 0 ? 'bg-emerald-100 text-emerald-700' :
                    wk.change > 0 ? 'bg-red-100    text-red-600'      :
                                    'bg-slate-100  text-slate-600'
                  }`}>
                    {wk.week}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{wk.weight} kg</p>
                    <p className="text-[10px] text-slate-400">{fmtDate(wk.date)}</p>
                  </div>
                </div>
                <div className={`flex items-center gap-1 text-sm font-black ${
                  wk.change < 0 ? 'text-emerald-600' :
                  wk.change > 0 ? 'text-red-500'     :
                                  'text-slate-400'
                }`}>
                  {wk.change < 0 ? <TrendingDown className="w-4 h-4" /> :
                   wk.change > 0 ? <TrendingUp   className="w-4 h-4" /> :
                                   <Minus        className="w-4 h-4" />}
                  {wk.change > 0 ? '+' : ''}{wk.change} kg
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
};

const SectionLabel = ({ text }) => (
  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">{text}</p>
);

const MiniStat = ({ label, value, color, bg }) => (
  <div className={`${bg} rounded-2xl p-3.5 text-center`}>
    <p className={`text-lg font-black ${color}`}>{value}</p>
    <p className="text-[9px] text-slate-400 font-medium mt-0.5 uppercase">{label}</p>
  </div>
);

const EmptyState = ({ icon, text }) => (
  <div className="bg-white rounded-2xl p-10 text-center border border-slate-100">
    <p className="text-3xl mb-2">{icon}</p>
    <p className="text-sm text-slate-400 font-medium">{text}</p>
  </div>
);

export default BodyTab;