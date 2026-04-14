// src/pages/Food/FoodPage.jsx
import { useState, useEffect } from 'react';
import { foodApi } from '../../api/foodApi';
import FoodSearch from './FoodSearch';
import FoodRecommendations from './FoodRecommendations';
import FoodLogModal from './FoodLogModal';
import AddCustomFoodModal from './AddCustomFoodModal';
import { Utensils, Search, Star, Trash2, Plus, ChevronDown, ChevronUp, UtensilsCrossed } from 'lucide-react';
import clsx from 'clsx';

// Meal labels for 5 possible meals
const MEAL_LABELS = [
  'Meal 1',
  'Meal 2',
  'Meal 3',
  'Pre-workout',
  'Post-workout / Snack',
];

const FoodPage = () => {
  const [activeTab, setActiveTab]       = useState('logs');
  const [todayData, setTodayData]       = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [targetMeal, setTargetMeal]     = useState(1);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [expandedMeals, setExpandedMeals] = useState({ 1: true, 2: true });
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customPrefill, setCustomPrefill]    = useState(''); // search query that found no results

  const fetchTodayFood = async () => {
    try {
      setError('');
      const data = await foodApi.getToday();
      setTodayData(data);
    } catch (err) {
      setError('Failed to load food data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTodayFood(); }, []);

  const openLogger = (item, mealNum = targetMeal) => {
    setSelectedItem(item);
    setTargetMeal(mealNum);
  };

  const handleDelete = async (itemId) => {
    if (!window.confirm('Remove this item?')) return;
    try {
      await foodApi.deleteItem(itemId);
      fetchTodayFood();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete item.');
    }
  };

  const toggleMeal = (mNum) => {
    setExpandedMeals(prev => ({ ...prev, [mNum]: !prev[mNum] }));
  };

  // All meal numbers logged today
  const loggedMealNumbers = todayData?.meals?.map(m => m.mealNumber) || [];
  // Next available meal slot
  const nextMealNumber = Math.min(5, Math.max(...loggedMealNumbers, 0) + 1);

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
            {(todayData?.totalCalories || 0).toFixed(0)} kcal logged today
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

      {/* ── Logs Tab ─────────────────────────────────────────────────────────── */}
      {activeTab === 'logs' && (
        <div className="space-y-4">

          {/* Meals 1-5 */}
          {[1, 2, 3, 4, 5].map((mNum) => {
            const mealData = todayData?.meals?.find(m => m.mealNumber === mNum);
            if (!mealData && mNum > nextMealNumber) return null; // hide future slots

            const isExpanded = expandedMeals[mNum] !== false;
            const label = mealData?.mealLabel || MEAL_LABELS[mNum - 1] || `Meal ${mNum}`;

            return (
              <div key={mNum} className="space-y-2">
                {/* Meal header */}
                <div className="flex justify-between items-center px-1">
                  <button
                    onClick={() => toggleMeal(mNum)}
                    className="flex items-center gap-2"
                  >
                    <h2 className="text-sm font-bold text-slate-700">{label}</h2>
                    {mealData && (
                      <span className="text-[10px] text-slate-400">
                        {mealData.totalCalories.toFixed(0)} kcal · {mealData.totalProtein.toFixed(1)}g P
                      </span>
                    )}
                    {isExpanded
                      ? <ChevronUp   className="w-3.5 h-3.5 text-slate-400" />
                      : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                  </button>
                  <button
                    onClick={() => {
                      setTargetMeal(mNum);
                      setActiveTab('search');
                    }}
                    className="text-xs font-bold text-brand-primary flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>

                {isExpanded && (
                  <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
                    {mealData?.items?.length > 0 ? (
                      mealData.items.map(item => (
                        <div key={item.id} className="flex justify-between items-center">
                          <div>
                            <p className="font-bold text-brand-dark text-sm">{item.name}</p>
                            <p className="text-xs text-slate-400">
                              {item.grams}g · {item.protein?.toFixed(1)}g protein
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-sm font-bold text-slate-600">{item.calories?.toFixed(0)} kcal</span>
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
                        No food logged for {label} yet
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Add another meal button */}
          {loggedMealNumbers.length > 0 && nextMealNumber <= 5 && (
            <button
              onClick={() => {
                setTargetMeal(nextMealNumber);
                setActiveTab('search');
              }}
              className="w-full py-4 bg-white border-2 border-dashed border-slate-200 rounded-3xl text-sm font-bold text-slate-400 flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add {MEAL_LABELS[nextMealNumber - 1] || `Meal ${nextMealNumber}`}
            </button>
          )}

          {/* Daily Totals */}
          {todayData?.meals?.length > 0 && (
            <div className="bg-brand-dark rounded-3xl p-5 text-white">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Daily Totals</p>
              <div className="grid grid-cols-4 gap-2 text-center">
                <MacroStat label="Calories" value={todayData.totalCalories}  unit="kcal" color="text-white"      />
                <MacroStat label="Protein"  value={todayData.totalProtein}   unit="g"    color="text-blue-400"   />
                <MacroStat label="Carbs"    value={todayData.totalCarbs}     unit="g"    color="text-amber-400"  />
                <MacroStat label="Fat"      value={todayData.totalFat}       unit="g"    color="text-emerald-400"/>
              </div>
            </div>
          )}

          {(!todayData?.meals || todayData.meals.length === 0) && (
            <div className="bg-white p-10 rounded-3xl text-center border-2 border-dashed border-slate-200">
              <p className="text-4xl mb-3">🍽️</p>
              <p className="text-sm font-bold text-slate-400">No food logged today</p>
              <p className="text-xs text-slate-300 mt-1">Tap Search or ⭐ to add food</p>
            </div>
          )}
        </div>
      )}

      {/* ── Search Tab ──────────────────────────────────────────────────────── */}
      {activeTab === 'search' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setActiveTab('logs')}
              className="text-xs font-bold text-slate-400 flex items-center gap-1"
            >
              ← Back to Logs
            </button>
            <span className="text-xs text-slate-400 font-medium">
              Adding to: <strong className="text-slate-700">{MEAL_LABELS[targetMeal - 1]}</strong>
            </span>
          </div>

          <FoodSearch
            onSelect={(item) => openLogger(item, targetMeal)}
            onNotFound={(query) => {
              setCustomPrefill(query);
              setShowCustomModal(true);
            }}
          />
        </div>
      )}

      {/* ── Recommendations Tab ─────────────────────────────────────────────── */}
      {activeTab === 'recs' && (
        <div className="space-y-4">
          <button
            onClick={() => setActiveTab('logs')}
            className="text-xs font-bold text-slate-400 flex items-center gap-1"
          >
            ← Back to Logs
          </button>
          <FoodRecommendations onSelect={(item) => openLogger(item, item.mealNumber || targetMeal)} />
        </div>
      )}

      {/* ── Log Modal ─────────────────────────────────────────────────────────── */}
      {selectedItem && (
        <FoodLogModal
          item={selectedItem}
          mealNumber={targetMeal}
          mealLabel={MEAL_LABELS[targetMeal - 1]}
          onClose={() => setSelectedItem(null)}
          onSuccess={() => {
            setSelectedItem(null);
            setActiveTab('logs');
            fetchTodayFood();
          }}
        />
      )}

      {/* ── Add Custom Food Modal ─────────────────────────────────────────────── */}
      {showCustomModal && (
        <AddCustomFoodModal
          prefillName={customPrefill}
          onClose={() => setShowCustomModal(false)}
          onSuccess={(newFood) => {
            setShowCustomModal(false);
            // Immediately open log modal for the new food
            openLogger({ ...newFood, id: newFood.id }, targetMeal);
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