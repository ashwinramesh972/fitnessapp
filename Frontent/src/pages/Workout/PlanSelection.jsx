import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { planApi } from '../../api/planApi';
import { ChevronRight, Award } from 'lucide-react';

const PlanSelection = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const data = await planApi.getAllPlans();
        setPlans(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlans();
  }, []);

  const handleSelectPlan = async (planId) => {
    try {
      await planApi.switchPlan(planId);
      navigate('/');
    } catch (err) {
      if (err.response?.status === 409) {
        alert("This plan is already active!");
        navigate('/');
      } else {
        alert("Error switching plan");
      }
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-primary"></div>
    </div>
  );

  return (
    <div className="flex flex-col w-full h-full p-6 space-y-6 bg-slate-50">
      <h1 className="text-2xl font-bold text-brand-dark">Choose Your Plan</h1>
      <div className="space-y-4">
        {plans.map((plan) => (
          <button key={plan.id} onClick={() => handleSelectPlan(plan.id)} className="w-full bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between text-left active:scale-[0.98] transition-all">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-brand-primary/10 rounded-2xl"><Award className="w-6 h-6 text-brand-primary" /></div>
              <div>
                <h3 className="font-bold text-lg text-brand-dark">{plan.name}</h3>
                <p className="text-sm text-slate-500 font-medium">{plan.durationWeeks} Weeks • {plan.goal}</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default PlanSelection;