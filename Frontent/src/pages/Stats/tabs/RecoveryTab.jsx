// src/pages/Stats/tabs/RecoveryTab.jsx
import { useMemo, useState } from 'react';
import { lastNDays, fmtDate, fmtDay, avg, groupByWeek } from '../../../api/statsApi';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell, AreaChart, Area,
  CartesianGrid,
} from 'recharts';
import { Moon, Flame, Zap, Heart } from 'lucide-react';

const SLEEP_GOAL = 7.5;

const RecoveryTab = ({ data }) => {
  const { sleep, cardio, notes } = data;
  const [sleepRange, setSleepRange] = useState(14);

  const sleepLogs  = Array.isArray(sleep)  ? sleep  : [];
  const cardioLogs = Array.isArray(cardio) ? cardio : [];
  const noteLogs   = notes?.notes          || [];

  // ── Sleep aggregated by date (sum main + naps) ────────────────────────────
  const sleepByDate = useMemo(() => {
    const map = {};
    sleepLogs.forEach(s => {
      if (!map[s.date]) map[s.date] = { main: 0, nap: 0 };
      if (s.sleep_type === 'nap') map[s.date].nap  += (s.duration_hours || 0);
      else                        map[s.date].main += (s.duration_hours || 0);
    });
    return map;
  }, [sleepLogs]);

  // ── Sleep chart data (last N days) ────────────────────────────────────────
  const sleepChartData = useMemo(() => {
    const days = lastNDays(sleepRange);
    return days.map(d => ({
      date:  fmtDay(d),
      main:  +(sleepByDate[d]?.main || 0).toFixed(1),
      nap:   +(sleepByDate[d]?.nap  || 0).toFixed(1),
      total: +((sleepByDate[d]?.main || 0) + (sleepByDate[d]?.nap || 0)).toFixed(1),
      goal:  SLEEP_GOAL,
    }));
  }, [sleepByDate, sleepRange]);

  // ── Sleep stats ───────────────────────────────────────────────────────────
  const allTotals      = Object.values(sleepByDate).map(d => d.main + d.nap);
  const avgSleep       = avg(allTotals);
  const daysAboveGoal  = allTotals.filter(h => h >= SLEEP_GOAL).length;
  const longestSleep   = allTotals.length ? Math.max(...allTotals) : 0;

  // ── Cardio by date ────────────────────────────────────────────────────────
  const cardioByDate = useMemo(() => {
    const map = {};
    cardioLogs.forEach(c => {
      if (!map[c.date]) map[c.date] = { kcal: 0, minutes: 0, sessions: 0 };
      map[c.date].kcal     += (c.calories_burned  || 0);
      map[c.date].minutes  += (c.duration_minutes || 0);
      map[c.date].sessions += 1;
    });
    return map;
  }, [cardioLogs]);

  const cardioChartData = useMemo(() => {
    const days = lastNDays(14);
    return days.map(d => ({
      date:  fmtDay(d),
      kcal:  Math.round(cardioByDate[d]?.kcal    || 0),
      mins:  cardioByDate[d]?.minutes             || 0,
    }));
  }, [cardioByDate]);

  // ── Cardio stats ──────────────────────────────────────────────────────────
  const totalCardioKcal = cardioLogs.reduce((s, c) => s + (c.calories_burned || 0), 0);
  const totalCardioMins = cardioLogs.reduce((s, c) => s + (c.duration_minutes || 0), 0);
  const avgCardioKcal   = cardioLogs.length
    ? Math.round(totalCardioKcal / cardioLogs.length)
    : 0;

  // ── Activity breakdown ────────────────────────────────────────────────────
  const activityBreakdown = useMemo(() => {
    const map = {};
    cardioLogs.forEach(c => {
      if (!map[c.activity_type]) map[c.activity_type] = { count: 0, kcal: 0 };
      map[c.activity_type].count += 1;
      map[c.activity_type].kcal += (c.calories_burned || 0);
    });
    return Object.entries(map)
      .sort(([,a],[,b]) => b.kcal - a.kcal)
      .map(([type, d]) => ({ type, ...d, kcal: Math.round(d.kcal) }));
  }, [cardioLogs]);

  // ── Mood from journal ─────────────────────────────────────────────────────
  const moodData = useMemo(() => {
    const moodMap  = { great: 4, good: 3, okay: 2, bad: 1 };
    const moodColor = { great: '#10B981', good: '#3B82F6', okay: '#F59E0B', bad: '#EF4444' };
    return noteLogs.slice(-14).reverse().map(n => ({
      date:  fmtDay(n.date),
      score: moodMap[n.mood] || 0,
      mood:  n.mood,
      color: moodColor[n.mood] || '#94A3B8',
    }));
  }, [noteLogs]);

  const moodCounts = useMemo(() => {
    const c = { great: 0, good: 0, okay: 0, bad: 0 };
    noteLogs.forEach(n => { if (n.mood && c[n.mood] !== undefined) c[n.mood]++; });
    return c;
  }, [noteLogs]);

  const dominantMood = Object.entries(moodCounts).sort(([,a],[,b]) => b-a)[0]?.[0];

  const activityEmojis = { walk: '🚶', jog: '🏃', run: '💨', cricket: '🏏', cycling: '🚴', other: '⚡' };

  return (
    <div className="space-y-5">

      {/* ── Sleep summary chips ── */}
      <div className="grid grid-cols-3 gap-3">
        <StatChip label="Avg Sleep" value={`${avgSleep.toFixed(1)}h`} color="bg-purple-600 text-white" />
        <StatChip label="Goal Days" value={`${daysAboveGoal}d`}       color="bg-slate-800 text-white" />
        <StatChip label="Best Night" value={`${longestSleep.toFixed(1)}h`} color="bg-slate-100 text-slate-800" />
      </div>

      {/* ── Sleep chart ── */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <SectionLabel text="Sleep History" />
          <div className="flex gap-1">
            {[7, 14].map(r => (
              <button
                key={r}
                onClick={() => setSleepRange(r)}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-all ${
                  sleepRange === r ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {r}d
              </button>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={sleepChartData} barSize={sleepRange === 7 ? 28 : 16} margin={{ top: 4, right: 4, left: -28, bottom: 0 }} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F8FAFC" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 600 }} axisLine={false} tickLine={false} interval={sleepRange === 7 ? 0 : 1} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} ticks={[0, 4, 7.5, 10]} />
              <Tooltip
                contentStyle={{ background: '#0F172A', border: 'none', borderRadius: 12, fontSize: 11 }}
                labelStyle={{ color: '#94A3B8' }}
                itemStyle={{ color: '#fff' }}
              />
              <Bar dataKey="main" name="Main sleep" stackId="a" fill="#7C3AED" radius={[0, 0, 0, 0]} />
              <Bar dataKey="nap"  name="Nap"        stackId="a" fill="#A78BFA" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 pt-3 border-t border-slate-50">
            <Legend dot="bg-purple-700" label="Main sleep" />
            <Legend dot="bg-purple-300" label="Nap" />
            <Legend dot="bg-slate-200"  label="Goal 7.5h" />
          </div>
        </div>
      </section>

      {/* ── Cardio section ── */}
      <section>
        <SectionLabel text="Cardio Burn (14 days)" />
        <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="text-center">
              <p className="text-lg font-black text-orange-500">{Math.round(totalCardioKcal)}</p>
              <p className="text-[9px] text-slate-400 uppercase font-bold">Total kcal</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-black text-slate-800">{cardioLogs.length}</p>
              <p className="text-[9px] text-slate-400 uppercase font-bold">Sessions</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-black text-blue-500">{totalCardioMins}</p>
              <p className="text-[9px] text-slate-400 uppercase font-bold">Minutes</p>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={110}>
            <AreaChart data={cardioChartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
              <defs>
                <linearGradient id="cardioGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#F97316" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#F97316" stopOpacity={0}   />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#0F172A', border: 'none', borderRadius: 12, fontSize: 11 }}
                labelStyle={{ color: '#94A3B8' }}
                itemStyle={{ color: '#fff' }}
                formatter={(v) => [`${v} kcal`]}
              />
              <Area type="monotone" dataKey="kcal" stroke="#F97316" strokeWidth={2} fill="url(#cardioGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* ── Activity breakdown ── */}
      {activityBreakdown.length > 0 && (
        <section>
          <SectionLabel text="Activity Breakdown" />
          <div className="space-y-2">
            {activityBreakdown.map(act => (
              <div key={act.type} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{activityEmojis[act.type] || '⚡'}</span>
                  <div>
                    <p className="text-sm font-bold text-slate-800 capitalize">{act.type}</p>
                    <p className="text-[10px] text-slate-400">{act.count} session{act.count !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-orange-500">{act.kcal}</p>
                  <p className="text-[9px] text-slate-400">kcal total</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Mood trend ── */}
      {moodData.length > 0 && (
        <section>
          <SectionLabel text="Mood Journal" />
          <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
            {/* Mood distribution */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[
                { key: 'great', emoji: '😄', color: 'bg-emerald-100 text-emerald-700' },
                { key: 'good',  emoji: '🙂', color: 'bg-blue-100 text-blue-700'     },
                { key: 'okay',  emoji: '😐', color: 'bg-amber-100 text-amber-700'   },
                { key: 'bad',   emoji: '😔', color: 'bg-red-100 text-red-600'       },
              ].map(m => (
                <div key={m.key} className={`${m.color} rounded-2xl p-3 text-center ${dominantMood === m.key ? 'ring-2 ring-offset-1 ring-current' : ''}`}>
                  <p className="text-xl">{m.emoji}</p>
                  <p className="text-lg font-black mt-0.5">{moodCounts[m.key]}</p>
                  <p className="text-[9px] font-bold uppercase mt-0.5 opacity-70">{m.key}</p>
                </div>
              ))}
            </div>

            {/* Mini mood bar chart */}
            <ResponsiveContainer width="100%" height={80}>
              <BarChart data={moodData} barSize={14} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={false} tickLine={false} interval={1} />
                <YAxis domain={[0, 4]} hide />
                <Tooltip
                  contentStyle={{ background: '#0F172A', border: 'none', borderRadius: 12, fontSize: 11 }}
                  labelStyle={{ color: '#94A3B8' }}
                  formatter={(v, _, props) => [props.payload.mood, 'Mood']}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {moodData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            <p className="text-[10px] text-slate-400 text-center mt-2">
              Dominant mood: <span className="font-bold capitalize">{dominantMood || '—'}</span>
            </p>
          </div>
        </section>
      )}

    </div>
  );
};

// ── Shared helpers ────────────────────────────────────────────────────────────

const SectionLabel = ({ text }) => (
  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
    {text}
  </p>
);

const StatChip = ({ label, value, color }) => (
  <div className={`${color} rounded-2xl p-3.5 text-center`}>
    <p className="text-xl font-black leading-none">{value}</p>
    <p className="text-[9px] font-bold opacity-60 mt-1 uppercase">{label}</p>
  </div>
);

const Legend = ({ dot, label }) => (
  <div className="flex items-center gap-1.5">
    <div className={`w-2 h-2 rounded-full ${dot}`} />
    <span className="text-[10px] text-slate-400 font-medium">{label}</span>
  </div>
);

export default RecoveryTab;
