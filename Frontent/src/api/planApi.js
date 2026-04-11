import axiosClient from './axiosClient';



export const planApi = {
  getActivePlan: async () => {
    const response = await axiosClient.get('/plan/active');
    const data = response.data;

    return {
      phase:        data.user_plan?.phase         || 1,
      weeksElapsed: data.user_plan?.weeks_elapsed || 0,
      startDate:    data.user_plan?.start_date    || null,

      plan: data.plan || null,

      today: data.today ? {
        id:          data.today.id,
        workoutType: data.today.workout_type,
        focus:       data.today.focus,
        isRestDay:   data.today.is_rest_day,
        exercises:   data.today.exercises || []
      } : null,
    };
  },

  getAllPlans: async () => {
    const response = await axiosClient.get('/plan/all');
    return response.data.map(plan => ({
      id:            plan.id,
      name:          plan.name,
      description:   plan.description,
      durationWeeks: plan.duration_weeks,
      goal:          plan.goal
    }));
  },

  switchPlan: async (planId) => {
    const response = await axiosClient.post('/plan/switch', { plan_id: planId });
    return response.data;
  }
};