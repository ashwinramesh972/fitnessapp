// src/api/metricsApi.js
import axiosClient from './axiosClient';

export const journalApi = {
  // ── Phase 2: mood check-in ─────────────────────────────────────────────────
  saveMood: async (mood) => {
    const response = await axiosClient.post('/notes/mood', { mood });
    return response.data;
  },
  getTodayMood: async () => {
    const response = await axiosClient.get('/notes/mood/today');
    return response.data.mood;
  },

  // ── Phase 2: journal entries ───────────────────────────────────────────────
  addEntry: async (uiData) => {
    /**
     * uiData: {
     *   journalType: 'workout' | 'food' | 'personal' | 'custom',
     *   customLabel?: string,
     *   title?: string,
     *   content: string,
     *   linkedWorkoutLogId?: number
     * }
     */
    const payload = {
      journal_type:           uiData.journalType,
      custom_label:           uiData.customLabel   || null,
      title:                  uiData.title         || null,
      content:                uiData.content       || '',
      linked_workout_log_id:  uiData.linkedWorkoutLogId || null,
    };
    const response = await axiosClient.post('/notes/entry', payload);
    return response.data;
  },

  updateEntry: async (noteId, uiData) => {
    const payload = {
      title:   uiData.title   || null,
      content: uiData.content || '',
    };
    const response = await axiosClient.patch(`/notes/entry/${noteId}`, payload);
    return response.data;
  },

  deleteEntry: async (noteId) => {
    const response = await axiosClient.delete(`/notes/entry/${noteId}`);
    return response.data;
  },

  getTodayEntries: async () => {
    const response = await axiosClient.get('/notes/today');
    const data = response.data;
    return {
      date:    data.date,
      mood:    data.mood,
      entries: (data.entries || []).map(_mapNote),
    };
  },

  getJournalHistory: async ({ page = 1, perPage = 20, type = null } = {}) => {
    const params = new URLSearchParams({ page, per_page: perPage });
    if (type) params.append('type', type);
    const response = await axiosClient.get(`/notes/journal?${params}`);
    const data = response.data;
    return {
      notes:   (data.notes || []).map(_mapNote),
      total:   data.total,
      page:    data.page,
      pages:   data.pages,
    };
  },

  // ── Legacy (Phase 1 compat) ────────────────────────────────────────────────
  saveToday: async (uiData) => {
    const payload = {
      work_done:     uiData.workDone,
      challenges:    uiData.challenges,
      new_learnings: uiData.newLearnings,
      mood:          uiData.mood,
    };
    const response = await axiosClient.post('/notes/save', payload);
    return response.data;
  },
  getToday: async () => {
    const response = await axiosClient.get('/notes/today');
    const data = response.data;
    // Merge legacy personal note fields
    const personalEntry = data.entries?.find(e => e.journalType === 'personal');
    return {
      workDone:     personalEntry?.work_done     || '',
      challenges:   personalEntry?.challenges    || '',
      newLearnings: personalEntry?.new_learnings || '',
      mood:         data.mood || 'good',
      date:         data.date,
    };
  },
};

export const cardioApi = {
  log: async (uiData) => {
    const payload = {
      activity_type:    uiData.activityType,
      duration_minutes: parseInt(uiData.durationMinutes),
      distance_km:      uiData.distanceKm ? parseFloat(uiData.distanceKm) : null,
      notes:            uiData.notes || '',
    };
    const response = await axiosClient.post('/cardio/log', payload);
    return response.data;
  },
  getToday: async () => {
    const response = await axiosClient.get('/cardio/today');
    return {
      totalCaloriesBurned: response.data.total_calories_burned,
      totalMinutes:        response.data.total_minutes,
      sessions:            response.data.entries || [],
    };
  },
};

export const waterApi = {
  log: async (amountMl) => {
    const response = await axiosClient.post('/water/log', { amount_ml: parseInt(amountMl) });
    return response.data;
  },
  remove: async (logId) => {
    const response = await axiosClient.delete(`/water/${logId}`);
    return response.data;
  },
  getToday: async () => {
    const response = await axiosClient.get('/water/today');
    return {
      totalMl: response.data.total_ml,
      totalL:  response.data.total_L,
      entries: response.data.entries || [],
    };
  },
};

export const sleepApi = {
  // ── Phase 2: tap-to-start/stop ─────────────────────────────────────────────
  startSleep: async () => {
    const response = await axiosClient.post('/sleep/start');
    return response.data;
  },
  endSleep: async () => {
    const response = await axiosClient.post('/sleep/end');
    return response.data;
  },
  getActiveSession: async () => {
    const response = await axiosClient.get('/sleep/active');
    return response.data;
  },

  // ── Manual log ─────────────────────────────────────────────────────────────
  log: async (uiData) => {
    const toHHMM = (v) => {
      if (!v) return '';
      if (/^\d{2}:\d{2}$/.test(v)) return v;
      return v.split('T')[1]?.slice(0, 5) || v;
    };
    const payload = {
      sleep_type: uiData.sleepType === 'night' ? 'main' : uiData.sleepType,
      from_time:  toHHMM(uiData.fromTime),
      to_time:    toHHMM(uiData.toTime),
      date:       uiData.date,
      notes:      uiData.notes || '',
    };
    const response = await axiosClient.post('/sleep/log', payload);
    return response.data;
  },

  deleteSleep: async (logId) => {
    const response = await axiosClient.delete(`/sleep/${logId}`);
    return response.data;
  },

  getToday: async () => {
    const response = await axiosClient.get('/sleep/today');
    return {
      totalHours:    response.data.total_hours,
      activeSession: response.data.active_session,
      entries:       response.data.entries || [],
    };
  },
};

// ── Private mapper ─────────────────────────────────────────────────────────────

const _mapNote = (n) => ({
  id:                   n.id,
  date:                 n.date,
  journalType:          n.journal_type,
  customLabel:          n.custom_label,
  title:                n.title,
  content:              n.content,
  // Legacy
  workDone:             n.work_done,
  challenges:           n.challenges,
  newLearnings:         n.new_learnings,
  mood:                 n.mood,
  loggedAt:             n.logged_at,
  linkedWorkoutLogId:   n.linked_workout_log_id,
});