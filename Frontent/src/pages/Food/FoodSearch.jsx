import { useState, useEffect } from 'react';
import { foodApi } from '../../api/foodApi';
import { Search, Plus, Utensils, Info } from 'lucide-react';

const FoodSearch = ({ onSelect }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.length >= 2) {
        setLoading(true);
        try {
          const data = await foodApi.search(query);
          setResults(data);
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      } else {
        setResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  return (
    <div className="flex flex-col w-full space-y-4">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search food (rice, egg, chicken...)"
          className="w-full p-4 pl-12 bg-white rounded-2xl border border-slate-100 shadow-sm outline-none focus:ring-2 focus:ring-brand-primary/20"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="space-y-3">
        {results.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item)}
            className="w-full bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-primary/10 rounded-xl">
                <Utensils className="w-5 h-5 text-brand-primary" />
              </div>
              <div className="text-left">
                <p className="font-bold text-brand-dark">{item.name}</p>
                <p className="text-xs text-slate-400">{item.caloriesPer100g} kcal · {item.proteinPer100g}g protein</p>
              </div>
            </div>
            <Plus className="w-5 h-5 text-slate-300" />
          </button>
        ))}
        
        {loading && <p className="text-center text-sm text-slate-400">Searching...</p>}
        {!loading && query.length >= 2 && results.length === 0 && (
          <p className="text-center text-sm text-slate-400">No food items found.</p>
        )}
      </div>
    </div>
  );
};

export default FoodSearch;