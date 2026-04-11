import axiosClient from './axiosClient';

const formatUser = (user) => {
  if (!user) return null;
  return {
    id: user.id,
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
    }
  };
};

export const authApi = {
  login: async (credentials) => {
    const response = await axiosClient.post('/auth/login', credentials);
    return {
      message: response.data.message,
      token:   response.data.token,
      user:    formatUser(response.data.user)
    };
  },

  register: async (uiData) => {
    const payload = {
      username:        uiData.username,
      password:        uiData.password,
      first_name:      uiData.firstName,
      last_name:       uiData.lastName,
      email:           uiData.email,
      age:             parseInt(uiData.age),
      height:          parseFloat(uiData.height),
      start_weight:    parseFloat(uiData.startWeight),
      target_weight:   parseFloat(uiData.targetWeight),
      activity_level:  uiData.activityLevel
    };
    const response = await axiosClient.post('/auth/register', payload);
    return {
      message: response.data.message,
      token:   response.data.token,
      user:    formatUser(response.data.user)
    };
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

    const response = await axiosClient.put('/auth/me', payload);
    return {
      message: response.data.message,
      user:    formatUser(response.data)
    };
  }
};