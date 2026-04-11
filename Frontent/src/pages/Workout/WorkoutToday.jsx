import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { workoutApi } from '../../api/workoutApi';
import { Dumbbell, Send, Plus, CheckCircle2 } from 'lucide-react';
import clsx from 'clsx';

const WorkoutToday = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [logs, setLogs] = useState([]);

  const getDayName = () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const jsDay = new Date().getDay();
    const fitosDay = jsDay === 0 ? 6 : jsDay - 1;
    return days[fitosDay];
  };

  useEffect(() => {
    const fetchWorkout = async () => {
      try {
        const result = await workoutApi.getToday();
        setData(result);

        // Pre-fill log entries with target values
        if (result.exercises) {
          setLogs(result.exercises.map(ex => ({
            exerciseId: ex.id,
            actualSets: ex.targetSets ?? '',
            actualReps: ex.targetReps ?? '',
            actualWeight: ex.targetWeight ?? '',
            notes: '',
          })));
        }

        // If already logged today, mark as done
        if (result.isLoggedToday) {
          setSubmitted(true);
        }
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load today\'s workout.');
      } finally {
        setLoading(false);
      }
    };
    fetchWorkout();
  }, []);

  const handleInputChange = (index, field, value) => {
    setLogs(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const submitWorkout = async () => {
    if (!data) return;
    setError('');
    setSubmitting(true);
    try {
      // FIX: workoutDayId comes from data.workout_day.id via workoutApi transform
      // workoutApi.getToday() does NOT expose workoutDayId — we need to add it.
      // See workoutApi.js fix — it now returns workoutDayId from data.workout_day.id
      await workoutApi.logWorkout({
        workoutDayId: data.workoutDayId,
        durationMinutes: 60,
        notes: '',
        sets: logs,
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
        </div>
        <button
          onClick={() => navigate('/plans')}
          className="bg-brand-primary p-3 rounded-2xl shadow-md active:scale-90 transition-all"
        >
          <Plus className="w-6 h-6 text-white" />
        </button>
      </header>

      {/* Already logged banner */}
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
        <p className="text-xs text-red-500 font-medium text-center bg-red-50 py-2.5 px-4 rounded-xl">
          {error}
        </p>
      )}

      {/* Exercise list */}
      <section className="space-y-4">
        {data?.exercises?.length > 0 ? (
          <>
            {data.exercises.map((ex, idx) => (
              <div
                key={ex.id}
                className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-base font-bold text-brand-dark">{ex.name}</h3>
                    {ex.notes && (
                      <p className="text-[10px] text-slate-400 mt-0.5 italic">{ex.notes}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <span className="text-[10px] font-bold text-brand-primary bg-brand-primary/5 px-2 py-1 rounded-lg block">
                      {ex.targetSets}×{ex.targetReps}
                    </span>
                    {ex.targetWeight > 0 && (
                      <span className="text-[10px] text-slate-400 block mt-1">
                        Target: {ex.targetWeight}kg
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 block mb-1">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      placeholder={ex.targetWeight || '—'}
                      value={logs[idx]?.actualWeight ?? ''}
                      disabled={submitted}
                      className="w-full p-3 bg-slate-50 rounded-xl border-none outline-none text-sm font-bold disabled:opacity-50"
                      onChange={(e) => handleInputChange(idx, 'actualWeight', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 block mb-1">
                      Reps (e.g. 12,12,10)
                    </label>
                    <input
                      type="text"
                      placeholder={ex.targetReps || '—'}
                      value={logs[idx]?.actualReps ?? ''}
                      disabled={submitted}
                      className="w-full p-3 bg-slate-50 rounded-xl border-none outline-none text-sm font-bold disabled:opacity-50"
                      onChange={(e) => handleInputChange(idx, 'actualReps', e.target.value)}
                    />
                  </div>
                </div>

                {/* Rest time hint */}
                {ex.restSeconds && (
                  <p className="text-[10px] text-slate-400">
                    Rest: {ex.restSeconds}s between sets
                  </p>
                )}
              </div>
            ))}

            {!submitted && (
              <button
                onClick={submitWorkout}
                disabled={submitting}
                className="w-full bg-brand-dark text-white py-4 rounded-2xl font-bold shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Complete Session
                  </>
                )}
              </button>
            )}
          </>
        ) : (
          <div className="bg-white p-12 rounded-3xl text-center border-2 border-dashed border-slate-200">
            <p className="text-lg font-bold text-brand-dark">Rest Day 😴</p>
            <p className="text-xs text-slate-400 mt-2">
              Recovery is essential for Phase {data?.phase || 1} growth.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

export default WorkoutToday;