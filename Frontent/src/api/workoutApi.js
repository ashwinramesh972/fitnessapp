import axiosClient from './axiosClient';

export const workoutApi = {
  getToday: async () => {
    const response = await axiosClient.get('/workout/today');
    const data = response.data;
    return {
      phase: data.phase,
      weeksElapsed: data.weeks_elapsed,
      isLoggedToday: data.already_logged,
      logId: data.log_id,
      exercises: data.workout_day?.exercises?.map(ex => ({
        id: ex.id,
        name: ex.name,
        targetSets: ex.target_sets,
        targetReps: ex.target_reps,
        targetWeight: ex.target_weight
      })) || []
    };
  },

  logWorkout: async (uiData) => {
    const payload = {
      workout_day_id: uiData.workoutDayId,
      duration_minutes: uiData.durationMinutes,
      notes: uiData.notes || "",
      sets: uiData.sets.map(set => ({
        exercise_id: set.exerciseId,
        actual_sets: parseInt(set.actualSets),
        actual_reps: Array.isArray(set.actualReps) ? set.actualReps.join(',') : set.actualReps,
        actual_weight: parseFloat(set.actualWeight),
        notes: set.notes || ""
      }))
    };
    const response = await axiosClient.post('/workout/log', payload);
    return response.data;
  },

  getHistory: async () => {
    const response = await axiosClient.get('/workout/history');
    return response.data;
  }
};