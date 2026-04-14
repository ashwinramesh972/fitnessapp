// src/pages/Food/FoodSearch.jsx
import { useState, useEffect } from 'react';
import { foodApi } from '../../api/foodApi';
import { Search, Plus, Utensils, Star, PlusCircle } from 'lucide-react';

const FoodSearch = ({ onSelect, onNotFound }) => {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const delay = setTimeout(async () => {
      if (query.length >= 2) {
        setLoading(true);
        setSearched(false);
        try {
          const data = await foodApi.search(query);
          setResults(data);
        } catch (err) {
          console.error(err);
          setResults([]);
        } finally {
          setLoading(false);
          setSearched(true);
        }
      } else {
        setResults([]);
        setSearched(false);
      }
    }, 300);

    return () => clearTimeout(delay);
  }, [query]);

  const noResults = searched && !loading && results.length === 0 && query.length >= 2;

  return (
    <div className="flex flex-col w-full space-y-4">
      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search food (rice, egg, chicken...)"
          className="w-full p-4 pl-12 bg-white rounded-2xl border border-slate-100 shadow-sm outline-none focus:ring-2 focus:ring-brand-primary/20"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      {/* Results */}
      <div className="space-y-3">
        {results.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item)}
            className="w-full bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${item.isCustom ? 'bg-amber-100' : 'bg-brand-primary/10'}`}>
                {item.isCustom
                  ? <Star className="w-5 h-5 text-amber-500" />
                  : <Utensils className="w-5 h-5 text-brand-primary" />}
              </div>
              <div className="text-left">
                <p className="font-bold text-brand-dark">{item.name}</p>
                <p className="text-xs text-slate-400">
                  {item.caloriesPer100g} kcal · {item.proteinPer100g}g protein per 100g
                  {item.isCustom && <span className="ml-1 text-amber-500 font-semibold">· Custom</span>}
                </p>
              </div>
            </div>
            <Plus className="w-5 h-5 text-slate-300 shrink-0" />
          </button>
        ))}

        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-primary" />
          </div>
        )}

        {/* No results — offer to add custom */}
        {noResults && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm text-center space-y-4">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
              <Utensils className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <p className="font-bold text-slate-700">
                No results for "<span className="text-brand-primary">{query}</span>"
              </p>
              <p className="text-xs text-slate-400 mt-1">
                It's not in the database yet — you can add it yourself.
              </p>
            </div>
            <button
              onClick={() => onNotFound?.(query)}
              className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <PlusCircle className="w-5 h-5" />
              Add "{query}" manually
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FoodSearch;