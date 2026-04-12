// src/pages/Stats/StatsPage.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import { statsApi } from '../../api/statsApi';

// Tab sub-pages
import OverviewTab  from './tabs/OverviewTab';
import WorkoutTab   from './tabs/WorkoutTab';
import NutritionTab from './tabs/NutritionTab';
import BodyTab      from './tabs/BodyTab';
import RecoveryTab  from './tabs/RecoveryTab';
import JournalTab   from './tabs/JournalTab';

// Icons
import {
  LayoutDashboard, Dumbbell, Utensils, Scale, Moon, BookOpen,
} from 'lucide-react';

const TABS = [
  { id: 'overview',  label: 'Overview',  icon: LayoutDashboard },
  { id: 'workout',   label: 'Workout',   icon: Dumbbell        },
  { id: 'nutrition', label: 'Nutrition', icon: Utensils        },
  { id: 'body',      label: 'Body',      icon: Scale           },
  { id: 'recovery',  label: 'Recovery',  icon: Moon            },
  { id: 'journal',   label: 'Journal',   icon: BookOpen        },
];

const StatsPage = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [allData,   setAllData]   = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const pillRef = useRef(null);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await statsApi.fetchAll();
      setAllData(data);
    } catch (e) {
      setError('Failed to load stats.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Scroll active pill into view on tab change
  useEffect(() => {
    if (pillRef.current) {
      const active = pillRef.current.querySelector('[data-active="true"]');
      active?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeTab]);

  const renderTab = () => {
    if (!allData) return null;
    switch (activeTab) {
      case 'overview':  return <OverviewTab  data={allData} />;
      case 'workout':   return <WorkoutTab   data={allData} />;
      case 'nutrition': return <NutritionTab data={allData} />;
      case 'body':      return <BodyTab      data={allData} onRefresh={() => loadData(true)} />;
      case 'recovery':  return <RecoveryTab  data={allData} />;
      case 'journal':   return <JournalTab   data={allData} />;
      default:          return null;
    }
  };

  return (
    <div className="flex flex-col w-full min-h-full bg-slate-50">

      {/* ── Top bar ── */}
      <div className="bg-white border-b border-slate-100 px-4 pt-4 pb-0 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div>
            <h1 className="text-lg font-black text-slate-800 tracking-tight leading-none">Stats</h1>
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-widest mt-0.5">
              Your full history
            </p>
          </div>
        </div>

        {/* Horizontal scrollable pill nav */}
        <div
          ref={pillRef}
          className="flex gap-1 overflow-x-auto pb-3 -mx-4 px-4"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {TABS.map(tab => {
            const Icon     = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                data-active={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold
                  whitespace-nowrap transition-all shrink-0
                  ${isActive
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600'
                  }
                `}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Content area ── */}
      <div className="flex-1 overflow-y-auto pb-28">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
              <p className="text-xs text-slate-400 font-medium">Loading your stats...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-64 px-6 gap-4">
            <p className="text-sm text-red-400 text-center">{error}</p>
            <button
              onClick={() => loadData()}
              className="px-6 py-3 bg-slate-800 text-white rounded-2xl text-sm font-bold active:scale-95 transition-all"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {renderTab()}
          </div>
        )}
      </div>

    </div>
  );
};

export default StatsPage;