// src/api/statsApi.js
import axiosClient from './axiosClient';

// ── Date helpers ──────────────────────────────────────────────────────────────

/** Return ISO strings for the last N days (oldest → newest) */
export const lastNDays = (n) => {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
};

/** "Apr 12" */
export const fmtDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

/** "Mon", "Tue" etc */
export const fmtDay = (iso) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { weekday: 'short' });
};

/** Average of an array, 0 if empty */
export const avg = (arr) =>
  arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

/** Group an array of objects (each with a .date ISO string) by ISO week "YYYY-Www" */
export const groupByWeek = (items) => {
  const map = {};
  items.forEach(item => {
    if (!item.date) return;
    const d    = new Date(item.date + 'T00:00:00');
    const year = d.getFullYear();
    // ISO week number
    const jan4 = new Date(year, 0, 4);
    const week = Math.ceil(((d - jan4) / 86400000 + jan4.getDay() + 1) / 7);
    const key  = `${year}-W${String(week).padStart(2, '0')}`;
    if (!map[key]) map[key] = [];
    map[key].push(item);
  });
  return map;
};

// ── API calls ─────────────────────────────────────────────────────────────────

export const statsApi = {
  /**
   * Fetch everything needed by StatsPage in one parallel burst.
   * Returns a single object consumed by all tab components.
   */
  fetchAll: async () => {
    const [
      dashboardRes,
      workoutRes,
      cardioRes,
      sleepRes,
      weightRes,
      foodHistoryRes,
      notesRes,
    ] = await Promise.allSettled([
      axiosClient.get('/progress/dashboard'),
      axiosClient.get('/workout/history'),
      axiosClient.get('/cardio/history'),
      axiosClient.get('/sleep/history'),
      axiosClient.get('/progress/history'),
      axiosClient.get('/food/history?days=60'),
      axiosClient.get('/notes/history?per_page=60'),
    ]);

    const safe = (res) => (res.status === 'fulfilled' ? res.value.data : null);

    const dashboard    = safe(dashboardRes);
    const workouts     = safe(workoutRes);
    const cardio       = safe(cardioRes);
    const sleep        = safe(sleepRes);
    const weight       = safe(weightRes);
    const foodHistory  = safe(foodHistoryRes);
    const notes        = safe(notesRes);

    return {
      // Raw backend shapes
      dashboard,          // /progress/dashboard response
      workouts,           // array of workout logs
      cardio,             // array of cardio logs
      sleep,              // array of sleep logs
      weight,             // { start_weight, target_weight, logs[], chart_data[] }
      foodHistory,        // { days, history: [ { date, total_calories, meals[] } ] }
      notes,              // { notes[], total, ... }
    };
  },
};