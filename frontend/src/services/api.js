import axios from "axios";

const API_ORIGIN = import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com";

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

// ADD TOKEN TO EVERY REQUEST AUTOMATICALLY
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = "Bearer " + token;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
