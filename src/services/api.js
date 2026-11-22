import axios from 'axios';

export const API_REQUEST_STARTED = 'inboxorbit:api-request-started';
export const API_REQUEST_FINISHED = 'inboxorbit:api-request-finished';
export const API_REQUEST_FAILED = 'inboxorbit:api-request-failed';

const notify = (eventName, detail) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
  }
};

const finishTrackedRequest = config => {
  if (config?._trackGlobalActivity && !config._globalActivityFinished) {
    config._globalActivityFinished = true;
    notify(API_REQUEST_FINISHED);
  }
};

const getErrorMessage = error => {
  const serverMessage = error.response?.data?.error || error.response?.data?.message;
  if (serverMessage) return serverMessage;
  if (error.code === 'ECONNABORTED') return 'The request took too long. Please try again.';
  if (!error.response) return 'Unable to reach the server. Check your connection and try again.';
  return 'Something went wrong. Please try again.';
};

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: rawBaseUrl.replace(/\/$/, ''),
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    config._trackGlobalActivity = config.showGlobalLoader !== false;
    if (config._trackGlobalActivity) notify(API_REQUEST_STARTED);
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (res) => {
    finishTrackedRequest(res.config);
    return res;
  },
  (err) => {
    finishTrackedRequest(err.config);

    const message = getErrorMessage(err);
    if (!err.config?.suppressGlobalErrorToast && !axios.isCancel(err)) {
      notify(API_REQUEST_FAILED, { message });
    }

    const isPublicAuthRequest = ['/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password']
      .some(path => String(err.config?.url || '').includes(path));
    if (err.response?.status === 401 && !err.config?.skipAuthRedirect && !isPublicAuthRequest) {
      sessionStorage.setItem('inboxorbit:flash-error', message || 'Your session expired. Please sign in again.');
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(err);
  }
);

export default api;
