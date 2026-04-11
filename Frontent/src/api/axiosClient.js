import axios from 'axios';

// CRITICAL: We use your laptop's actual network IP here. 
// If we used 'localhost', your phone would try to find the backend on the phone itself!
const BASE_URL = `${import.meta.env.VITE_API_URL}/api`;

const axiosClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach the JWT token automatically
axiosClient.interceptors.request.use(
  (config) => {
    // We will store the token in local storage when the user logs in
    const token = localStorage.getItem('fitos_token'); 
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle expired tokens globally
axiosClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // If the Flask backend says "401 Unauthorized" (token expired)
    if (error.response && error.response.status === 401) {
      console.error("Session expired. Logging out.");
      localStorage.removeItem('fitos_token');
      // Force redirect to login page (we will build this next)
      window.location.href = '/login'; 
    }
    return Promise.reject(error);
  }
);

export default axiosClient;