import { useState } from 'react';
import { foodApi } from '../../api/foodApi';
import { X, Scale, Hash, Save } from 'lucide-react';

const FoodLogModal = ({ item, mealNumber, onClose, onSuccess }) => {
  const [quantity, setQuantity] = useState('');
  const [loading, setLoading] = useState(false);

  const useUnits = item.hasUnit && item.gramsPerUnit;

  const handleSave = async () => {
    if (!quantity || quantity <= 0) return alert("Please enter a valid amount");

    setLoading(true);
    try {
      const payload = {
        mealNumber: mealNumber,
        items: [
          {
            foodItemId: item.id,
            [useUnits ? 'units' : 'grams']: parseFloat(quantity)
          }
        ]
      };
      
      await foodApi.logMeal(payload);
      onSuccess();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to log food");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-100 flex items-end justify-center bg-brand-dark/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white rounded-t-[2.5rem] p-8 pb-32 shadow-2xl animate-in slide-in-from-bottom duration-300">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-brand-dark">{item.name}</h2>
            <p className="text-sm text-slate-500 font-medium">Adding to Meal {mealNumber}</p>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-100 rounded-full text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
            <div className="flex items-center gap-3 mb-4">
              {useUnits ? <Hash className="w-5 h-5 text-brand-primary" /> : <Scale className="w-5 h-5 text-brand-primary" />}
              <span className="text-sm font-bold text-slate-700 uppercase tracking-widest">
                {useUnits ? 'Quantity (Units)' : 'Weight (Grams)'}
              </span>
            </div>
            
            <input
              autoFocus
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={useUnits ? "e.g. 4" : "e.g. 150"}
              className="w-full bg-transparent text-4xl font-black text-brand-dark outline-none placeholder:text-slate-200"
            />
            
            {useUnits && (
              <p className="text-xs text-slate-400 mt-2 font-medium italic">
                Approx. {item.gramsPerUnit}g per unit
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-2xl text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Calories</p>
              <p className="text-lg font-bold text-brand-dark">
                {((item.caloriesPer100g / 100) * (useUnits ? (quantity * item.gramsPerUnit) : quantity) || 0).toFixed(0)}
              </p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Protein</p>
              <p className="text-lg font-bold text-brand-primary">
                {((item.proteinPer100g / 100) * (useUnits ? (quantity * item.gramsPerUnit) : quantity) || 0).toFixed(1)}g
              </p>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className="w-full py-5 bg-brand-dark text-white rounded-3xl font-bold shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <Save className="w-5 h-5" />}
            Log {useUnits ? 'Units' : 'Grams'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FoodLogModal;