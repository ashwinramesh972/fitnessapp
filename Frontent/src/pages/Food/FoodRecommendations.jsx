import { useState, useEffect } from 'react';
import { foodApi } from '../../api/foodApi';
import { Star, ChevronRight } from 'lucide-react';

const FoodRecommendations = ({ onSelect }) => {
  const [data, setData] = useState({ meal1: [], meal2: [] });

  useEffect(() => {
    const fetchRecs = async () => {
      const result = await foodApi.getRecommendations();
      setData(result);
    };
    fetchRecs();
  }, []);

  const RecommendationList = ({ title, items, mealNumber }) => (
    <div className="space-y-3">
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">{title}</h3>
      {items.map((item) => (
        <button
          key={item.foodItemId}
          onClick={() => onSelect({ ...item, id: item.foodItemId, mealNumber })}
          className="w-full bg-white p-4 rounded-2xl border border-brand-primary/10 shadow-sm flex items-center justify-between border-l-4 border-l-brand-primary active:bg-slate-50 transition-all"
        >
          <div className="flex items-center gap-3">
            <Star className="w-4 h-4 text-brand-primary fill-brand-primary" />
            <div className="text-left">
              <p className="font-bold text-brand-dark leading-tight">{item.name}</p>
              <p className="text-[10px] text-brand-primary font-bold uppercase mt-0.5">{item.recommendedAmount}</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300" />
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <RecommendationList title="Meal 1: Breakfast" items={data.meal1} mealNumber={1} />
      <RecommendationList title="Meal 2: Dinner" items={data.meal2} mealNumber={2} />
    </div>
  );
};

export default FoodRecommendations;