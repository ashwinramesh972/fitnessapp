import axiosClient from './axiosClient';

export const progressApi = {
  getDashboard: async () => {
    const response = await axiosClient.get('/progress/dashboard');
    const data = response.data;

    return {
      // BUG FIX: was reading data.tdee etc. — all calorie fields live under calorie_equation
      tdee:           data.calorie_equation?.tdee          || 0,
      caloriesIn:     data.calorie_equation?.calories_in   || 0,
      caloriesBurned: data.calorie_equation?.calories_burned || 0,
      netBalance:     data.calorie_equation?.net_balance   || 0,
      status:         data.calorie_equation?.on_track ? 'on_track' : 'over',

      // BUG FIX: was data.water_total_ml — lives under data.water.total_ml
      waterMl:        data.water?.total_ml   || 0,

      // BUG FIX: was data.sleep_total_hours — lives under data.sleep.total_hours
      sleepHours:     data.sleep?.total_hours || 0,

      // BUG FIX: was data.macros?.protein_g — this one was correct but macros key was right
      protein:        data.macros?.protein_g || 0,
      carbs:          data.macros?.carbs_g   || 0,
      fat:            data.macros?.fat_g     || 0,

      // BUG FIX: was data.latest_weight?.last_logged — lives under data.weight
      lastWeight:     data.weight?.last_logged    || 0,
      lastWeightDate: data.weight?.last_log_date  || null,

      // BUG FIX: was data.active_plan?.phase — lives under data.plan
      phase:          data.plan?.phase        || 1,
      week:           data.plan?.week_number  || 1,
      planName:       data.plan?.name         || null,

      // User info
      currentWeight:  data.user?.current_weight  || 0,
      targetWeight:   data.user?.target_weight   || 0,
      userName:       data.user?.name            || '',
    };
  },

  logWeight: async (weightKg, notes = "") => {
    const response = await axiosClient.post('/progress/weight', {
      weight: parseFloat(weightKg),
      notes: notes
    });
    return response.data;
  },

  getHistory: async () => {
    const response = await axiosClient.get('/progress/history');
    return response.data;
  }
};