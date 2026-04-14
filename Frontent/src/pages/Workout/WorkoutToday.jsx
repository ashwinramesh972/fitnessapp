// src/pages/Workout/WorkoutToday.jsx
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { workoutApi } from '../../api/workoutApi';
import {
  Dumbbell, Send, Plus, CheckCircle2, ChevronDown, ChevronUp,
  Clock, History, AlertCircle, RotateCcw,
} from 'lucide-react';
import clsx from 'clsx';

const getDayName = () => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const jsDay = new Date().getDay();
  return days[jsDay === 0 ? 6 : jsDay - 1];
};

// ── Rest Timer ────────────────────────────────────────────────────────────────
const RestTimer = ({ seconds, onDone }) => {
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    if (remaining <= 0) { onDone?.(); return; }
    const t = setTimeout(() => setRemaining(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [remaining, onDone]);

  const pct = ((seconds - remaining) / seconds) * 100;
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  return (
    <div className="flex flex-col items-center gap-2 py-3 bg-amber-50 border border-amber-100 rounded-2xl">
      <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">Rest Timer</p>
      <p className="text-3xl font-black text-amber-700 tabular-nums">
        {mins}:{String(secs).padStart(2, '0')}
      </p>
      <div className="w-3/4 h-1.5 bg-amber-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-amber-500 rounded-full transition-all duration-1000"
          style={{ width: `${pct}%` }}
        />
      </div>
      <button
        onClick={() => { setRemaining(0); onDone?.(); }}
        className="text-[10px] font-bold text-amber-500 mt-1"
      >
        Skip rest
      </button>
    </div>
  );
};

// ── Exercise History Popup ────────────────────────────────────────────────────
const ExerciseHistoryBubble = ({ history }) => {
  if (!history || history.length === 0) return null;
  const last = history[0];
  const totalReps = last.sets.reduce((s, set) => s + (set.actual_reps || 0), 0);
  const maxWeight = Math.max(...last.sets.map(s => s.actual_weight || 0));

  return (
    <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2">
      <History className="w-3.5 h-3.5 text-blue-500 shrink-0" />
      <div className="min-w-0">
        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wide">Last time ({last.date})</p>
        <p className="text-xs text-blue-700 font-medium">
          {last.sets.map(s => `${s.actual_reps ?? '?'}`).join(', ')} reps
          {maxWeight > 0 ? ` @ ${maxWeight}kg` : ''}
        </p>
      </div>
    </div>
  );
};

// ── Set Row ───────────────────────────────────────────────────────────────────
const SetRow = ({ set, setIndex, targetWeight, targetReps, onChange, disabled }) => {
  const isCompleted = set.isCompleted;
  return (
    <div className={clsx(
      'flex items-center gap-3 p-3 rounded-2xl border transition-all',
      isCompleted ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200',
    )}>
      {/* Set number badge */}
      <div className={clsx(
        'w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-black',
        isCompleted ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-white',
      )}>
        {set.setNumber}
      </div>

      {/* Weight input */}
      <div className="flex-1">
        <p className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">Weight (kg)</p>
        <input
          type="number"
          disabled={disabled}
          value={set.actualWeight ?? ''}
          placeholder={targetWeight > 0 ? String(targetWeight) : '—'}
          onChange={e => onChange(setIndex, 'actualWeight', e.target.value)}
          className="w-full text-sm font-bold text-slate-800 bg-transparent outline-none placeholder:text-slate-300"
        />
      </div>

      {/* Reps input */}
      <div className="flex-1">
        <p className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">Reps</p>
        <input
          type="number"
          disabled={disabled}
          value={set.actualReps ?? ''}
          placeholder={targetReps ? String(targetReps).split('-')[0] : '—'}
          onChange={e => onChange(setIndex, 'actualReps', e.target.value)}
          className="w-full text-sm font-bold text-slate-800 bg-transparent outline-none placeholder:text-slate-300"
        />
      </div>

      {/* Done toggle */}
      <button
        disabled={disabled}
        onClick={() => onChange(setIndex, 'isCompleted', !isCompleted)}
        className={clsx(
          'w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-90',
          isCompleted ? 'bg-emerald-500 text-white' : 'border-2 border-slate-300 text-slate-300',
        )}
      >
        {isCompleted && <CheckCircle2 className="w-4 h-4" />}
      </button>
    </div>
  );
};

// ── Exercise Card ─────────────────────────────────────────────────────────────
const ExerciseCard = ({ ex, exIndex, exerciseLogs, onSetChange, submitted, restSeconds }) => {
  const [expanded, setExpanded]         = useState(true);
  const [showTimer, setShowTimer]       = useState(false);
  const [history, setHistory]           = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const sets = exerciseLogs?.sets || [];
  const completedCount = sets.filter(s => s.isCompleted).length;
  const allDone = completedCount === sets.length && sets.length > 0;

  const fetchHistory = async () => {
    if (history !== null || !ex.id) return;
    setLoadingHistory(true);
    try {
      const data = await workoutApi.getExerciseHistory(ex.id, 3);
      setHistory(data);
    } catch (_) {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (expanded) fetchHistory();
  }, [expanded]);

  return (
    <div className={clsx(
      'bg-white rounded-3xl shadow-sm border transition-all',
      allDone ? 'border-emerald-200' : 'border-slate-100',
    )}>
      {/* Header */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between p-5 text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className={clsx(
            'w-10 h-10 rounded-2xl flex items-center justify-center shrink-0',
            allDone ? 'bg-emerald-100' : 'bg-brand-primary/10',
          )}>
            {allDone
              ? <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              : <Dumbbell     className="w-5 h-5 text-brand-primary" />}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-brand-dark text-sm leading-tight truncate">{ex.name}</p>
            {ex.notes && (
              <p className="text-[10px] text-slate-400 italic mt-0.5 truncate">{ex.notes}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 ml-3">
          <div className="text-right">
            <span className="text-[10px] font-bold text-brand-primary bg-brand-primary/5 px-2 py-1 rounded-lg block">
              {ex.targetSets}×{ex.targetReps}
            </span>
            {ex.targetWeight > 0 && (
              <span className="text-[10px] text-slate-400 block mt-0.5">{ex.targetWeight}kg</span>
            )}
          </div>
          <span className="text-[10px] font-bold text-slate-400">{completedCount}/{sets.length}</span>
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-300" /> : <ChevronDown className="w-4 h-4 text-slate-300" />}
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-3">
          {/* Exercise history */}
          {loadingHistory && (
            <div className="text-[10px] text-slate-400 text-center py-1">Loading history...</div>
          )}
          {!loadingHistory && history && history.length > 0 && (
            <ExerciseHistoryBubble history={history} />
          )}

          {/* Rest timer */}
          {showTimer && restSeconds > 0 && (
            <RestTimer seconds={restSeconds} onDone={() => setShowTimer(false)} />
          )}

          {/* Set rows */}
          <div className="space-y-2">
            {sets.map((set, si) => (
              <SetRow
                key={si}
                set={set}
                setIndex={si}
                targetWeight={ex.targetWeight}
                targetReps={ex.targetReps}
                onChange={(idx, field, val) => {
                  // When a set is marked complete, start rest timer
                  if (field === 'isCompleted' && val === true && restSeconds > 0) {
                    setShowTimer(true);
                  }
                  onSetChange(exIndex, idx, field, val);
                }}
                disabled={submitted}
              />
            ))}
          </div>

          {/* Rest timer trigger */}
          {!showTimer && restSeconds > 0 && !submitted && (
            <button
              onClick={() => setShowTimer(true)}
              className="flex items-center gap-2 text-[10px] font-bold text-amber-600 bg-amber-50 px-3 py-2 rounded-xl w-full justify-center"
            >
              <Clock className="w-3.5 h-3.5" />
              Start {restSeconds}s rest timer
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// ── Main page ─────────────────────────────────────────────────────────────────
const WorkoutToday = () => {
  const navigate = useNavigate();

  const [data, setData]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError]         = useState('');
  const [exerciseLogs, setExerciseLogs] = useState([]); // [{ exerciseId, exerciseName, targetSets, targetReps, targetWeight, sets: [...] }]

  useEffect(() => {
    const fetch = async () => {
      try {
        const result = await workoutApi.getToday();
        setData(result);

        if (result.exercises?.length > 0) {
          // Build initial per-exercise, per-set state
          const initialLogs = result.exercises.map(ex => ({
            exerciseId:    ex.id,
            exerciseName:  ex.name,
            targetSets:    ex.targetSets,
            targetReps:    ex.targetReps,
            targetWeight:  ex.targetWeight,
            sets: Array.from({ length: ex.targetSets || 1 }, (_, i) => ({
              setNumber:    i + 1,
              actualWeight: ex.targetWeight || '',
              actualReps:   ex.targetReps ? String(ex.targetReps).split('-')[0] : '',
              isCompleted:  false,
            })),
          }));
          setExerciseLogs(initialLogs);
        }

        if (result.isLoggedToday) setSubmitted(true);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load today\'s workout.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const handleSetChange = (exIndex, setIndex, field, value) => {
    setExerciseLogs(prev => {
      const next = prev.map((ex, ei) => {
        if (ei !== exIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) =>
            si === setIndex ? { ...s, [field]: value } : s
          ),
        };
      });
      return next;
    });
  };

  const submitWorkout = async () => {
    if (!data) return;
    setError('');
    setSubmitting(true);
    try {
      await workoutApi.logWorkout({
        workoutDayId:    data.workoutDayId,
        durationMinutes: 60,
        notes:           '',
        isFreeWorkout:   false,
        exercises:       exerciseLogs,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to log workout. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full min-h-screen bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-primary" />
    </div>
  );

  // ── No plan state ─────────────────────────────────────────────────────────
  if (data && !data.hasPlan) {
    return (
      <div className="flex flex-col w-full p-6 space-y-6 bg-slate-50 min-h-full pb-24">
        <header className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <h1 className="text-xl font-bold text-brand-dark">{getDayName()}</h1>
          <p className="text-sm text-slate-400 mt-1">No plan selected</p>
        </header>

        <div className="bg-white p-8 rounded-3xl text-center border-2 border-dashed border-slate-200 space-y-4">
          <p className="text-4xl">🏋️</p>
          <div>
            <p className="font-bold text-brand-dark">No workout plan active</p>
            <p className="text-xs text-slate-400 mt-1">
              Choose a plan to get structured workouts, or log a free workout below.
            </p>
          </div>
          <button
            onClick={() => navigate('/plans')}
            className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold active:scale-95 transition-all"
          >
            Choose a Plan
          </button>
          <button
            onClick={() => navigate('/workout/free')}
            className="w-full py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold text-sm active:scale-95 transition-all"
          >
            Log Free Workout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full p-6 space-y-6 bg-slate-50 min-h-full pb-24">
      {/* Header */}
      <header className="flex justify-between items-center bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-brand-dark">{getDayName()}</h1>
          <p className="text-sm text-slate-500 font-medium uppercase tracking-wider mt-1">
            {data?.phase
              ? `Phase ${data.phase} · Week ${(data.weeksElapsed ?? 0) + 1}`
              : 'No Plan Active'}
          </p>
          {data?.focus && (
            <p className="text-xs text-brand-primary font-medium mt-0.5">{data.focus}</p>
          )}
        </div>
        <button
          onClick={() => navigate('/plans')}
          className="bg-brand-primary p-3 rounded-2xl shadow-md active:scale-90 transition-all"
        >
          <Plus className="w-6 h-6 text-white" />
        </button>
      </header>

      {/* Success banner */}
      {submitted && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 p-4 rounded-2xl">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <div>
            <p className="text-sm font-bold text-emerald-700">Workout Logged!</p>
            <p className="text-xs text-emerald-500">Great session today. Rest up and recover.</p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-100 p-4 rounded-2xl">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <p className="text-xs text-red-600 font-medium">{error}</p>
        </div>
      )}

      {/* Rest day */}
      {data?.isRestDay && (
        <div className="bg-white p-12 rounded-3xl text-center border-2 border-dashed border-slate-200">
          <p className="text-lg font-bold text-brand-dark">Rest Day 😴</p>
          <p className="text-xs text-slate-400 mt-2">
            Recovery is essential for Phase {data?.phase || 1} growth.
          </p>
        </div>
      )}

      {/* Exercise cards */}
      {!data?.isRestDay && exerciseLogs.length > 0 && (
        <section className="space-y-4">
          {exerciseLogs.map((exLog, exIndex) => {
            const ex = data.exercises[exIndex];
            return (
              <ExerciseCard
                key={exLog.exerciseId || exIndex}
                ex={ex}
                exIndex={exIndex}
                exerciseLogs={exLog}
                onSetChange={handleSetChange}
                submitted={submitted}
                restSeconds={ex.restSeconds || 60}
              />
            );
          })}

          {/* Progress summary */}
          {!submitted && (
            <div className="bg-white rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
              <p className="text-sm font-bold text-slate-600">
                {exerciseLogs.reduce((s, ex) => s + ex.sets.filter(set => set.isCompleted).length, 0)}
                {' / '}
                {exerciseLogs.reduce((s, ex) => s + ex.sets.length, 0)} sets completed
              </p>
              <button
                onClick={() => {
                  setExerciseLogs(prev => prev.map(ex => ({
                    ...ex,
                    sets: ex.sets.map(s => ({ ...s, isCompleted: true })),
                  })));
                }}
                className="text-xs font-bold text-brand-primary"
              >
                Mark all done
              </button>
            </div>
          )}

          {!submitted && (
            <button
              onClick={submitWorkout}
              disabled={submitting}
              className="w-full bg-brand-dark text-white py-4 rounded-2xl font-bold shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting
                ? <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                : <><Send className="w-5 h-5" /> Complete Session</>
              }
            </button>
          )}
        </section>
      )}
    </div>
  );
};

export default WorkoutToday;