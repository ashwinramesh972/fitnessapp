import { useState, useEffect } from 'react';
import { journalApi } from '../../api/metricsApi';
import { Save, BookOpen, Brain, Rocket, MessageSquare, CheckCircle2, AlertCircle } from 'lucide-react';
import clsx from 'clsx';

const MOODS = [
  { value: 'great', label: '😄 Great' },
  { value: 'good',  label: '🙂 Good'  },
  { value: 'okay',  label: '😐 Okay'  },
  { value: 'bad',   label: '😔 Bad'   },
];

const JournalPage = () => {
  const [formData, setFormData] = useState({
    workDone:     '',
    challenges:   '',
    newLearnings: '',
    mood:         'good',
  });
  const [loading, setLoading]   = useState(true);
  const [saving,  setSaving]    = useState(false);
  // FIX: replace alert() with inline feedback state
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', msg: string }

  useEffect(() => {
    const fetchTodayNote = async () => {
      try {
        const data = await journalApi.getToday();
        setFormData({
          workDone:     data.workDone     || '',
          challenges:   data.challenges   || '',
          newLearnings: data.newLearnings || '',
          mood:         data.mood         || 'good',
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTodayNote();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await journalApi.saveToday(formData);
      setFeedback({ type: 'success', msg: 'Journal saved successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', msg: err.response?.data?.error || 'Failed to save journal.' });
    } finally {
      setSaving(false);
      // Auto-clear after 3 seconds
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-primary" />
    </div>
  );

  return (
    <div className="flex flex-col w-full min-h-full bg-slate-50 p-6 pb-28 space-y-6">
      {/* Header */}
      <header className="flex justify-between items-center bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-brand-dark">Daily Journal</h1>
          <p className="text-sm text-slate-500 font-medium tracking-wide">Reflect on your progress</p>
        </div>
        <div className="p-3 bg-brand-primary/10 rounded-2xl">
          <BookOpen className="w-6 h-6 text-brand-primary" />
        </div>
      </header>

      {/* Inline feedback banner */}
      {feedback && (
        <div className={clsx(
          'flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all',
          feedback.type === 'success'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
            : 'bg-red-50 text-red-600 border border-red-100'
        )}>
          {feedback.type === 'success'
            ? <CheckCircle2 className="w-4 h-4 shrink-0" />
            : <AlertCircle className="w-4 h-4 shrink-0" />}
          {feedback.msg}
        </div>
      )}

      <div className="space-y-4">
        {/* Mood selector */}
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-2 block">
            How's your mood?
          </label>
          <div className="grid grid-cols-4 gap-2">
            {MOODS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setFormData(f => ({ ...f, mood: value }))}
                className={clsx(
                  'py-3 rounded-2xl text-xs font-bold transition-all',
                  formData.mood === value
                    ? 'bg-brand-primary text-white shadow-md'
                    : 'bg-slate-50 text-slate-400'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Text fields */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-5">
          <JournalField
            icon={<Rocket className="w-4 h-4 text-brand-primary" />}
            label="Work Done"
            placeholder="What did you build or accomplish today?"
            value={formData.workDone}
            onChange={v => setFormData(f => ({ ...f, workDone: v }))}
          />
          <JournalField
            icon={<MessageSquare className="w-4 h-4 text-amber-500" />}
            label="Challenges"
            placeholder="Any blockers, bugs, or tough moments?"
            value={formData.challenges}
            onChange={v => setFormData(f => ({ ...f, challenges: v }))}
          />
          <JournalField
            icon={<Brain className="w-4 h-4 text-emerald-500" />}
            label="New Learnings"
            placeholder="What did you learn today?"
            value={formData.newLearnings}
            onChange={v => setFormData(f => ({ ...f, newLearnings: v }))}
          />
        </div>

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-5 bg-brand-dark text-white rounded-3xl font-bold shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
        >
          {saving
            ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            : <Save className="w-5 h-5" />}
          Save Today's Entry
        </button>
      </div>
    </div>
  );
};

const JournalField = ({ icon, label, placeholder, value, onChange }) => (
  <div className="space-y-2">
    <div className="flex items-center gap-2 text-brand-dark font-bold text-sm">
      {icon} {label}
    </div>
    <textarea
      className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none text-sm min-h-24 resize-none focus:ring-2 focus:ring-brand-primary/20 transition-all"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

export default JournalPage;