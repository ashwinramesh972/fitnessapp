import { useState, useEffect } from 'react';
import { cardioApi } from '../../api/metricsApi';
import { Flame, Clock, MapPin, Plus, X, ChevronDown } from 'lucide-react';
import clsx from 'clsx';

const ACTIVITIES = [
  { value: 'walk',    label: 'Walk',    emoji: '🚶', met: 3.5 },
  { value: 'jog',     label: 'Jog',     emoji: '🏃', met: 7.0 },
  { value: 'run',     label: 'Run',     emoji: '💨', met: 9.8 },
  { value: 'cricket', label: 'Cricket', emoji: '🏏', met: 4.8 },
  { value: 'cycling', label: 'Cycling', emoji: '🚴', met: 6.0 },
  { value: 'other',   label: 'Other',   emoji: '⚡', met: 4.0 },
];

const CardioPage = () => {
  const [todayData, setTodayData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    activityType: 'walk',
    durationMinutes: '',
    distanceKm: '',
    notes: '',
  });

  const fetchToday = async () => {
    try {
      const data = await cardioApi.getToday();
      setTodayData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchToday(); }, []);

  const handleLog = async () => {
    if (!formData.durationMinutes || formData.durationMinutes <= 0) {
      setError('Please enter a valid duration.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await cardioApi.log(formData);
      setShowModal(false);
      setFormData({ activityType: 'walk', durationMinutes: '', distanceKm: '', notes: '' });
      fetchToday();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to log cardio.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedActivity = ACTIVITIES.find(a => a.value === formData.activityType);

  if (loading) return (
    <div className="flex items-center justify-center h-full min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-primary" />
    </div>
  );

  return (
    <div className="flex flex-col w-full min-h-full bg-slate-50 p-6 pb-24 space-y-6">
      {/* Header */}
      <header className="flex justify-between items-center bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-brand-dark">Cardio Tracker</h1>
          <p className="text-sm text-slate-500 font-medium">
            {todayData?.totalCaloriesBurned || 0} kcal burned today
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="p-3 bg-brand-primary text-white rounded-2xl shadow-lg shadow-brand-primary/20 active:scale-95 transition-all"
        >
          <Plus className="w-6 h-6" />
        </button>
      </header>

      {/* Summary Card */}
      <div className="bg-brand-dark rounded-3xl p-6 text-white">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
          Today's Burn
        </p>
        <div className="flex items-baseline gap-1.5 mb-4">
          <span className="text-4xl font-black tabular-nums">
            {(todayData?.totalCaloriesBurned || 0).toFixed(0)}
          </span>
          <span className="text-base font-bold text-slate-400">kcal</span>
        </div>
        <div className="flex items-center gap-4 pt-4 border-t border-white/10">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-bold text-slate-300">
              {todayData?.totalMinutes || 0} min
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400" />
            <span className="text-sm font-bold text-orange-400">
              {todayData?.sessions?.length || 0} session{todayData?.sessions?.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Activity Type Quick Picker */}
      <div className="grid grid-cols-3 gap-2">
        {ACTIVITIES.map(act => (
          <button
            key={act.value}
            onClick={() => { setFormData(f => ({ ...f, activityType: act.value })); setShowModal(true); }}
            className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center gap-1 active:scale-95 transition-all"
          >
            <span className="text-xl">{act.emoji}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase">{act.label}</span>
            <span className="text-[9px] text-slate-300">MET {act.met}</span>
          </button>
        ))}
      </div>

      {/* Today's Sessions */}
      {todayData?.sessions?.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">
            Today's Sessions
          </h3>
          {todayData.sessions.map((session, i) => {
            const act = ACTIVITIES.find(a => a.value === session.activity_type);
            return (
              <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{act?.emoji || '⚡'}</span>
                  <div>
                    <p className="font-bold text-brand-dark text-sm capitalize">
                      {session.activity_type}
                    </p>
                    <p className="text-xs text-slate-400">
                      {session.duration_minutes} min
                      {session.distance_km ? ` · ${session.distance_km}km` : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-brand-dark">{(session.calories_burned || 0).toFixed(0)}</p>
                  <p className="text-[10px] text-slate-400">kcal</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(!todayData?.sessions || todayData.sessions.length === 0) && (
        <div className="bg-white p-10 rounded-3xl text-center border-2 border-dashed border-slate-200">
          <p className="text-4xl mb-3">🏃</p>
          <p className="text-sm font-bold text-slate-400">No cardio logged yet today</p>
          <p className="text-xs text-slate-300 mt-1">Tap + to log a session</p>
        </div>
      )}

      {/* Log Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
        >
          <div className="w-full max-w-md bg-white rounded-t-3xl shadow-2xl">
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 bg-slate-200 rounded-full" />
            </div>

            <div className="p-6 pb-10 space-y-5">
              {/* Modal Header */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-2xl flex items-center justify-center">
                    <Flame className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 leading-tight">Log Cardio</h2>
                    <p className="text-xs text-slate-400">Track your burn</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Activity Type */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-0.5">
                  Activity
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {ACTIVITIES.map(act => (
                    <button
                      key={act.value}
                      onClick={() => setFormData(f => ({ ...f, activityType: act.value }))}
                      className={clsx(
                        'flex flex-col items-center gap-1 py-2.5 rounded-xl text-xs font-bold transition-all',
                        formData.activityType === act.value
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-400'
                      )}
                    >
                      <span>{act.emoji}</span>
                      {act.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-0.5">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 45"
                  value={formData.durationMinutes}
                  onChange={(e) => setFormData(f => ({ ...f, durationMinutes: e.target.value }))}
                  className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all"
                />
              </div>

              {/* Distance (optional) */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-0.5">
                  Distance (km) <span className="normal-case font-normal">(optional)</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 3.5"
                  value={formData.distanceKm}
                  onChange={(e) => setFormData(f => ({ ...f, distanceKm: e.target.value }))}
                  className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-0.5">
                  Notes <span className="normal-case font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Morning jog, felt good"
                  value={formData.notes}
                  onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))}
                  className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm text-slate-800 border border-slate-200 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all placeholder:text-slate-300"
                />
              </div>

              {/* Estimated calories preview */}
              {formData.durationMinutes > 0 && (
                <div className="bg-orange-50 rounded-xl px-4 py-3 flex justify-between items-center">
                  <span className="text-xs font-bold text-orange-600 uppercase tracking-widest">
                    Est. Burn
                  </span>
                  <span className="text-lg font-black text-orange-600">
                    ~{Math.round((selectedActivity?.met || 4) * 85 * (formData.durationMinutes / 60))} kcal
                  </span>
                </div>
              )}

              {error && (
                <p className="text-xs text-red-500 font-medium text-center bg-red-50 py-2.5 px-4 rounded-xl">
                  {error}
                </p>
              )}

              {/* Submit */}
              <button
                onClick={handleLog}
                disabled={submitting}
                className="w-full py-4 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-orange-200 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Flame className="w-4 h-4" />
                    Log Cardio
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CardioPage;