import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  withCredentials: true
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthPage = ["/", "/Login", "/Signup"].includes(window.location.pathname);
    if (error.response?.status === 401 && !isAuthPage) {
      window.location.href = "/Login";
    }
    return Promise.reject(error);
  }
);

export default api;