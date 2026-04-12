// src/pages/Stats/tabs/WorkoutTab.jsx
import { useMemo, useState } from 'react';
import { fmtDate, groupByWeek } from '../../../api/statsApi';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { ChevronDown, ChevronRight, Dumbbell, Clock, TrendingUp } from 'lucide-react';

const WorkoutTab = ({ data }) => {
  const { workouts } = data;
  const [expandedId, setExpandedId] = useState(null);
  const [range, setRange] = useState(14); // days to show in chart

  const sessions = Array.isArray(workouts) ? workouts : [];

  // ── Weekly volume chart (sessions per week) ────────────────────────────────
  const weeklyChart = useMemo(() => {
    if (!sessions.length) return [];
    const byWeek = groupByWeek(sessions);
    return Object.entries(byWeek)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([week, items]) => ({
        week: week.replace(/\d{4}-/, ''),  // "W14"
        sessions: items.length,
        minutes: items.reduce((s, w) => s + (w.duration_minutes || 0), 0),
      }));
  }, [sessions]);

  // ── Per-day duration chart ─────────────────────────────────────────────────
  const dailyChart = useMemo(() => {
    return sessions
      .slice(-range)
      .map(w => ({
        date:    fmtDate(w.date),
        minutes: w.duration_minutes || 0,
        type:    w.workout_type,
      }));
  }, [sessions, range]);

  // ── Summary stats ──────────────────────────────────────────────────────────
  const totalSessions  = sessions.length;
  const totalMinutes   = sessions.reduce((s, w) => s + (w.duration_minutes || 0), 0);
  const avgDuration    = totalSessions ? Math.round(totalMinutes / totalSessions) : 0;
  const thisWeekCount  = useMemo(() => {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
    weekStart.setHours(0, 0, 0, 0);
    return sessions.filter(w => new Date(w.date + 'T00:00:00') >= weekStart).length;
  }, [sessions]);

  const typeColors = {
    'Push':             '#3B82F6',
    'Pull':             '#8B5CF6',
    'Legs + Core':      '#10B981',
    'Push (Variation)': '#06B6D4',
    'Pull + Arms':      '#A855F7',
    'Active Recovery':  '#94A3B8',
  };

  return (
    <div className="space-y-5">

      {/* ── Summary chips ── */}
      <div className="grid grid-cols-3 gap-3">
        <StatChip label="Total Sessions" value={totalSessions} unit="sessions" color="bg-slate-800 text-white" />
        <StatChip label="This Week"      value={thisWeekCount} unit="sessions" color="bg-blue-600 text-white" />
        <StatChip label="Avg Duration"   value={avgDuration}   unit="min"      color="bg-slate-100 text-slate-800" />
      </div>

      {/* ── Weekly sessions bar chart ── */}
      {weeklyChart.length > 0 && (
        <section>
          <SectionLabel text="Sessions per Week" />
          <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={weeklyChart} barSize={28} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#0F172A', border: 'none', borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ color: '#94A3B8' }}
                  itemStyle={{ color: '#fff' }}
                  formatter={(v) => [`${v} sessions`]}
                />
                <Bar dataKey="sessions" radius={[6, 6, 0, 0]}>
                  {weeklyChart.map((_, i) => (
                    <Cell key={i} fill={i === weeklyChart.length - 1 ? '#1E293B' : '#E2E8F0'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* ── Duration trend ── */}
      {dailyChart.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-2">
            <SectionLabel text="Session Duration" />
            <div className="flex gap-1">
              {[7, 14].map(r => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-all ${
                    range === r ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {r}d
                </button>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={dailyChart} barSize={16} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={false} tickLine={false} interval={2} />
                <YAxis tick={{ fontSize: 9, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#0F172A', border: 'none', borderRadius: 12, fontSize: 11 }}
                  labelStyle={{ color: '#94A3B8' }}
                  itemStyle={{ color: '#fff' }}
                  formatter={(v) => [`${v} min`, 'Duration']}
                />
                <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                  {dailyChart.map((entry, i) => (
                    <Cell key={i} fill={typeColors[entry.type] || '#3B82F6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            {/* Legend */}
            <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-50">
              {Object.entries(typeColors).map(([type, color]) => (
                <div key={type} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-[9px] text-slate-400 font-medium">{type}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Session history list ── */}
      <section>
        <SectionLabel text={`All Sessions (${totalSessions})`} />
        <div className="space-y-2">
          {sessions.length === 0 && (
            <EmptyState icon="💪" text="No workout sessions yet" />
          )}
          {[...sessions].reverse().map(session => (
            <SessionCard
              key={session.id}
              session={session}
              isExpanded={expandedId === session.id}
              onToggle={() => setExpandedId(expandedId === session.id ? null : session.id)}
              typeColors={typeColors}
            />
          ))}
        </div>
      </section>

    </div>
  );
};

// ── Session card with expandable set log ──────────────────────────────────────

const SessionCard = ({ session, isExpanded, onToggle, typeColors }) => {
  const color = typeColors[session.workout_type] || '#3B82F6';
  const sets  = session.sets || [];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 active:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${color}15` }}
          >
            <Dumbbell className="w-4 h-4" style={{ color }} />
          </div>
          <div className="text-left">
            <p className="font-bold text-slate-800 text-sm leading-tight">
              {session.workout_type || 'Workout'}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] text-slate-400">{fmtDate(session.date)}</span>
              {session.duration_minutes && (
                <>
                  <span className="text-slate-200">·</span>
                  <div className="flex items-center gap-0.5">
                    <Clock className="w-2.5 h-2.5 text-slate-400" />
                    <span className="text-[10px] text-slate-400">{session.duration_minutes}m</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-slate-400">{sets.length} exercises</span>
          {isExpanded
            ? <ChevronDown className="w-4 h-4 text-slate-300" />
            : <ChevronRight className="w-4 h-4 text-slate-300" />}
        </div>
      </button>

      {isExpanded && sets.length > 0 && (
        <div className="border-t border-slate-50 px-4 pb-4 pt-3 space-y-3">
          {sets.map((s, i) => (
            <ExerciseRow key={i} set={s} />
          ))}
        </div>
      )}
    </div>
  );
};

const ExerciseRow = ({ set }) => {
  const hitTarget = set.actual_weight && set.target_weight
    ? set.actual_weight >= set.target_weight
    : null;

  return (
    <div className="flex items-center justify-between py-1">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-slate-700 truncate pr-2">
          {set.exercise_name || `Exercise #${set.exercise_id}`}
        </p>
        <p className="text-[10px] text-slate-400 mt-0.5">
          Target: {set.target_sets}×{set.target_reps}
          {set.target_weight > 0 ? ` @ ${set.target_weight}kg` : ''}
        </p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-xs font-black text-slate-800">
          {set.actual_reps || '—'}
        </p>
        {set.actual_weight > 0 && (
          <p className={`text-[10px] font-bold ${hitTarget ? 'text-emerald-500' : 'text-slate-400'}`}>
            {set.actual_weight}kg
            {hitTarget === true  ? ' ↑' : hitTarget === false ? ' ↓' : ''}
          </p>
        )}
      </div>
    </div>
  );
};

// ── Shared helpers ─────────────────────────────────────────────────────────────

const SectionLabel = ({ text }) => (
  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
    {text}
  </p>
);

const StatChip = ({ label, value, unit, color }) => (
  <div className={`${color} rounded-2xl p-3.5 text-center`}>
    <p className="text-xl font-black leading-none">{value}</p>
    <p className="text-[9px] font-bold opacity-60 mt-0.5 uppercase">{unit}</p>
    <p className="text-[9px] opacity-70 mt-1">{label}</p>
  </div>
);

const EmptyState = ({ icon, text }) => (
  <div className="bg-white rounded-2xl p-10 text-center border border-slate-100">
    <p className="text-3xl mb-2">{icon}</p>
    <p className="text-sm text-slate-400 font-medium">{text}</p>
  </div>
);

export default WorkoutTab;
