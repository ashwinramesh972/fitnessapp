import { useState } from 'react';
import { sleepApi } from '../../api/metricsApi';
import { X, Moon, Sun } from 'lucide-react';

const SleepLogModal = ({ onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    // BUG FIX: backend only accepts 'main' | 'nap' — default to 'main' (not 'night')
    sleepType: 'main',
    // BUG FIX: use empty string for time inputs (type="time" gives HH:MM directly)
    fromTime: '',
    toTime: '',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const handleSave = async () => {
    setError('');
    if (!formData.fromTime || !formData.toTime) {
      return setError('Please enter both sleep and wake times.');
    }
    setLoading(true);
    try {
      await sleepApi.log(formData);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to log sleep. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const types = [
    { value: 'main', label: 'Night Sleep', icon: Moon },
    { value: 'nap',  label: 'Nap',         icon: Sun  },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl shadow-2xl animate-in slide-in-from-bottom duration-300">
        {/* Handle bar */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-slate-200 rounded-full" />
        </div>

        <div className="p-6 pb-10">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-2xl flex items-center justify-center">
                <Moon className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800 leading-tight">Log Sleep</h2>
                <p className="text-xs text-slate-400">Track your recovery</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-5">
            {/* Sleep type toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
              {types.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setFormData(f => ({ ...f, sleepType: value }))}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    formData.sleepType === value
                      ? 'bg-white text-purple-600 shadow-sm'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>

            {/* Time inputs — type="time" gives HH:MM directly, which is what the backend expects */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-0.5">
                  Fell Asleep
                </label>
                <input
                  type="time"
                  value={formData.fromTime}
                  onChange={(e) => setFormData(f => ({ ...f, fromTime: e.target.value }))}
                  className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 transition-all"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-0.5">
                  Woke Up
                </label>
                <input
                  type="time"
                  value={formData.toTime}
                  onChange={(e) => setFormData(f => ({ ...f, toTime: e.target.value }))}
                  className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 transition-all"
                />
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-0.5">
                Date
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData(f => ({ ...f, date: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 transition-all"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-0.5">
                Notes <span className="normal-case font-normal">(optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Slept well, woke up refreshed"
                value={formData.notes}
                onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm text-slate-800 border border-slate-200 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 transition-all placeholder:text-slate-300"
              />
            </div>

            {/* Error */}
            {error && (
              <p className="text-xs text-red-500 font-medium text-center bg-red-50 py-2.5 px-4 rounded-xl">
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              onClick={handleSave}
              disabled={loading}
              className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-bold text-sm shadow-lg shadow-purple-200 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Moon className="w-4 h-4" />
                  Save Sleep
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SleepLogModal;