// src/pages/Stats/tabs/JournalTab.jsx
import { useMemo, useState } from 'react';
import { fmtDate, fmtDay, lastNDays } from '../../../api/statsApi';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import {
  BookOpen, Brain, Rocket, MessageSquare,
  ChevronDown, ChevronRight, Search, X,
} from 'lucide-react';

const MOODS = [
  { key: 'great', emoji: '😄', label: 'Great', color: '#10B981', bg: 'bg-emerald-100', text: 'text-emerald-700', pill: 'bg-emerald-500' },
  { key: 'good',  emoji: '🙂', label: 'Good',  color: '#3B82F6', bg: 'bg-blue-100',    text: 'text-blue-700',    pill: 'bg-blue-500'    },
  { key: 'okay',  emoji: '😐', label: 'Okay',  color: '#F59E0B', bg: 'bg-amber-100',   text: 'text-amber-700',   pill: 'bg-amber-400'   },
  { key: 'bad',   emoji: '😔', label: 'Bad',   color: '#EF4444', bg: 'bg-red-100',     text: 'text-red-600',     pill: 'bg-red-400'     },
];

const MOOD_MAP = { great: 4, good: 3, okay: 2, bad: 1 };

const JournalTab = ({ data }) => {
  const { notes } = data;

  const [expandedId,   setExpandedId]   = useState(null);
  const [searchQuery,  setSearchQuery]  = useState('');
  const [moodFilter,   setMoodFilter]   = useState(null); // null = all

  const noteLogs = useMemo(() => notes?.notes || [], [notes]);

  // ── Mood counts ───────────────────────────────────────────────────────────
  const moodCounts = useMemo(() => {
    const c = { great: 0, good: 0, okay: 0, bad: 0 };
    noteLogs.forEach(n => { if (n.mood && c[n.mood] !== undefined) c[n.mood]++; });
    return c;
  }, [noteLogs]);

  const dominantMood = useMemo(
    () => Object.entries(moodCounts).sort(([, a], [, b]) => b - a)[0]?.[0],
    [moodCounts]
  );

  const consistencyPct = noteLogs.length
    ? Math.round((noteLogs.filter(n => n.work_done || n.challenges || n.new_learnings).length / noteLogs.length) * 100)
    : 0;

  // ── Mood chart — last 21 days ─────────────────────────────────────────────
  const moodChartData = useMemo(() => {
    const byDate = {};
    noteLogs.forEach(n => { byDate[n.date] = n; });
    return lastNDays(21).map(d => ({
      date:  fmtDay(d),
      score: MOOD_MAP[byDate[d]?.mood] || 0,
      mood:  byDate[d]?.mood || null,
      color: MOODS.find(m => m.key === byDate[d]?.mood)?.color || '#E2E8F0',
    }));
  }, [noteLogs]);

  // ── Streak (consecutive days logged) ─────────────────────────────────────
  const streak = useMemo(() => {
    const dates = new Set(noteLogs.map(n => n.date));
    let s = 0;
    const d = new Date();
    for (let i = 0; i < 60; i++) {
      if (dates.has(d.toISOString().split('T')[0])) { s++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return s;
  }, [noteLogs]);

  // ── Filtered + searched list ──────────────────────────────────────────────
  const filteredNotes = useMemo(() => {
    let list = [...noteLogs];
    if (moodFilter) list = list.filter(n => n.mood === moodFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(n =>
        (n.work_done     || '').toLowerCase().includes(q) ||
        (n.challenges    || '').toLowerCase().includes(q) ||
        (n.new_learnings || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [noteLogs, moodFilter, searchQuery]);

  const moodTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    if (!d.mood) return null;
    const m = MOODS.find(m => m.key === d.mood);
    return (
      <div className="bg-slate-900 text-white rounded-xl px-3 py-2 text-xs shadow-xl">
        <p className="font-bold">{m?.emoji} {m?.label}</p>
      </div>
    );
  };

  return (
    <div className="space-y-5">

      {/* ── Summary hero ── */}
      <div className="bg-slate-900 rounded-3xl p-5 text-white">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
              Journal Entries
            </p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-black">{noteLogs.length}</span>
              <span className="text-slate-400 font-bold text-base">entries</span>
            </div>
          </div>
          <div className="text-right">
            {dominantMood && (
              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                MOODS.find(m => m.key === dominantMood)?.pill || 'bg-slate-600'
              } bg-opacity-20`}>
                <span>{MOODS.find(m => m.key === dominantMood)?.emoji}</span>
                <span className="capitalize">{dominantMood} days</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/8">
          <div className="text-center">
            <p className="text-2xl font-black">{streak}</p>
            <p className="text-[9px] text-slate-500 uppercase font-bold mt-0.5">Day streak</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-black">{consistencyPct}%</p>
            <p className="text-[9px] text-slate-500 uppercase font-bold mt-0.5">Detailed</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-black">{moodCounts.great + moodCounts.good}</p>
            <p className="text-[9px] text-slate-500 uppercase font-bold mt-0.5">Good days</p>
          </div>
        </div>
      </div>

      {/* ── Mood distribution chips ── */}
      <section>
        <SectionLabel text="Mood Breakdown" />
        <div className="grid grid-cols-4 gap-2">
          {MOODS.map(m => (
            <button
              key={m.key}
              onClick={() => setMoodFilter(moodFilter === m.key ? null : m.key)}
              className={`rounded-2xl p-3 text-center transition-all active:scale-95 ${
                moodFilter === m.key
                  ? `${m.bg} ring-2 ring-offset-1 ring-current ${m.text}`
                  : `${m.bg} ${m.text}`
              } ${dominantMood === m.key && !moodFilter ? 'ring-2 ring-offset-1 ring-current' : ''}`}
            >
              <p className="text-xl">{m.emoji}</p>
              <p className="text-lg font-black mt-0.5">{moodCounts[m.key]}</p>
              <p className="text-[9px] font-bold uppercase mt-0.5 opacity-70">{m.label}</p>
            </button>
          ))}
        </div>
        {moodFilter && (
          <button
            onClick={() => setMoodFilter(null)}
            className="mt-2 w-full flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-400 py-2 bg-slate-100 rounded-xl"
          >
            <X className="w-3 h-3" /> Clear filter
          </button>
        )}
      </section>

      {/* ── 21-day mood chart ── */}
      {noteLogs.length > 0 && (
        <section>
          <SectionLabel text="Mood Trend (21 days)" />
          <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
            <ResponsiveContainer width="100%" height={100}>
              <BarChart data={moodChartData} barSize={10} margin={{ top: 4, right: 4, left: -32, bottom: 0 }}>
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 9, fill: '#94A3B8' }}
                  axisLine={false} tickLine={false}
                  interval={2}
                />
                <YAxis domain={[0, 4]} hide />
                <Tooltip content={moodTooltip} />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {moodChartData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-50">
              {MOODS.map(m => (
                <div key={m.key} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                  <span className="text-[9px] text-slate-400">{m.label}</span>
                </div>
              ))}
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-slate-200" />
                <span className="text-[9px] text-slate-400">No entry</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Search + entries list ── */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <SectionLabel text={`All Entries (${filteredNotes.length})`} />
        </div>

        {/* Search bar */}
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search entries…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-200 transition-all shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {filteredNotes.length === 0 ? (
          <EmptyState
            icon="📔"
            text={searchQuery || moodFilter ? 'No entries match your filter' : 'No journal entries yet — start writing!'}
          />
        ) : (
          <div className="space-y-2">
            {filteredNotes.map(note => (
              <NoteCard
                key={note.id}
                note={note}
                isExpanded={expandedId === note.id}
                onToggle={() => setExpandedId(expandedId === note.id ? null : note.id)}
              />
            ))}
          </div>
        )}
      </section>

    </div>
  );
};

// ── Note card ─────────────────────────────────────────────────────────────────

const NoteCard = ({ note, isExpanded, onToggle }) => {
  const mood   = MOODS.find(m => m.key === note.mood);
  const isToday = note.date === new Date().toISOString().split('T')[0];

  // Preview: first non-empty field truncated
  const preview = (note.work_done || note.challenges || note.new_learnings || '').slice(0, 72);

  const hasContent = note.work_done || note.challenges || note.new_learnings;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 active:bg-slate-50 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          {/* Mood badge */}
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-xl ${mood?.bg || 'bg-slate-100'}`}>
            {mood?.emoji || '📔'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-bold text-slate-800 text-sm leading-tight">
                {fmtDate(note.date)}{isToday ? ' · Today' : ''}
              </p>
              {mood && (
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase ${mood.bg} ${mood.text}`}>
                  {mood.label}
                </span>
              )}
            </div>
            {preview ? (
              <p className="text-[11px] text-slate-400 mt-0.5 truncate pr-2">{preview}{preview.length === 72 ? '…' : ''}</p>
            ) : (
              <p className="text-[11px] text-slate-300 mt-0.5 italic">Mood only</p>
            )}
          </div>
        </div>
        <div className="shrink-0 ml-2">
          {isExpanded
            ? <ChevronDown  className="w-4 h-4 text-slate-300" />
            : <ChevronRight className="w-4 h-4 text-slate-300" />}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-slate-50 px-4 pb-5 pt-4 space-y-4">
          {note.work_done && (
            <JournalSection
              icon={<Rocket     className="w-3.5 h-3.5 text-blue-500" />}
              label="Work Done"
              text={note.work_done}
            />
          )}
          {note.challenges && (
            <JournalSection
              icon={<MessageSquare className="w-3.5 h-3.5 text-amber-500" />}
              label="Challenges"
              text={note.challenges}
            />
          )}
          {note.new_learnings && (
            <JournalSection
              icon={<Brain      className="w-3.5 h-3.5 text-emerald-500" />}
              label="New Learnings"
              text={note.new_learnings}
            />
          )}
          {!hasContent && (
            <p className="text-xs text-slate-400 italic text-center py-2">Only mood was recorded.</p>
          )}
        </div>
      )}
    </div>
  );
};

const JournalSection = ({ icon, label, text }) => (
  <div>
    <div className="flex items-center gap-1.5 mb-1.5">
      {icon}
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
    </div>
    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{text}</p>
  </div>
);

// ── Shared helpers ─────────────────────────────────────────────────────────────

const SectionLabel = ({ text }) => (
  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">{text}</p>
);

const EmptyState = ({ icon, text }) => (
  <div className="bg-white rounded-2xl p-10 text-center border border-slate-100">
    <p className="text-3xl mb-2">{icon}</p>
    <p className="text-sm text-slate-400 font-medium">{text}</p>
  </div>
);

export default JournalTab;