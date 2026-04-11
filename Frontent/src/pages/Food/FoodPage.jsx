import { useState, useEffect } from 'react';
import { foodApi } from '../../api/foodApi';
import FoodSearch from './FoodSearch';
import FoodRecommendations from './FoodRecommendations';
import FoodLogModal from './FoodLogModal';
import { Utensils, Search, Star, Trash2, Plus } from 'lucide-react';
import clsx from 'clsx';

const FoodPage = () => {
  const [activeTab, setActiveTab] = useState('logs'); // 'logs' | 'search' | 'recs'
  const [todayData, setTodayData] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [targetMeal, setTargetMeal] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchTodayFood = async () => {
    try {
      const data = await foodApi.getToday();
      setTodayData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTodayFood(); }, []);

  const openLogger = (item, mealNum = 1) => {
    setSelectedItem(item);
    setTargetMeal(mealNum);
  };

  const handleDelete = async (itemId) => {
    if (window.confirm("Remove this item?")) {
      await foodApi.deleteItem(itemId);
      fetchTodayFood();
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-primary"></div></div>;

  return (
    <div className="flex flex-col w-full min-h-full bg-slate-50 p-6 pb-24 space-y-6">
      <header className="flex justify-between items-center bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-brand-dark">Nutrition Tracker</h1>
          <p className="text-sm text-brand-primary font-bold">{todayData?.totalCalories || 0} / {todayData?.targetCalories || '—'} kcal</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setActiveTab('search')} className={clsx("p-3 rounded-2xl transition-all", activeTab === 'search' ? "bg-brand-primary text-white" : "bg-slate-100 text-slate-400")}><Search className="w-5 h-5" /></button>
          <button onClick={() => setActiveTab('recs')} className={clsx("p-3 rounded-2xl transition-all", activeTab === 'recs' ? "bg-brand-primary text-white" : "bg-slate-100 text-slate-400")}><Star className="w-5 h-5" /></button>
        </div>
      </header>

      {/* Conditional Rendering based on Tabs */}
      {activeTab === 'logs' && (
        <div className="space-y-6">
          {[1, 2].map((mNum) => {
            const mealLog = todayData?.logs?.find(l => l.mealNumber === mNum);
            return (
              <div key={mNum} className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Meal {mNum}</h2>
                  <button onClick={() => { setTargetMeal(mNum); setActiveTab('search'); }} className="text-xs font-bold text-brand-primary flex items-center gap-1"><Plus className="w-3 h-3"/> Add</button>
                </div>
                
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
                  {mealLog?.items?.length > 0 ? (
                    mealLog.items.map(item => (
                      <div key={item.id} className="flex justify-between items-center group">
                        <div>
                          <p className="font-bold text-brand-dark text-sm">{item.name}</p>
                          <p className="text-xs text-slate-400">{item.amountDisplay} · {item.protein}g P</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-sm font-bold text-slate-600">{item.calories} kcal</span>
                          <button onClick={() => handleDelete(item.id)} className="p-2 text-slate-300 hover:text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center py-4 text-xs text-slate-400 italic">No food logged for Meal {mNum}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'search' && (
        <div className="space-y-4">
          <button onClick={() => setActiveTab('logs')} className="text-xs font-bold text-slate-400 flex items-center gap-1">← Back to Logs</button>
          <FoodSearch onSelect={(item) => openLogger(item, targetMeal)} />
        </div>
      )}

      {activeTab === 'recs' && (
        <div className="space-y-4">
          <button onClick={() => setActiveTab('logs')} className="text-xs font-bold text-slate-400 flex items-center gap-1">← Back to Logs</button>
          <FoodRecommendations onSelect={(item) => openLogger(item, item.mealNumber)} />
        </div>
      )}

      {/* The Global Logger Modal */}
      {selectedItem && (
        <FoodLogModal 
          item={selectedItem} 
          mealNumber={targetMeal} 
          onClose={() => setSelectedItem(null)} 
          onSuccess={() => { setSelectedItem(null); setActiveTab('logs'); fetchTodayFood(); }}
        />
      )}
    </div>
  );
};

export default FoodPage;