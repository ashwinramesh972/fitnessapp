// src/pages/Food/AddCustomFoodModal.jsx
import { useState } from 'react';
import { foodApi } from '../../api/foodApi';
import { X, PlusCircle, Info } from 'lucide-react';

const AddCustomFoodModal = ({ prefillName = '', onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [form, setForm]       = useState({
    name:            prefillName,
    caloriesPer100g: '',
    proteinPer100g:  '',
    carbsPer100g:    '',
    fatPer100g:      '',
    servingGrams:    '',    // optional default serving
  });

  const set = (field, val) => setForm(f => ({ ...f, [field]: val }));

  const handleSave = async () => {
    setError('');
    if (!form.name.trim()) return setError('Food name is required.');
    if (!form.caloriesPer100g || parseFloat(form.caloriesPer100g) < 0) {
      return setError('Calories per 100g is required (enter 0 if unknown).');
    }

    setLoading(true);
    try {
      const result = await foodApi.addCustomFood({
        name:            form.name.trim(),
        caloriesPer100g: form.caloriesPer100g,
        proteinPer100g:  form.proteinPer100g  || null,
        carbsPer100g:    form.carbsPer100g    || null,
        fatPer100g:      form.fatPer100g      || null,
        servingGrams:    form.servingGrams    || null,
      });
      onSuccess?.(result.food);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add custom food.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Handle bar */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-slate-200 rounded-full" />
        </div>

        <div className="p-6 pb-10 space-y-5">
          {/* Header */}
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-800 leading-tight">Add Custom Food</h2>
              <p className="text-xs text-slate-400 mt-0.5">Nutrition values per 100g</p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Info tip */}
          <div className="flex items-start gap-2.5 bg-blue-50 border border-blue-100 rounded-2xl p-3">
            <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700">
              Find nutrition info on the product packaging or search online (e.g. "100g chicken breast nutrition").
              Only calories is required — others are optional.
            </p>
          </div>

          {/* Food name */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Food Name *
            </label>
            <input
              type="text"
              autoFocus
              value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder="e.g. Kerala Banana (Nendran)"
              className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all"
            />
          </div>

          {/* Nutrition grid */}
          <div className="grid grid-cols-2 gap-3">
            <NutritionInput
              label="Calories (kcal) *"
              value={form.caloriesPer100g}
              onChange={v => set('caloriesPer100g', v)}
              placeholder="e.g. 89"
            />
            <NutritionInput
              label="Protein (g)"
              value={form.proteinPer100g}
              onChange={v => set('proteinPer100g', v)}
              placeholder="e.g. 1.1"
            />
            <NutritionInput
              label="Carbs (g)"
              value={form.carbsPer100g}
              onChange={v => set('carbsPer100g', v)}
              placeholder="e.g. 23"
            />
            <NutritionInput
              label="Fat (g)"
              value={form.fatPer100g}
              onChange={v => set('fatPer100g', v)}
              placeholder="e.g. 0.3"
            />
          </div>

          {/* Optional serving size */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Default Serving Size (g) <span className="normal-case font-normal">(optional)</span>
            </label>
            <input
              type="number"
              value={form.servingGrams}
              onChange={e => set('servingGrams', e.target.value)}
              placeholder="e.g. 150 (for a medium piece)"
              className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all placeholder:text-slate-300"
            />
            <p className="text-[10px] text-slate-400 mt-1.5">
              If set, you can log by "1 serving" instead of grams.
            </p>
          </div>

          {/* Error */}
          {error && (
            <p className="text-xs text-red-500 font-medium text-center bg-red-50 py-2.5 px-4 rounded-xl">
              {error}
            </p>
          )}

          {/* Preview */}
          {form.caloriesPer100g && (
            <div className="bg-slate-50 rounded-2xl p-4 grid grid-cols-4 gap-2 text-center">
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Kcal</p>
                <p className="text-sm font-black text-slate-800">{form.caloriesPer100g || '—'}</p>
              </div>
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Protein</p>
                <p className="text-sm font-black text-blue-600">{form.proteinPer100g || '—'}g</p>
              </div>
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Carbs</p>
                <p className="text-sm font-black text-amber-600">{form.carbsPer100g || '—'}g</p>
              </div>
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Fat</p>
                <p className="text-sm font-black text-emerald-600">{form.fatPer100g || '—'}g</p>
              </div>
            </div>
          )}

          {/* Save */}
          <button
            onClick={handleSave}
            disabled={loading}
            className="w-full py-4 bg-brand-primary text-white rounded-2xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60"
          >
            {loading
              ? <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              : <><PlusCircle className="w-5 h-5" /> Save & Log Food</>}
          </button>
        </div>
      </div>
    </div>
  );
};

const NutritionInput = ({ label, value, onChange, placeholder }) => (
  <div>
    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
      {label}
    </label>
    <input
      type="number"
      step="0.1"
      min="0"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all placeholder:text-slate-300"
    />
  </div>
);

export default AddCustomFoodModal;