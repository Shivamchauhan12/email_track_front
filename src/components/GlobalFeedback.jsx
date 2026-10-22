import { useEffect, useRef, useState } from 'react';
import { AlertCircle, LoaderCircle, X } from 'lucide-react';
import {
  API_REQUEST_FAILED,
  API_REQUEST_FINISHED,
  API_REQUEST_STARTED
} from '../services/api';

const TOAST_DURATION_MS = 5500;

export default function GlobalFeedback() {
  const [pendingRequests, setPendingRequests] = useState(0);
  const [showLoader, setShowLoader] = useState(false);
  const [toasts, setToasts] = useState([]);
  const nextToastId = useRef(0);

  const dismissToast = id => {
    setToasts(current => current.filter(toast => toast.id !== id));
  };

  useEffect(() => {
    const requestStarted = () => setPendingRequests(current => current + 1);
    const requestFinished = () => setPendingRequests(current => Math.max(0, current - 1));
    const requestFailed = event => {
      const message = event.detail?.message || 'Something went wrong. Please try again.';
      const id = ++nextToastId.current;
      setToasts(current => [...current.slice(-2), { id, message }]);
      window.setTimeout(() => dismissToast(id), TOAST_DURATION_MS);
    };

    window.addEventListener(API_REQUEST_STARTED, requestStarted);
    window.addEventListener(API_REQUEST_FINISHED, requestFinished);
    window.addEventListener(API_REQUEST_FAILED, requestFailed);

    const flashError = sessionStorage.getItem('inboxorbit:flash-error');
    if (flashError) {
      sessionStorage.removeItem('inboxorbit:flash-error');
      requestFailed({ detail: { message: flashError } });
    }

    return () => {
      window.removeEventListener(API_REQUEST_STARTED, requestStarted);
      window.removeEventListener(API_REQUEST_FINISHED, requestFinished);
      window.removeEventListener(API_REQUEST_FAILED, requestFailed);
    };
  }, []);

  useEffect(() => {
    if (!pendingRequests) {
      setShowLoader(false);
      return undefined;
    }

    const timer = window.setTimeout(() => setShowLoader(true), 150);
    return () => window.clearTimeout(timer);
  }, [pendingRequests]);

  return (
    <>
      {showLoader && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[100]" role="status" aria-live="polite" aria-label="Loading">
          <div className="h-1 w-full overflow-hidden bg-slate-800/80">
            <div className="h-full w-1/2 animate-pulse rounded-r-full bg-gradient-to-r from-indigo-500 via-violet-400 to-cyan-400" />
          </div>
          <div className="absolute right-3 top-3 flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs font-bold text-slate-200 shadow-xl sm:right-5">
            <LoaderCircle className="h-4 w-4 animate-spin text-indigo-400" />
            Working...
          </div>
        </div>
      )}

      <div className="pointer-events-none fixed right-3 top-16 z-[110] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-3 sm:right-5" aria-live="assertive">
        {toasts.map(toast => (
          <div key={toast.id} className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-red-900/80 bg-slate-950 p-4 text-slate-100 shadow-2xl shadow-black/40">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-red-300">Request failed</p>
              <p className="mt-1 break-words text-sm leading-5 text-slate-300">{toast.message}</p>
            </div>
            <button type="button" onClick={() => dismissToast(toast.id)} className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-800 hover:text-white" aria-label="Dismiss error">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
