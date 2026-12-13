// src/pages/Journal/JournalPage.jsx
import { useState, useEffect } from 'react';
import { journalApi } from '../../api/metricsApi';
import {
  BookOpen, Dumbbell, Utensils, User, Tag, Plus, X,
  Smile, Save, Trash2, ChevronDown, ChevronUp,
  CheckCircle2, AlertCircle, Edit3,
} from 'lucide-react';
import clsx from 'clsx';

// ── Journal type config ───────────────────────────────────────────────────────
const JOURNAL_TYPES = [
  { value: 'personal',  label: 'Personal',  icon: User,     color: 'bg-blue-100 text-blue-700',    dot: 'bg-blue-500'    },
  { value: 'workout',   label: 'Workout',   icon: Dumbbell, color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500'  },
  { value: 'food',      label: 'Food',      icon: Utensils, color: 'bg-emerald-100 text-emerald-700',dot: 'bg-emerald-500' },
  { value: 'custom',    label: 'Custom',    icon: Tag,      color: 'bg-purple-100 text-purple-700', dot: 'bg-purple-500'  },
];

const MOODS = [
  { value: 'great', emoji: '😄' },
  { value: 'good',  emoji: '🙂' },
  { value: 'okay',  emoji: '😐' },
  { value: 'bad',   emoji: '😔' },
];

const getTypeConfig = (type) =>
  JOURNAL_TYPES.find(t => t.value === type) || JOURNAL_TYPES[0];

// ── Add Entry Modal ───────────────────────────────────────────────────────────
const AddEntryModal = ({ onClose, onSuccess }) => {
  const [selectedType, setSelectedType] = useState('personal');
  const [customLabel, setCustomLabel]   = useState('');
  const [title, setTitle]               = useState('');
  const [content, setContent]           = useState('');
  const [saving, setSaving]             = useState(false);
  const [error, setError]               = useState('');

  const typeConfig = getTypeConfig(selectedType);
  const Icon = typeConfig.icon;

  const handleSave = async () => {
    setError('');
    if (selectedType === 'custom' && !customLabel.trim()) {
      return setError('Please enter a name for your custom journal.');
    }
    if (!content.trim() && !title.trim()) {
      return setError('Write something first!');
    }

    setSaving(true);
    try {
      await journalApi.addEntry({
        journalType:  selectedType,
        customLabel:  selectedType === 'custom' ? customLabel.trim() : null,
        title:        title.trim() || null,
        content:      content.trim(),
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl shadow-2xl max-h-[88vh] overflow-y-auto">
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-slate-200 rounded-full" />
        </div>

        <div className="p-6 pb-10 space-y-5">
          {/* Header */}
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-800">New Journal Entry</h2>
            <button onClick={onClose} className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Type selector */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Journal Type
            </p>
            <div className="grid grid-cols-2 gap-2">
              {JOURNAL_TYPES.map(t => {
                const TIcon = t.icon;
                return (
                  <button
                    key={t.value}
                    onClick={() => setSelectedType(t.value)}
                    className={clsx(
                      'flex items-center gap-2.5 p-3 rounded-2xl border-2 transition-all text-left',
                      selectedType === t.value
                        ? `${t.color} border-current`
                        : 'bg-slate-50 border-transparent text-slate-500',
                    )}
                  >
                    <TIcon className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-bold">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom label input */}
          {selectedType === 'custom' && (
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                Name Your Journal
              </label>
              <input
                type="text"
                autoFocus
                value={customLabel}
                onChange={e => setCustomLabel(e.target.value)}
                placeholder="e.g. Reading Log, Gratitude, Ideas"
                className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 transition-all"
              />
            </div>
          )}

          {/* Title (optional) */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Title <span className="normal-case font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={
                selectedType === 'workout' ? 'e.g. Crushed leg day 💪' :
                selectedType === 'food'    ? 'e.g. Tried new recipe' :
                'e.g. Big day today'
              }
              className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm text-slate-800 border border-slate-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all placeholder:text-slate-300"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              What happened?
            </label>
            <textarea
              autoFocus={selectedType !== 'custom'}
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder={
                selectedType === 'workout' ? 'How did the session feel? What went well? Any PRs?' :
                selectedType === 'food'    ? 'How was the food today? Any cravings? Energy levels?' :
                selectedType === 'custom'  ? 'Write your entry here...' :
                'How was your day? What\'s on your mind?'
              }
              rows={5}
              className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm text-slate-800 border border-slate-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all placeholder:text-slate-300 resize-none"
            />
          </div>

          {error && (
            <p className="text-xs text-red-500 font-medium text-center bg-red-50 py-2.5 px-4 rounded-xl">
              {error}
            </p>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className={clsx(
              'w-full py-4 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60',
              typeConfig.dot.replace('bg-', 'bg-').includes('blue') ? 'bg-blue-600' :
              typeConfig.dot.includes('orange')  ? 'bg-orange-500' :
              typeConfig.dot.includes('emerald') ? 'bg-emerald-600' :
              'bg-purple-600',
            )}
          >
            {saving
              ? <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              : <><Save className="w-4 h-4" /> Save Entry</>}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Entry Card ────────────────────────────────────────────────────────────────
const EntryCard = ({ entry, onDelete, onEdit }) => {
  const [expanded, setExpanded] = useState(false);
  const config  = getTypeConfig(entry.journalType);
  const Icon    = config.icon;
  const label   = entry.customLabel || config.label;
  const isToday = entry.date === new Date().toISOString().split('T')[0];

  const preview = (entry.content || '').slice(0, 100);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between p-4 text-left active:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${config.color}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${config.color}`}>
                {label}
              </span>
              {entry.loggedAt && (
                <span className="text-[9px] text-slate-400">{entry.loggedAt}</span>
              )}
            </div>
            {entry.title && (
              <p className="text-sm font-bold text-slate-800 mt-0.5 truncate">{entry.title}</p>
            )}
            {!entry.title && preview && (
              <p className="text-xs text-slate-500 mt-0.5 truncate">{preview}{preview.length === 100 ? '…' : ''}</p>
            )}
          </div>
        </div>
        {expanded
          ? <ChevronUp   className="w-4 h-4 text-slate-300 shrink-0 ml-2" />
          : <ChevronDown className="w-4 h-4 text-slate-300 shrink-0 ml-2" />}
      </button>

      {expanded && (
        <div className="border-t border-slate-50 px-4 pb-4 pt-3 space-y-3">
          {entry.content && (
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{entry.content}</p>
          )}
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => onEdit?.(entry)}
              className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-slate-600 px-3 py-1.5 bg-slate-50 rounded-xl transition-all"
            >
              <Edit3 className="w-3 h-3" /> Edit
            </button>
            <button
              onClick={() => onDelete?.(entry.id)}
              className="flex items-center gap-1.5 text-[10px] font-bold text-red-400 hover:text-red-600 px-3 py-1.5 bg-red-50 rounded-xl transition-all"
            >
              <Trash2 className="w-3 h-3" /> Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Main page ─────────────────────────────────────────────────────────────────
const JournalPage = () => {
  const [todayData, setTodayData]       = useState(null);
  const [loading, setLoading]           = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [feedback, setFeedback]         = useState(null);
  const [moodSaving, setMoodSaving]     = useState(false);
  const [filterType, setFilterType]     = useState(null);

  const fetchToday = async () => {
    try {
      const data = await journalApi.getTodayEntries();
      setTodayData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchToday(); }, []);

  const handleMoodSave = async (mood) => {
    setMoodSaving(true);
    try {
      await journalApi.saveMood(mood);
      setTodayData(prev => ({ ...prev, mood }));
      setFeedback({ type: 'success', msg: 'Mood saved!' });
    } catch (err) {
      setFeedback({ type: 'error', msg: 'Failed to save mood.' });
    } finally {
      setMoodSaving(false);
      setTimeout(() => setFeedback(null), 2500);
    }
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm('Delete this entry?')) return;
    try {
      await journalApi.deleteEntry(noteId);
      fetchToday();
    } catch (err) {
      alert('Failed to delete entry.');
    }
  };

  const filteredEntries = filterType
    ? (todayData?.entries || []).filter(e => e.journalType === filterType)
    : (todayData?.entries || []);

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
          <h1 className="text-xl font-bold text-brand-dark">Journal</h1>
          <p className="text-sm text-slate-500 font-medium">
            {todayData?.entries?.length || 0} entr{todayData?.entries?.length === 1 ? 'y' : 'ies'} today
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="p-3 bg-brand-primary text-white rounded-2xl shadow-lg shadow-brand-primary/20 active:scale-95 transition-all"
        >
          <Plus className="w-6 h-6" />
        </button>
      </header>

      {/* Feedback banner */}
      {feedback && (
        <div className={clsx(
          'flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium',
          feedback.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100',
        )}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {feedback.msg}
        </div>
      )}

      {/* Mood check-in */}
      <section className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-2 mb-4">
          <Smile className="w-4 h-4 text-amber-500" />
          <p className="text-sm font-bold text-slate-700">How are you feeling today?</p>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {MOODS.map(m => (
            <button
              key={m.value}
              disabled={moodSaving}
              onClick={() => handleMoodSave(m.value)}
              className={clsx(
                'flex flex-col items-center gap-1 py-3 rounded-2xl transition-all active:scale-95 disabled:opacity-50',
                todayData?.mood === m.value
                  ? 'bg-brand-primary text-white shadow-md'
                  : 'bg-slate-50 text-slate-400 hover:bg-slate-100',
              )}
            >
              <span className="text-2xl">{m.emoji}</span>
              <span className="text-[10px] font-bold capitalize">{m.value}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Filter pills */}
      {(todayData?.entries?.length || 0) > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          <button
            onClick={() => setFilterType(null)}
            className={clsx(
              'shrink-0 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all',
              !filterType ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-400',
            )}
          >
            All
          </button>
          {JOURNAL_TYPES.map(t => (
            <button
              key={t.value}
              onClick={() => setFilterType(f => f === t.value ? null : t.value)}
              className={clsx(
                'shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all',
                filterType === t.value ? `${t.color}` : 'bg-slate-100 text-slate-400',
              )}
            >
              <t.icon className="w-3 h-3" />
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Today's entries */}
      <section className="space-y-3">
        {filteredEntries.length > 0 ? (
          filteredEntries.map(entry => (
            <EntryCard
              key={entry.id}
              entry={entry}
              onDelete={handleDelete}
            />
          ))
        ) : (
          <div className="bg-white p-10 rounded-3xl text-center border-2 border-dashed border-slate-200 space-y-3">
            <p className="text-4xl">📔</p>
            <p className="text-sm font-bold text-slate-400">No entries yet today</p>
            <p className="text-xs text-slate-300">
              Tap <strong>+</strong> to add a workout, food, personal, or custom journal entry.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-6 py-3 bg-brand-primary text-white rounded-2xl font-bold text-sm active:scale-95 transition-all"
            >
              Write First Entry
            </button>
          </div>
        )}
      </section>

      {/* Add entry modal */}
      {showAddModal && (
        <AddEntryModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => { fetchToday(); }}
        />
      )}
    </div>
  );
};

export default JournalPage;