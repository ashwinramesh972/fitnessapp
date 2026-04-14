// src/api/authApi.js
import axiosClient from './axiosClient';

const formatUser = (user) => {
  if (!user) return null;
  return {
    id:       user.id,
    username: user.username,
    details: {
      firstName:     user.details?.first_name,
      lastName:      user.details?.last_name,
      email:         user.details?.email,
      age:           user.details?.age,
      height:        user.details?.height,
      startWeight:   user.details?.start_weight,
      currentWeight: user.details?.current_weight,
      targetWeight:  user.details?.target_weight,
      activityLevel: user.details?.activity_level,
      tdee:          user.details?.tdee,
      bmr:           user.details?.bmr,
      calorieTarget: user.details?.calorie_target,
      waterGoalMl:   user.details?.water_goal_ml ?? 3000,
    }
  };
};

export const authApi = {
  login: async (credentials) => {
    const response = await axiosClient.post('/auth/login', credentials);
    const data = response.data;
    // Phase 2: store both tokens
    if (data.access_token)  localStorage.setItem('fitos_token',         data.access_token);
    if (data.refresh_token) localStorage.setItem('fitos_refresh_token', data.refresh_token);
    // Backward compat: old token field
    if (data.token && !data.access_token) localStorage.setItem('fitos_token', data.token);
    return {
      message:      data.message,
      token:        data.access_token || data.token,
      refreshToken: data.refresh_token,
      user:         formatUser(data.user),
    };
  },

  register: async (uiData) => {
    const payload = {
      username:       uiData.username,
      password:       uiData.password,
      first_name:     uiData.firstName,
      last_name:      uiData.lastName,
      email:          uiData.email,
      age:            parseInt(uiData.age),
      height:         parseFloat(uiData.height),
      start_weight:   parseFloat(uiData.startWeight),
      target_weight:  parseFloat(uiData.targetWeight),
      activity_level: uiData.activityLevel,
    };
    const response = await axiosClient.post('/auth/register', payload);
    const data = response.data;
    if (data.access_token)  localStorage.setItem('fitos_token',         data.access_token);
    if (data.refresh_token) localStorage.setItem('fitos_refresh_token', data.refresh_token);
    if (data.token && !data.access_token) localStorage.setItem('fitos_token', data.token);
    return {
      message:      data.message,
      token:        data.access_token || data.token,
      refreshToken: data.refresh_token,
      user:         formatUser(data.user),
    };
  },

  logout: async () => {
    try {
      await axiosClient.post('/auth/logout');
    } catch (_) {
      // swallow — always clear locally
    } finally {
      localStorage.removeItem('fitos_token');
      localStorage.removeItem('fitos_refresh_token');
    }
  },

  getMe: async () => {
    const response = await axiosClient.get('/auth/me');
    return formatUser(response.data);
  },

  updateMe: async (uiData) => {
    const payload = {};
    if (uiData.currentWeight != null) payload.current_weight = parseFloat(uiData.currentWeight);
    if (uiData.targetWeight  != null) payload.target_weight  = parseFloat(uiData.targetWeight);
    if (uiData.activityLevel)         payload.activity_level = uiData.activityLevel;
    if (uiData.firstName)             payload.first_name     = uiData.firstName;
    if (uiData.lastName)              payload.last_name      = uiData.lastName;
    if (uiData.waterGoalMl  != null)  payload.water_goal_ml  = parseInt(uiData.waterGoalMl);
    if (uiData.calorieTarget != null) payload.calorie_target = parseFloat(uiData.calorieTarget);
    const response = await axiosClient.put('/auth/me', payload);
    return { user: formatUser(response.data) };
  },

  changePassword: async (currentPassword, newPassword) => {
    const response = await axiosClient.post('/auth/change-password', {
      current_password: currentPassword,
      new_password:     newPassword,
    });
    return response.data;
  },
};