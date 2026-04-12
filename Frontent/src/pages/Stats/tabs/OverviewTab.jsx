// src/pages/Stats/tabs/OverviewTab.jsx
import { useMemo } from 'react';
import { lastNDays, fmtDate, fmtDay } from '../../../api/statsApi';
import {
  CheckCircle2, XCircle, Minus,
  Flame, Droplets, Dumbbell, Moon,
  TrendingDown, TrendingUp, Activity,
} from 'lucide-react';

const WATER_GOAL_ML   = 3000;
const SLEEP_GOAL_HRS  = 7.5;
const CALORIE_BUFFER  = 200; // kcal below TDEE to be "on track"

const OverviewTab = ({ data }) => {
  const { dashboard, workouts, cardio, sleep, food } = data;

  // ── Today's snapshot ───────────────────────────────────────────────────────
  const today      = new Date().toISOString().split('T')[0];
  const tdee       = dashboard?.calorie_equation?.tdee       || 0;
  const caloriesIn = dashboard?.calorie_equation?.calories_in || 0;
  const burned     = dashboard?.calorie_equation?.calories_burned || 0;
  const netBal     = dashboard?.calorie_equation?.net_balance || 0;
  const waterMl    = dashboard?.water?.total_ml  || 0;
  const sleepHrs   = dashboard?.sleep?.total_hours || 0;
  const lastWt     = dashboard?.weight?.last_logged || 0;
  const targetWt   = dashboard?.user?.target_weight || 0;
  const startWt    = data?.weight?.start_weight || 0;

  const workoutToday = Array.isArray(workouts)
    ? workouts.find(w => w.date === today)
    : null;

  // ── Last 7 days summary ────────────────────────────────────────────────────
  const last7 = useMemo(() => {
    const days = lastNDays(7);

    // Sleep by date
    const sleepByDate = {};
    if (Array.isArray(sleep)) {
      sleep.forEach(s => {
        if (!sleepByDate[s.date]) sleepByDate[s.date] = 0;
        sleepByDate[s.date] += (s.duration_hours || 0);
      });
    }

    // Workout dates
    const workoutDates = new Set(
      Array.isArray(workouts) ? workouts.map(w => w.date) : []
    );

    // Cardio by date
    const cardioByDate = {};
    if (Array.isArray(cardio)) {
      cardio.forEach(c => {
        if (!cardioByDate[c.date]) cardioByDate[c.date] = 0;
        cardioByDate[c.date] += (c.calories_burned || 0);
      });
    }

    return days.map(d => ({
      date:        d,
      label:       fmtDay(d),
      shortDate:   fmtDate(d),
      isToday:     d === today,
      hadWorkout:  workoutDates.has(d),
      sleepHours:  sleepByDate[d] || 0,
      cardioKcal:  cardioByDate[d] || 0,
    }));
  }, [workouts, sleep, cardio]);

  // ── Streak calculations ────────────────────────────────────────────────────
  const workoutStreak = useMemo(() => {
    if (!Array.isArray(workouts) || workouts.length === 0) return 0;
    const dates = new Set(workouts.map(w => w.date));
    let streak = 0;
    const d = new Date();
    // Walk back from today counting consecutive days with a workout
    // (skip weekend rest days)
    for (let i = 0; i < 30; i++) {
      const ds  = d.toISOString().split('T')[0];
      const dow = d.getDay(); // 0=Sun, 6=Sat
      if (dow === 0 || dow === 6) { d.setDate(d.getDate() - 1); continue; }
      if (dates.has(ds)) { streak++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return streak;
  }, [workouts]);

  const sleepStreak = useMemo(() => {
    const byDate = {};
    if (Array.isArray(sleep)) {
      sleep.forEach(s => {
        if (!byDate[s.date]) byDate[s.date] = 0;
        byDate[s.date] += (s.duration_hours || 0);
      });
    }
    let streak = 0;
    const d = new Date();
    for (let i = 0; i < 30; i++) {
      const ds = d.toISOString().split('T')[0];
      if ((byDate[ds] || 0) >= SLEEP_GOAL_HRS) { streak++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return streak;
  }, [sleep]);

  // ── Totals this week ───────────────────────────────────────────────────────
  const weekWorkouts = Array.isArray(workouts)
    ? workouts.filter(w => {
        const d = new Date(w.date);
        const now = new Date();
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay() + 1);
        weekStart.setHours(0,0,0,0);
        return d >= weekStart;
      }).length
    : 0;

  const totalCardioKcal = Array.isArray(cardio)
    ? cardio.reduce((s, c) => s + (c.calories_burned || 0), 0)
    : 0;

  const weightLost = startWt && lastWt ? (startWt - lastWt) : 0;

  return (
    <div className="space-y-5">

      {/* ── Today's Report Card ── */}
      <section>
        <SectionLabel text="Today's Report Card" />
        <div className="bg-slate-900 rounded-3xl p-5 text-white space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
            </p>
            <StatusBadge value={netBal > 0} label={netBal > 0 ? 'On Track' : 'Over Target'} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ReportCard
              icon={<Flame className="w-4 h-4" />}
              label="Calories"
              value={`${caloriesIn.toFixed(0)} / ${tdee.toFixed(0)}`}
              sub="eaten vs TDEE"
              ok={caloriesIn <= tdee + CALORIE_BUFFER}
              color="text-orange-400"
            />
            <ReportCard
              icon={<Droplets className="w-4 h-4" />}
              label="Water"
              value={`${(waterMl / 1000).toFixed(1)}L`}
              sub={`of ${(WATER_GOAL_ML / 1000).toFixed(1)}L goal`}
              ok={waterMl >= WATER_GOAL_ML}
              color="text-blue-400"
            />
            <ReportCard
              icon={<Dumbbell className="w-4 h-4" />}
              label="Workout"
              value={workoutToday ? 'Done ✓' : 'Not logged'}
              sub={workoutToday ? `${workoutToday.workout_type}` : 'Gym or rest day?'}
              ok={!!workoutToday}
              color="text-emerald-400"
            />
            <ReportCard
              icon={<Moon className="w-4 h-4" />}
              label="Sleep"
              value={`${sleepHrs}h`}
              sub={`of ${SLEEP_GOAL_HRS}h goal`}
              ok={sleepHrs >= SLEEP_GOAL_HRS}
              color="text-purple-400"
            />
          </div>
        </div>
      </section>

      {/* ── 7-day activity strip ── */}
      <section>
        <SectionLabel text="Last 7 Days" />
        <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
          <div className="grid grid-cols-7 gap-1">
            {last7.map(day => (
              <DayDot key={day.date} day={day} />
            ))}
          </div>
          <div className="flex gap-4 mt-4 pt-3 border-t border-slate-50">
            <Legend dot="bg-slate-800" label="Workout" />
            <Legend dot="bg-blue-400"  label="Good sleep" />
            <Legend dot="bg-orange-400" label="Cardio" />
          </div>
        </div>
      </section>

      {/* ── Streaks & highlights ── */}
      <section>
        <SectionLabel text="Streaks & Highlights" />
        <div className="grid grid-cols-2 gap-3">
          <StreakCard
            icon="💪"
            value={workoutStreak}
            unit="day streak"
            label="Workouts"
            color="from-slate-800 to-slate-700"
          />
          <StreakCard
            icon="😴"
            value={sleepStreak}
            unit="night streak"
            label="Good Sleep"
            color="from-purple-600 to-purple-500"
          />
          <StreakCard
            icon="🏋️"
            value={weekWorkouts}
            unit="sessions"
            label="This Week"
            color="from-blue-600 to-blue-500"
          />
          <StreakCard
            icon="🔥"
            value={Math.round(totalCardioKcal)}
            unit="kcal burned"
            label="All Cardio"
            color="from-orange-500 to-orange-400"
          />
        </div>
      </section>

      {/* ── Weight progress summary ── */}
      {lastWt > 0 && (
        <section>
          <SectionLabel text="Weight Progress" />
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-3xl font-black text-slate-800">{lastWt} <span className="text-base font-semibold text-slate-400">kg</span></p>
                <p className="text-xs text-slate-400 mt-0.5">Current weight</p>
              </div>
              <div className="text-right">
                {weightLost > 0 ? (
                  <>
                    <div className="flex items-center gap-1 justify-end text-emerald-500">
                      <TrendingDown className="w-4 h-4" />
                      <span className="text-lg font-black">{weightLost.toFixed(1)}kg</span>
                    </div>
                    <p className="text-[10px] text-slate-400">lost so far</p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1 justify-end text-slate-400">
                      <Activity className="w-4 h-4" />
                      <span className="text-lg font-black">Tracking</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Progress bar: start → current → target */}
            {startWt > 0 && targetWt > 0 && (
              <div>
                <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1.5">
                  <span>Start {startWt}kg</span>
                  <span>Target {targetWt}kg</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-1000"
                    style={{
                      width: `${Math.min(
                        Math.max(((startWt - lastWt) / Math.max(startWt - targetWt, 1)) * 100, 0),
                        100
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1.5 text-right">
                  {Math.max(0, lastWt - targetWt).toFixed(1)}kg to go
                </p>
              </div>
            )}
          </div>
        </section>
      )}

    </div>
  );
};

// ── Sub-components ─────────────────────────────────────────────────────────────

const SectionLabel = ({ text }) => (
  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
    {text}
  </p>
);

const StatusBadge = ({ value, label }) => (
  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-widest ${
    value ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
  }`}>
    {label}
  </span>
);

const ReportCard = ({ icon, label, value, sub, ok, color }) => (
  <div className="bg-white/5 rounded-2xl p-3.5 space-y-2">
    <div className="flex items-center justify-between">
      <span className={`${color}`}>{icon}</span>
      {ok === true  ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> :
       ok === false ? <XCircle      className="w-3.5 h-3.5 text-amber-400"   /> :
                      <Minus        className="w-3.5 h-3.5 text-slate-500"   />}
    </div>
    <div>
      <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{label}</p>
      <p className="text-sm font-black text-white leading-tight mt-0.5">{value}</p>
      <p className="text-[9px] text-slate-600 mt-0.5">{sub}</p>
    </div>
  </div>
);

const DayDot = ({ day }) => {
  const { label, isToday, hadWorkout, sleepHours, cardioKcal } = day;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <p className={`text-[9px] font-bold uppercase ${isToday ? 'text-slate-800' : 'text-slate-400'}`}>
        {label}
      </p>
      <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-[10px] ${
        isToday ? 'ring-2 ring-slate-800 ring-offset-1' : ''
      } ${hadWorkout ? 'bg-slate-800' : 'bg-slate-100'}`}>
        {hadWorkout ? <span className="text-white text-[10px]">💪</span> : ''}
      </div>
      <div className={`w-2 h-2 rounded-full ${sleepHours >= 7 ? 'bg-purple-400' : 'bg-slate-200'}`} />
      <div className={`w-2 h-2 rounded-full ${cardioKcal > 0 ? 'bg-orange-400' : 'bg-slate-200'}`} />
    </div>
  );
};

const Legend = ({ dot, label }) => (
  <div className="flex items-center gap-1.5">
    <div className={`w-2 h-2 rounded-full ${dot}`} />
    <span className="text-[10px] text-slate-400 font-medium">{label}</span>
  </div>
);

const StreakCard = ({ icon, value, unit, label, color }) => (
  <div className={`bg-gradient-to-br ${color} rounded-2xl p-4 text-white`}>
    <p className="text-2xl mb-1">{icon}</p>
    <p className="text-2xl font-black leading-none">{value}</p>
    <p className="text-[10px] font-bold text-white/60 mt-0.5">{unit}</p>
    <p className="text-[10px] text-white/80 font-medium mt-2 uppercase tracking-widest">{label}</p>
  </div>
);

export default OverviewTab;
