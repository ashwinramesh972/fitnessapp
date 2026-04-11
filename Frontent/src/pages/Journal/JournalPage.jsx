import { useState, useEffect } from 'react';
import { journalApi } from '../../api/metricsApi';
import { Save, BookOpen, Brain, Rocket, MessageSquare } from 'lucide-react';
import clsx from 'clsx';

const JournalPage = () => {
  const [formData, setFormData] = useState({
    workDone: '',
    challenges: '',
    newLearnings: '',
    mood: 'good'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchTodayNote = async () => {
      try {
        const data = await journalApi.getToday();
        setFormData({
          workDone: data.workDone || '',
          challenges: data.challenges || '',
          newLearnings: data.newLearnings || '',
          mood: data.mood || 'good'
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
    try {
      await journalApi.saveToday(formData);
      alert("Journal updated!");
    } catch (err) {
      alert("Failed to save journal");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-primary"></div></div>;

  return (
    <div className="flex flex-col w-full min-h-full bg-slate-50 p-6 pb-28 space-y-6">
      <header className="flex justify-between items-center bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-brand-dark">Daily Journal</h1>
          <p className="text-sm text-slate-500 font-medium tracking-wide">Reflect on your progress</p>
        </div>
        <div className="p-3 bg-brand-primary/10 rounded-2xl">
          <BookOpen className="w-6 h-6 text-brand-primary" />
        </div>
      </header>

      <div className="space-y-4">
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-2 block">How's your mood?</label>
          <div className="grid grid-cols-4 gap-2">
            {['great', 'good', 'okay', 'bad'].map((m) => (
              <button
                key={m}
                onClick={() => setFormData({ ...formData, mood: m })}
                className={clsx(
                  "py-3 rounded-2xl text-xs font-bold capitalize transition-all",
                  formData.mood === m ? "bg-brand-primary text-white shadow-md" : "bg-slate-50 text-slate-400"
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-brand-dark font-bold text-sm">
              <Rocket className="w-4 h-4 text-brand-primary" /> Work Done
            </div>
            <textarea
              className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none text-sm min-h-25 resize-none"
              placeholder="What did you build today?"
              value={formData.workDone}
              onChange={(e) => setFormData({ ...formData, workDone: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-brand-dark font-bold text-sm">
              <MessageSquare className="w-4 h-4 text-amber-500" /> Challenges
            </div>
            <textarea
              className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none text-sm min-h-25 resize-none"
              placeholder="Any blockers or bugs?"
              value={formData.challenges}
              onChange={(e) => setFormData({ ...formData, challenges: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-brand-dark font-bold text-sm">
              <Brain className="w-4 h-4 text-emerald-500" /> New Learnings
            </div>
            <textarea
              className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none text-sm min-h-25 resize-none"
              placeholder="What did you learn today?"
              value={formData.newLearnings}
              onChange={(e) => setFormData({ ...formData, newLearnings: e.target.value })}
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-5 bg-brand-dark text-white rounded-3xl font-bold shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
        >
          {saving ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <Save className="w-5 h-5" />}
          Save Today's Entry
        </button>
      </div>
    </div>
  );
};

export default JournalPage;