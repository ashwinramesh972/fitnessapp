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

      // FIX: expose workoutDayId so WorkoutToday.jsx can pass it to logWorkout
      workoutDayId: data.workout_day?.id ?? null,

      exercises: data.workout_day?.exercises?.map(ex => ({
        id: ex.id,
        name: ex.name,
        targetSets: ex.sets,       // backend returns 'sets' not 'target_sets' from workout control
        targetReps: ex.reps,       // backend returns 'reps' not 'target_reps'
        targetWeight: ex.weight_kg,
        restSeconds: ex.rest_seconds,
        notes: ex.notes,
        phase: ex.phase,
      })) ?? [],
    };
  },

  logWorkout: async (uiData) => {
    const payload = {
      workout_day_id: uiData.workoutDayId,
      duration_minutes: uiData.durationMinutes,
      notes: uiData.notes || '',
      sets: uiData.sets.map(set => ({
        exercise_id: set.exerciseId,
        actual_sets: set.actualSets ? parseInt(set.actualSets) : null,
        actual_reps: Array.isArray(set.actualReps)
          ? set.actualReps.join(',')
          : String(set.actualReps || ''),
        actual_weight: set.actualWeight ? parseFloat(set.actualWeight) : null,
        notes: set.notes || '',
      })),
    };
    const response = await axiosClient.post('/workout/log', payload);
    return response.data;
  },

  getHistory: async () => {
    const response = await axiosClient.get('/workout/history');
    return response.data;
  },
};