import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { workoutApi } from '../../api/workoutApi';
import { Dumbbell, CheckCircle2, Timer, Plus, Send } from 'lucide-react';

const WorkoutToday = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]); // Stores your "Achieved" data

  const getDayName = () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const jsDay = new Date().getDay();
    const fitosDay = jsDay === 0 ? 6 : jsDay - 1; 
    return days[fitosDay];
  };

  useEffect(() => {
    const fetchWorkout = async () => {
      try {
        const result = await workoutApi.getToday();
        setData(result);
        // Initialize logs with target values as defaults
        if (result.exercises) {
          setLogs(result.exercises.map(ex => ({
            exerciseId: ex.id,
            actualSets: ex.targetSets,
            actualReps: "", // User will type "12,12,12"
            actualWeight: ex.targetWeight,
            notes: ""
          })));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchWorkout();
  }, []);

  const handleInputChange = (index, field, value) => {
    const newLogs = [...logs];
    newLogs[index][field] = value;
    setLogs(newLogs);
  };

  const submitWorkout = async () => {
    try {
      await workoutApi.logWorkout({
        workoutDayId: data.workoutDayId, // Ensure this is in your API response
        durationMinutes: 60,
        sets: logs
      });
      alert("Workout Logged Successfully!");
      navigate('/');
    } catch (err) {
      alert("Error logging workout");
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-primary"></div></div>;

  return (
    <div className="flex flex-col w-full p-6 space-y-6 bg-slate-50 min-h-full pb-24">
      <header className="flex justify-between items-center bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-brand-dark">{getDayName()}</h1>
          <p className="text-sm text-slate-500 font-medium uppercase tracking-wider mt-1">
            {data?.phase ? `Phase ${data.phase} • Week ${data.weeksElapsed + 1}` : 'No Plan Active'}
          </p>
        </div>
        <button onClick={() => navigate('/plans')} className="bg-brand-primary p-3 rounded-2xl shadow-md active:scale-90 transition-all"><Plus className="w-6 h-6 text-white" /></button>
      </header>

      <section className="space-y-6">
        {data?.exercises?.length > 0 ? (
          <>
            {data.exercises.map((ex, idx) => (
              <div key={ex.id} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-bold text-brand-dark">{ex.name}</h3>
                  <span className="text-xs font-bold text-brand-primary bg-brand-primary/5 px-2 py-1 rounded-lg">Target: {ex.targetWeight}kg</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Actual Weight (kg)</label>
                    <input 
                      type="number" 
                      placeholder={ex.targetWeight}
                      className="w-full p-3 bg-slate-50 rounded-xl border-none outline-none text-sm font-bold"
                      onChange={(e) => handleInputChange(idx, 'actualWeight', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Reps (e.g. 12,12,10)</label>
                    <input 
                      type="text" 
                      placeholder={ex.targetReps}
                      className="w-full p-3 bg-slate-50 rounded-xl border-none outline-none text-sm font-bold"
                      onChange={(e) => handleInputChange(idx, 'actualReps', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
            
            <button 
              onClick={submitWorkout}
              className="w-full bg-brand-dark text-white py-4 rounded-2xl font-bold shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <Send className="w-5 h-5" /> Complete Session
            </button>
          </>
        ) : (
          <div className="bg-white p-12 rounded-3xl text-center border-2 border-dashed border-slate-200">
            <p className="text-lg font-bold text-brand-dark">Rest Day 😴</p>
            <p className="text-xs text-slate-400 mt-2">Recovery is essential for Phase {data?.phase || 1} growth.</p>
          </div>
        )}
      </section>
    </div>
  );
};

export default WorkoutToday;