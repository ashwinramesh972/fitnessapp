import { useState, useEffect } from 'react';
import { progressApi } from '../../api/progressApi';
import { LineChart, TrendingDown, Scale, Plus, History } from 'lucide-react';

const ProgressPage = () => {
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [weight, setWeight] = useState('');
  const [showLog, setShowLog] = useState(false);

  const fetchHistory = async () => {
    try {
      const data = await progressApi.getHistory();
      setHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(); }, []);

  const handleLogWeight = async () => {
    if (!weight || weight <= 0) return alert("Enter valid weight");
    try {
      await progressApi.logWeight(weight);
      alert("Weight logged and TDEE recalculated!");
      setWeight('');
      setShowLog(false);
      fetchHistory();
    } catch (err) {
      alert(err.response?.data?.error || "Error logging weight");
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-primary"></div></div>;

  return (
    <div className="flex flex-col w-full min-h-full bg-slate-50 p-6 pb-28 space-y-6">
      <header className="flex justify-between items-center bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-brand-dark">Progress</h1>
          <p className="text-sm text-slate-500 font-medium tracking-wide">Track your transformation</p>
        </div>
        <button 
          onClick={() => setShowLog(!showLog)}
          className="p-3 bg-brand-primary text-white rounded-2xl shadow-lg shadow-brand-primary/20 active:scale-95 transition-all"
        >
          <Plus className="w-6 h-6" />
        </button>
      </header>

      {showLog && (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 animate-in fade-in zoom-in duration-200">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-2 block">Current Weight (kg)</label>
          <div className="flex gap-3">
            <input
              type="number"
              className="flex-1 p-4 bg-slate-50 rounded-2xl border-none outline-none text-lg font-bold"
              placeholder="e.g. 83.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
            <button 
              onClick={handleLogWeight}
              className="bg-brand-dark text-white px-6 rounded-2xl font-bold active:scale-95 transition-all"
            >
              Log
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Start</p>
          <p className="text-xl font-black text-brand-dark">{history?.start_weight} kg</p>
        </div>
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 border-l-4 border-l-brand-primary">
          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Target</p>
          <p className="text-xl font-black text-brand-primary">{history?.target_weight} kg</p>
        </div>
      </div>

      <div className="bg-brand-dark p-6 rounded-4xl text-white shadow-xl flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Current Status</p>
          <div className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-brand-primary" />
            <span className="text-2xl font-black">
              {history?.logs?.length > 0 ? history.logs[history.logs.length - 1].weight : history?.start_weight} kg
            </span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Total Loss</p>
          <p className="text-lg font-bold text-brand-primary">
            -{((history?.start_weight || 0) - (history?.logs?.length > 0 ? history.logs[history.logs.length - 1].weight : history?.start_weight || 0)).toFixed(1)} kg
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
          <History className="w-3 h-3" /> Log History
        </h3>
        <div className="space-y-3">
          {history?.logs?.map((log, idx) => (
            <div key={idx} className="bg-white p-4 rounded-2xl border border-slate-100 flex justify-between items-center">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Week {log.week_number || idx + 1}</p>
                <p className="text-sm font-medium text-slate-500">{new Date(log.date).toLocaleDateString()}</p>
              </div>
              <p className="text-lg font-black text-brand-dark">{log.weight} kg</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProgressPage;