import { useState, useEffect } from 'react';
import { foodApi } from '../../api/foodApi';
import { Star, ChevronRight, AlertCircle, RefreshCw } from 'lucide-react';

const FoodRecommendations = ({ onSelect }) => {
  const [data, setData] = useState({ meal1: [], meal2: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchRecs = async () => {
      try {
        setError('');
        const result = await foodApi.getRecommendations();
        setData(result);
      } catch (err) {
        // 404 means no active plan — show a friendly message
        if (err.response?.status === 404) {
          setError('No active plan found. Switch to a plan first.');
        } else {
          setError('Failed to load recommendations.');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchRecs();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-12">
      <div className="animate-spin rounded-full h-8 w-8 border-b-4 border-brand-primary" />
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
      <div className="p-3 bg-amber-50 rounded-full">
        <AlertCircle className="w-6 h-6 text-amber-500" />
      </div>
      <p className="text-sm text-slate-500 font-medium">{error}</p>
    </div>
  );

  const RecommendationList = ({ title, items, mealNumber }) => {
    if (!items || items.length === 0) return null;
    return (
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">
          {title}
        </h3>
        {items.map((item) => (
          <button
            key={item.foodItemId}
            onClick={() => onSelect({ ...item, id: item.foodItemId, mealNumber })}
            className="w-full bg-white p-4 rounded-2xl border border-brand-primary/10 shadow-sm flex items-center justify-between border-l-4 border-l-brand-primary active:bg-slate-50 transition-all"
          >
            <div className="flex items-center gap-3">
              <Star className="w-4 h-4 text-brand-primary fill-brand-primary shrink-0" />
              <div className="text-left">
                <p className="font-bold text-brand-dark leading-tight">{item.name}</p>
                {/* FIX: API maps 'notes' field (e.g. "4 whole eggs"), not 'recommendedAmount' */}
                {item.notes && (
                  <p className="text-[10px] text-brand-primary font-bold uppercase mt-0.5">
                    {item.notes}
                  </p>
                )}
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {item.caloriesPer100g} kcal · {item.proteinPer100g}g protein per 100g
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <RecommendationList title="Meal 1 · Breakfast" items={data.meal1} mealNumber={1} />
      <RecommendationList title="Meal 2 · Dinner" items={data.meal2} mealNumber={2} />
      {data.meal1.length === 0 && data.meal2.length === 0 && (
        <div className="text-center py-8 text-xs text-slate-400 italic">
          No recommendations found for your active plan.
        </div>
      )}
    </div>
  );
};

export default FoodRecommendations;