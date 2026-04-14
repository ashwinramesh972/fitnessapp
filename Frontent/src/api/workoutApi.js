// src/api/workoutApi.js
import axiosClient from './axiosClient';

export const workoutApi = {
  getToday: async () => {
    const response = await axiosClient.get('/workout/today');
    const data = response.data;

    // Phase 2: no plan support
    if (!data.has_plan) {
      return {
        hasPlan:      false,
        workoutDayId: null,
        phase:        null,
        weeksElapsed: null,
        isLoggedToday: false,
        logId:        null,
        exercises:    [],
      };
    }

    return {
      hasPlan:      true,
      workoutDayId: data.workout_day?.id ?? null,
      phase:        data.phase,
      weeksElapsed: data.weeks_elapsed,
      isLoggedToday: data.already_logged,
      logId:        data.log_id,
      isRestDay:    data.workout_day?.is_rest_day ?? false,
      workoutType:  data.workout_day?.workout_type,
      focus:        data.workout_day?.focus,
      exercises: data.workout_day?.exercises?.map(ex => ({
        id:           ex.id,
        name:         ex.name,
        targetSets:   ex.sets,
        targetReps:   ex.reps,
        targetWeight: ex.weight_kg,
        restSeconds:  ex.rest_seconds,
        notes:        ex.notes,
        phase:        ex.phase,
      })) ?? [],
    };
  },

  /**
   * Phase 2: Log workout with per-set data.
   * uiData: {
   *   workoutDayId: number|null,
   *   durationMinutes: number,
   *   notes: string,
   *   isFreeWorkout: bool,
   *   exercises: [
   *     {
   *       exerciseId: number|null,
   *       exerciseName: string|null,   <- for free workouts
   *       targetSets: number,
   *       targetReps: string,
   *       targetWeight: number,
   *       sets: [
   *         { setNumber, actualReps, actualWeight, isCompleted }
   *       ]
   *     }
   *   ]
   * }
   */
  logWorkout: async (uiData) => {
    const payload = {
      workout_day_id:   uiData.workoutDayId || null,
      duration_minutes: uiData.durationMinutes,
      notes:            uiData.notes || '',
      is_free_workout:  uiData.isFreeWorkout ?? false,
      exercises: (uiData.exercises || []).map(ex => ({
        exercise_id:   ex.exerciseId    || null,
        exercise_name: ex.exerciseName  || null,
        target_sets:   ex.targetSets,
        target_reps:   ex.targetReps    ? String(ex.targetReps) : null,
        target_weight: ex.targetWeight  || null,
        sets: (ex.sets || []).map(s => ({
          set_number:    s.setNumber,
          actual_reps:   s.actualReps   != null ? parseInt(s.actualReps)   : null,
          actual_weight: s.actualWeight != null ? parseFloat(s.actualWeight) : null,
          is_completed:  s.isCompleted  ?? true,
          notes:         s.notes        || null,
        })),
      })),
    };
    const response = await axiosClient.post('/workout/log', payload);
    return response.data;
  },

  getHistory: async () => {
    const response = await axiosClient.get('/workout/history');
    return response.data;
  },

  /**
   * Phase 2: Get performance history for one exercise.
   * Returns array of { date, sets: [{ setNumber, actualReps, actualWeight }] }
   */
  getExerciseHistory: async (exerciseId, limit = 5) => {
    const response = await axiosClient.get(
      `/workout/exercise/${exerciseId}/history?limit=${limit}`
    );
    return response.data;
  },
};