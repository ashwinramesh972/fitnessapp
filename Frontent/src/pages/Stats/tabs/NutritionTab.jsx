// src/pages/Stats/tabs/NutritionTab.jsx
import { useMemo, useState } from 'react';
import { lastNDays, fmtDate, fmtDay, avg } from '../../../api/statsApi';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, CartesianGrid, ReferenceLine,
} from 'recharts';
import { ChevronDown, ChevronRight, Flame, Droplets } from 'lucide-react';

const PROTEIN_TARGET = 200; // g
const CALORIE_BUFFER = 200;

const NutritionTab = ({ data }) => {
  const { dashboard, foodHistory } = data;
  const [calRange,    setCalRange]    = useState(14);
  const [expandedDay, setExpandedDay] = useState(null);

  const tdee       = dashboard?.calorie_equation?.tdee          || 0;
  const todayCals  = dashboard?.calorie_equation?.calories_in   || 0;
  const todayProt  = dashboard?.macros?.protein_g               || 0;
  const todayCarbs = dashboard?.macros?.carbs_g                 || 0;
  const todayFat   = dashboard?.macros?.fat_g                   || 0;

  // ── Food history from backend ─────────────────────────────────────────────
  // foodHistory shape: { days, history: [ { date, total_calories, total_protein, total_carbs, total_fat, meals[] } ] }
  const historyDays = useMemo(() => foodHistory?.history || [], [foodHistory]);

  // Build a lookup map: date → day object
  const historyMap = useMemo(() => {
    const m = {};
    historyDays.forEach(d => { m[d.date] = d; });
    return m;
  }, [historyDays]);

  // ── Calorie chart data (last N days) ──────────────────────────────────────
  const calChartData = useMemo(() => {
    const days = lastNDays(calRange);
    return days.map(d => ({
      date:     fmtDay(d),
      fullDate: fmtDate(d),
      calories: historyMap[d]?.total_calories || 0,
      protein:  historyMap[d]?.total_protein  || 0,
      tdee:     Math.round(tdee),
    }));
  }, [historyMap, calRange, tdee]);

  // ── Summary stats from all history ───────────────────────────────────────
  const allCals    = historyDays.map(d => d.total_calories);
  const allProt    = historyDays.map(d => d.total_protein);
  const avgCals    = Math.round(avg(allCals));
  const avgProt    = Math.round(avg(allProt));
  const daysOnTrack = historyDays.filter(d => d.total_calories <= tdee + CALORIE_BUFFER && d.total_calories > 0).length;
  const protGoalDays = historyDays.filter(d => d.total_protein >= PROTEIN_TARGET).length;
  const totalDaysLogged = historyDays.filter(d => d.total_calories > 0).length;

  // ── Today macro pie ───────────────────────────────────────────────────────
  const macroCalories = useMemo(() => {
    const protKcal = todayProt  * 4;
    const carbKcal = todayCarbs * 4;
    const fatKcal  = todayFat   * 9;
    const total    = protKcal + carbKcal + fatKcal || 1;
    return [
      { name: 'Protein', value: Math.round((protKcal / total) * 100), grams: todayProt,  kcal: protKcal, color: '#3B82F6' },
      { name: 'Carbs',   value: Math.round((carbKcal / total) * 100), grams: todayCarbs, kcal: carbKcal, color: '#F59E0B' },
      { name: 'Fat',     value: Math.round((fatKcal  / total) * 100), grams: todayFat,   kcal: fatKcal,  color: '#10B981' },
    ];
  }, [todayProt, todayCarbs, todayFat]);

  // ── Calorie tooltip ───────────────────────────────────────────────────────
  const CalTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const cal = payload.find(p => p.dataKey === 'calories');
    return (
      <div className="bg-slate-900 text-white rounded-2xl px-3 py-2.5 text-xs shadow-xl">
        <p className="font-bold text-slate-300">{payload[0]?.payload?.fullDate}</p>
        <p className="text-base font-black mt-0.5">
          {(cal?.value || 0).toFixed(0)} <span className="text-slate-400 font-normal">kcal</span>
        </p>
        {tdee > 0 && (
          <p className={`mt-0.5 text-[10px] font-bold ${
            (cal?.value || 0) <= tdee ? 'text-emerald-400' : 'text-red-400'
          }`}>
            {(cal?.value || 0) <= tdee
              ? `${(tdee - (cal?.value || 0)).toFixed(0)} under TDEE`
              : `${((cal?.value || 0) - tdee).toFixed(0)} over TDEE`}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">

      {/* ── Summary stats ── */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-900 rounded-3xl p-4 text-white">
          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">Avg Daily Calories</p>
          <p className="text-3xl font-black tabular-nums">{avgCals || '—'}</p>
          <p className="text-[10px] text-slate-500 mt-1">TDEE: {Math.round(tdee)}</p>
          <div className={`mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${
            avgCals <= tdee ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
          }`}>
            {avgCals <= tdee ? '✓ Under target' : '⚠ Over target'}
          </div>
        </div>
        <div className="grid grid-rows-2 gap-3">
          <MiniStat label="Days On Track"    value={`${daysOnTrack}/${totalDaysLogged}`} color="text-emerald-600" bg="bg-emerald-50" />
          <MiniStat label="Avg Protein"      value={avgProt ? `${avgProt}g` : '—'}       color="text-blue-600"    bg="bg-blue-50"    />
        </div>
      </div>

      {/* ── Calorie history chart ── */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <SectionLabel text="Calorie History" />
          <div className="flex gap-1">
            {[7, 14, 30].map(r => (
              <button
                key={r}
                onClick={() => setCalRange(r)}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-all ${
                  calRange === r ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {r}d
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
          {calChartData.some(d => d.calories > 0) ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart
                  data={calChartData}
                  barSize={calRange === 7 ? 28 : calRange === 14 ? 16 : 8}
                  margin={{ top: 8, right: 4, left: -28, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F8FAFC" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 9, fill: '#94A3B8', fontWeight: 600 }}
                    axisLine={false} tickLine={false}
                    interval={calRange === 30 ? 4 : calRange === 14 ? 1 : 0}
                  />
                  <YAxis
                    tick={{ fontSize: 9, fill: '#94A3B8' }}
                    axisLine={false} tickLine={false}
                    domain={[0, Math.max(tdee * 1.3, 2500)]}
                  />
                  {tdee > 0 && (
                    <ReferenceLine
                      y={tdee}
                      stroke="#EF4444"
                      strokeDasharray="5 3"
                      strokeWidth={1.5}
                      label={{ value: 'TDEE', position: 'insideTopRight', fontSize: 9, fill: '#EF4444' }}
                    />
                  )}
                  <Tooltip content={<CalTooltip />} />
                  <Bar dataKey="calories" radius={[5, 5, 0, 0]}>
                    {calChartData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.calories === 0
                          ? '#F1F5F9'
                          : entry.calories <= tdee + CALORIE_BUFFER
                          ? '#1E293B'
                          : '#EF4444'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="flex gap-4 mt-3 pt-3 border-t border-slate-50">
                <Legend dot="bg-slate-800" label="On track" />
                <Legend dot="bg-red-400"   label="Over TDEE" />
                <Legend dot="bg-slate-200" label="Not logged" />
              </div>
            </>
          ) : (
            <EmptyState icon="🍽️" text="No food history yet — start logging meals!" />
          )}
        </div>
      </section>

      {/* ── Protein goal tracker ── */}
      <section>
        <SectionLabel text={`Protein Goal (${PROTEIN_TARGET}g daily)`} />
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-2xl font-black text-blue-600">{todayProt.toFixed(0)}g</p>
              <p className="text-[10px] text-slate-400">today</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-black text-slate-700">{protGoalDays}</p>
              <p className="text-[10px] text-slate-400">days hit goal</p>
            </div>
            <div className={`text-xs font-bold px-3 py-1.5 rounded-full ${
              todayProt >= PROTEIN_TARGET
                ? 'bg-emerald-100 text-emerald-700'
                : todayProt >= 150
                ? 'bg-amber-100 text-amber-700'
                : 'bg-red-100 text-red-600'
            }`}>
              {todayProt >= PROTEIN_TARGET ? '✓ Hit' : todayProt >= 150 ? 'Almost' : 'Below'}
            </div>
          </div>
          <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-linear-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-1000"
              style={{ width: `${Math.min((todayProt / PROTEIN_TARGET) * 100, 100)}%` }}
            />
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="text-[9px] text-slate-400">0g</span>
            <span className="text-[9px] text-slate-400 font-bold">
              {Math.max(0, PROTEIN_TARGET - todayProt).toFixed(0)}g remaining
            </span>
            <span className="text-[9px] text-slate-400">{PROTEIN_TARGET}g</span>
          </div>
        </div>
      </section>

      {/* ── Today's macro split ── */}
      {todayCals > 0 && (
        <section>
          <SectionLabel text="Today's Macro Split" />
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-4">
              <div className="w-36 h-36 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={macroCalories}
                      cx="50%" cy="50%"
                      innerRadius={38} outerRadius={58}
                      paddingAngle={3}
                      dataKey="value"
                      strokeWidth={0}
                    >
                      {macroCalories.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-3">
                {macroCalories.map(m => (
                  <div key={m.name}>
                    <div className="flex justify-between items-baseline mb-1">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                        <span className="text-xs font-bold text-slate-700">{m.name}</span>
                      </div>
                      <span className="text-xs font-black text-slate-800">{m.grams.toFixed(0)}g</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${m.value}%`, backgroundColor: m.color }}
                      />
                    </div>
                    <p className="text-[9px] text-slate-400 mt-0.5 text-right">{m.value}% of cals</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-50">
              {macroCalories.map(m => (
                <div key={m.name} className="text-center p-3 rounded-2xl" style={{ backgroundColor: `${m.color}10` }}>
                  <p className="text-lg font-black" style={{ color: m.color }}>{m.grams.toFixed(0)}</p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">g {m.name}</p>
                  <p className="text-[9px] text-slate-400">{m.kcal.toFixed(0)} kcal</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Daily log history (expandable) ── */}
      {historyDays.length > 0 && (
        <section>
          <SectionLabel text={`Daily Food Log (${totalDaysLogged} days)`} />
          <div className="space-y-2">
            {historyDays.map(day => (
              <DayCard
                key={day.date}
                day={day}
                tdee={tdee}
                isExpanded={expandedDay === day.date}
                onToggle={() => setExpandedDay(expandedDay === day.date ? null : day.date)}
              />
            ))}
          </div>
        </section>
      )}

    </div>
  );
};

// ── Day card with expandable meal detail ─────────────────────────────────────

const DayCard = ({ day, tdee, isExpanded, onToggle }) => {
  const isOnTrack = day.total_calories <= tdee + 200 && day.total_calories > 0;
  const isToday   = day.date === new Date().toISOString().split('T')[0];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 active:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isOnTrack ? 'bg-emerald-100' : 'bg-red-100'
          }`}>
            <Flame className={`w-4 h-4 ${isOnTrack ? 'text-emerald-600' : 'text-red-500'}`} />
          </div>
          <div className="text-left">
            <p className="font-bold text-slate-800 text-sm leading-tight">
              {fmtDate(day.date)}{isToday ? ' · Today' : ''}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] text-slate-400">
                {day.total_calories.toFixed(0)} kcal
              </span>
              <span className="text-slate-200">·</span>
              <span className="text-[10px] text-blue-500 font-bold">
                {day.total_protein.toFixed(0)}g protein
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className={`text-[10px] font-bold ${isOnTrack ? 'text-emerald-600' : 'text-red-500'}`}>
              {isOnTrack
                ? `−${(tdee - day.total_calories).toFixed(0)}`
                : `+${(day.total_calories - tdee).toFixed(0)}`}
            </p>
            <p className="text-[9px] text-slate-400">vs TDEE</p>
          </div>
          {isExpanded
            ? <ChevronDown  className="w-4 h-4 text-slate-300" />
            : <ChevronRight className="w-4 h-4 text-slate-300" />}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-slate-50 px-4 pb-4 pt-3 space-y-4">
          {/* Macro bar */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Protein', value: day.total_protein, unit: 'g', color: '#3B82F6', bg: 'bg-blue-50',   text: 'text-blue-600'    },
              { label: 'Carbs',   value: day.total_carbs,   unit: 'g', color: '#F59E0B', bg: 'bg-amber-50',  text: 'text-amber-600'   },
              { label: 'Fat',     value: day.total_fat,     unit: 'g', color: '#10B981', bg: 'bg-emerald-50',text: 'text-emerald-600' },
            ].map(m => (
              <div key={m.label} className={`${m.bg} rounded-xl p-2.5 text-center`}>
                <p className={`text-sm font-black ${m.text}`}>{(m.value || 0).toFixed(0)}{m.unit}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">{m.label}</p>
              </div>
            ))}
          </div>

          {/* Meals */}
          {day.meals?.map(meal => (
            <div key={meal.id}>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                Meal {meal.meal_number}
                {meal.logged_at ? ` · ${meal.logged_at}` : ''}
              </p>
              <div className="space-y-2">
                {meal.items?.map(item => (
                  <div key={item.id} className="flex items-center justify-between py-1 border-b border-slate-50 last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-700 truncate">{item.food_name}</p>
                      <p className="text-[9px] text-slate-400">{item.grams}g · {(item.protein || 0).toFixed(0)}g protein</p>
                    </div>
                    <p className="text-xs font-black text-slate-700 ml-3">{(item.calories || 0).toFixed(0)} kcal</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-100">
                <span className="text-[10px] text-slate-400 font-medium">Meal total</span>
                <span className="text-xs font-black text-slate-700">
                  {(meal.totals?.calories || 0).toFixed(0)} kcal
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Shared helpers ─────────────────────────────────────────────────────────────

const SectionLabel = ({ text }) => (
  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">{text}</p>
);

const MiniStat = ({ label, value, color, bg }) => (
  <div className={`${bg} rounded-2xl p-3.5 text-center`}>
    <p className={`text-lg font-black ${color}`}>{value}</p>
    <p className="text-[9px] text-slate-400 font-medium mt-0.5 uppercase">{label}</p>
  </div>
);

const Legend = ({ dot, label }) => (
  <div className="flex items-center gap-1.5">
    <div className={`w-2 h-2 rounded-full ${dot}`} />
    <span className="text-[10px] text-slate-400 font-medium">{label}</span>
  </div>
);

const EmptyState = ({ icon, text }) => (
  <div className="text-center py-8">
    <p className="text-3xl mb-2">{icon}</p>
    <p className="text-sm text-slate-400 font-medium">{text}</p>
  </div>
);

export default NutritionTab;