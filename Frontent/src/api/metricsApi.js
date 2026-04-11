import axiosClient from './axiosClient';

export const journalApi = {
  saveToday: async (uiData) => {
    const payload = {
      work_done: uiData.workDone,
      challenges: uiData.challenges,
      new_learnings: uiData.newLearnings,
      mood: uiData.mood
    };
    const response = await axiosClient.post('/notes/save', payload);
    return response.data;
  },
  getToday: async () => {
    const response = await axiosClient.get('/notes/today');
    const data = response.data.note;
    return {
      workDone: data?.work_done || "",
      challenges: data?.challenges || "",
      newLearnings: data?.new_learnings || "",
      mood: data?.mood || "good",
      date: response.data.date
    };
  }
};

export const cardioApi = {
  log: async (uiData) => {
    const payload = {
      activity_type: uiData.activityType,
      duration_minutes: parseInt(uiData.durationMinutes),
      distance_km: uiData.distanceKm ? parseFloat(uiData.distanceKm) : null,
      notes: uiData.notes || ""
    };
    const response = await axiosClient.post('/cardio/log', payload);
    return response.data;
  },
  getToday: async () => {
    const response = await axiosClient.get('/cardio/today');
    return {
      totalCaloriesBurned: response.data.total_calories_burned,
      totalMinutes: response.data.total_minutes,
      sessions: response.data.entries || []
    };
  }
};

export const waterApi = {
  // amount_ml must be a positive integer — backend validates instanceof int
  log: async (amountMl) => {
    const response = await axiosClient.post('/water/log', { amount_ml: parseInt(amountMl) });
    return response.data;
  },
  getToday: async () => {
    const response = await axiosClient.get('/water/today');
    return {
      totalMl: response.data.total_ml,
      totalL: response.data.total_L,
      entries: response.data.entries || []
    };
  }
};

export const sleepApi = {
  log: async (uiData) => {
    // BUG FIX 1: Backend only accepts 'main' or 'nap' — 'night' is invalid
    // BUG FIX 2: Backend expects HH:MM strings, not datetime-local ISO strings
    //   datetime-local gives "2025-04-11T22:30" → we extract just "22:30"
    const toHHMM = (datetimeLocalValue) => {
      if (!datetimeLocalValue) return '';
      // If it's already HH:MM (time input), return as-is
      if (/^\d{2}:\d{2}$/.test(datetimeLocalValue)) return datetimeLocalValue;
      // If it's datetime-local format "YYYY-MM-DDTHH:MM", extract the time part
      return datetimeLocalValue.split('T')[1]?.slice(0, 5) || datetimeLocalValue;
    };

    const payload = {
      sleep_type: uiData.sleepType === 'night' ? 'main' : uiData.sleepType, // normalize 'night' → 'main'
      from_time: toHHMM(uiData.fromTime),
      to_time: toHHMM(uiData.toTime),
      date: uiData.date,
      notes: uiData.notes || ""
    };
    const response = await axiosClient.post('/sleep/log', payload);
    return response.data;
  },
  getToday: async () => {
    const response = await axiosClient.get('/sleep/today');
    return {
      totalHours: response.data.total_hours,
      entries: response.data.entries || []
    };
  }
};