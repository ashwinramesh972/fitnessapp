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
  const [error, setError] = useState('');

  const fetchTodayFood = async () => {
    try {
      setError('');
      const data = await foodApi.getToday();
      setTodayData(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load food data.');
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
    if (window.confirm('Remove this item?')) {
      try {
        await foodApi.deleteItem(itemId);
        fetchTodayFood();
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to delete item.');
      }
    }
  };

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
          <h1 className="text-xl font-bold text-brand-dark">Nutrition Tracker</h1>
          <p className="text-sm text-brand-primary font-bold">
            {todayData?.totalCalories || 0} / {todayData?.targetCalories || '—'} kcal
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('search')}
            className={clsx('p-3 rounded-2xl transition-all', activeTab === 'search' ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-400')}
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveTab('recs')}
            className={clsx('p-3 rounded-2xl transition-all', activeTab === 'recs' ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-400')}
          >
            <Star className="w-5 h-5" />
          </button>
        </div>
      </header>

      {error && (
        <p className="text-xs text-red-500 font-medium text-center bg-red-50 py-2.5 px-4 rounded-xl">
          {error}
        </p>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="space-y-6">
          {[1, 2].map((mNum) => {
            // FIX: API returns data.meals, not data.logs
            const mealData = todayData?.meals?.find(m => m.mealNumber === mNum);
            return (
              <div key={mNum} className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <div>
                    <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                      Meal {mNum}
                    </h2>
                    {mealData && (
                      <p className="text-xs text-slate-300 mt-0.5">
                        {mealData.totalCalories} kcal · {mealData.totalProtein}g protein
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => { setTargetMeal(mNum); setActiveTab('search'); }}
                    className="text-xs font-bold text-brand-primary flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>

                <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
                  {mealData?.items?.length > 0 ? (
                    mealData.items.map(item => (
                      <div key={item.id} className="flex justify-between items-center group">
                        <div>
                          {/* FIX: API returns item.name (mapped from food_name in foodApi.js) */}
                          <p className="font-bold text-brand-dark text-sm">{item.name}</p>
                          <p className="text-xs text-slate-400">
                            {item.grams}g · {item.protein}g protein
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-sm font-bold text-slate-600">{item.calories} kcal</span>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-2 text-slate-300 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center py-4 text-xs text-slate-400 italic">
                      No food logged for Meal {mNum}
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          {/* Daily Totals Summary */}
          {todayData?.meals?.length > 0 && (
            <div className="bg-brand-dark rounded-3xl p-5 text-white">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Daily Totals
              </p>
              <div className="grid grid-cols-4 gap-2 text-center">
                <MacroStat label="Calories" value={todayData.totalCalories} unit="kcal" color="text-white" />
                <MacroStat label="Protein" value={todayData.totalProtein} unit="g" color="text-blue-400" />
                <MacroStat label="Carbs" value={todayData.totalCarbs} unit="g" color="text-amber-400" />
                <MacroStat label="Fat" value={todayData.totalFat} unit="g" color="text-emerald-400" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search Tab */}
      {activeTab === 'search' && (
        <div className="space-y-4">
          <button
            onClick={() => setActiveTab('logs')}
            className="text-xs font-bold text-slate-400 flex items-center gap-1"
          >
            ← Back to Logs
          </button>
          <FoodSearch onSelect={(item) => openLogger(item, targetMeal)} />
        </div>
      )}

      {/* Recommendations Tab */}
      {activeTab === 'recs' && (
        <div className="space-y-4">
          <button
            onClick={() => setActiveTab('logs')}
            className="text-xs font-bold text-slate-400 flex items-center gap-1"
          >
            ← Back to Logs
          </button>
          <FoodRecommendations onSelect={(item) => openLogger(item, item.mealNumber)} />
        </div>
      )}

      {/* Log Modal */}
      {selectedItem && (
        <FoodLogModal
          item={selectedItem}
          mealNumber={targetMeal}
          onClose={() => setSelectedItem(null)}
          onSuccess={() => {
            setSelectedItem(null);
            setActiveTab('logs');
            fetchTodayFood();
          }}
        />
      )}
    </div>
  );
};

const MacroStat = ({ label, value, unit, color }) => (
  <div>
    <p className="text-[9px] font-bold text-slate-500 uppercase mb-1">{label}</p>
    <p className={`text-sm font-black tabular-nums ${color}`}>
      {(value || 0).toFixed(0)}<span className="text-[9px] font-normal ml-0.5">{unit}</span>
    </p>
  </div>
);

export default FoodPage;