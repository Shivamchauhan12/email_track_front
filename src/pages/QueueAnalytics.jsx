import { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import {
  Layers,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle2,
  Play,
  Pause,
  Trash2,
  RotateCcw,
  AlertTriangle,
  Mail,
  Briefcase,
  ChevronRight,
  Radio
} from 'lucide-react';

export default function QueueAnalytics() {
  const [stats, setStats] = useState({
    waiting: 0,
    active: 0,
    delayed: 0,
    completed: 0,
    failed: 0,
    total: 0,
    isPaused: false,
    circuitBreaker: { state: 'CLOSED', consecutiveFailures: 0 }
  });
  const [activeTab, setActiveTab] = useState('failed');
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(() => {
    try {
      const saved = localStorage.getItem('inboxorbit:queue-auto-refresh');
      return saved !== null ? saved === 'true' : false; // Defaults to false or saved preference
    } catch {
      return false;
    }
  });
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedJobError, setSelectedJobError] = useState(null);

  const autoRefreshTimerRef = useRef(null);

  const handleToggleAutoRefresh = () => {
    setAutoRefresh(prev => {
      const next = !prev;
      try {
        localStorage.setItem('inboxorbit:queue-auto-refresh', String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (!loadingStats) {
      if (stats.failed > 0) setActiveTab('failed');
      else if (stats.delayed > 0) setActiveTab('delayed');
      else if (stats.active > 0) setActiveTab('active');
      else if (stats.waiting > 0) setActiveTab('waiting');
      else setActiveTab('completed');
    }
  }, [loadingStats]);

  useEffect(() => {
    fetchJobs(activeTab, pagination.page);
  }, [activeTab, pagination.page]);

  useEffect(() => {
    if (autoRefresh) {
      autoRefreshTimerRef.current = setInterval(() => {
        fetchStats(true);
        fetchJobs(activeTab, pagination.page, true);
      }, 5000);
    }
    return () => {
      if (autoRefreshTimerRef.current) clearInterval(autoRefreshTimerRef.current);
    };
  }, [autoRefresh, activeTab, pagination.page]);

  const fetchStats = async (isSilent = false) => {
    if (!isSilent) setLoadingStats(true);
    try {
      const res = await api.get('/api/queue/stats', { showGlobalLoader: false });
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load queue stats:', err);
    } finally {
      if (!isSilent) setLoadingStats(false);
    }
  };

  const fetchJobs = async (status, page = 1, isSilent = false) => {
    if (!isSilent) setLoadingJobs(true);
    try {
      const res = await api.get(`/api/queue/jobs?status=${status}&page=${page}&limit=${pagination.limit}`, {
        showGlobalLoader: false
      });
      setJobs(res.data.jobs || []);
      setPagination(prev => ({
        ...prev,
        page: res.data.pagination.page,
        total: res.data.pagination.total,
        totalPages: res.data.pagination.totalPages
      }));
    } catch (err) {
      console.error('Failed to load queue jobs:', err);
    } finally {
      if (!isSilent) setLoadingJobs(false);
    }
  };

  const handleRetryJob = async (jobId) => {
    setActionLoading(`retry-${jobId}`);
    try {
      await api.post(`/api/queue/jobs/${jobId}/retry`);
      await Promise.all([fetchStats(true), fetchJobs(activeTab, pagination.page, true)]);
    } catch (err) {
      console.error('Retry error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!confirm('Are you sure you want to delete this job from the queue?')) return;
    setActionLoading(`delete-${jobId}`);
    try {
      await api.delete(`/api/queue/jobs/${jobId}`);
      await Promise.all([fetchStats(true), fetchJobs(activeTab, pagination.page, true)]);
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRetryAllFailed = async () => {
    if (!confirm(`Are you sure you want to retry all ${stats.failed} failed jobs?`)) return;
    setActionLoading('retry-all');
    try {
      await api.post('/api/queue/retry-all-failed');
      await Promise.all([fetchStats(true), fetchJobs(activeTab, 1, true)]);
    } catch (err) {
      console.error('Retry all error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCleanQueue = async (type) => {
    if (!confirm(`Clear all ${type} jobs history from queue?`)) return;
    setActionLoading(`clean-${type}`);
    try {
      await api.post('/api/queue/clean', { type });
      await Promise.all([fetchStats(true), fetchJobs(activeTab, 1, true)]);
    } catch (err) {
      console.error('Clean error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleTogglePause = async () => {
    setActionLoading('pause-toggle');
    try {
      const res = await api.post('/api/queue/toggle-pause');
      setStats(prev => ({
        ...prev,
        isPaused: res.data.isPaused,
        circuitBreaker: { ...prev.circuitBreaker, state: 'CLOSED' }
      }));
      await fetchStats(true);
    } catch (err) {
      console.error('Toggle pause error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const formatDelayCountdown = (scheduledFor) => {
    if (!scheduledFor) return 'Pending';
    const diff = new Date(scheduledFor).getTime() - Date.now();
    if (diff <= 0) return 'Ready to send';
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    if (mins > 0) return `In ${mins}m ${secs}s`;
    return `In ${secs}s`;
  };

  const tabList = [
    { id: 'failed', label: 'Failed', count: stats.failed, color: 'text-red-500', bg: 'bg-red-500/10' },
    { id: 'delayed', label: 'Delayed / Scheduled', count: stats.delayed, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { id: 'active', label: 'Sending Now', count: stats.active, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
    { id: 'waiting', label: 'Waiting', count: stats.waiting, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { id: 'completed', label: 'Completed', count: stats.completed, color: 'text-emerald-500', bg: 'bg-emerald-500/10' }
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="w-6 h-6 sm:w-7 sm:h-7 text-blue-500 shrink-0" />
              <span>Email Queue Analytics</span>
            </h2>
            {stats.circuitBreaker?.state === 'OPEN' ? (
              <span className="text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full font-bold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                Circuit: OPEN (Tripped)
              </span>
            ) : stats.circuitBreaker?.state === 'HALF_OPEN' ? (
              <span className="text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                Circuit: HALF-OPEN (Testing)
              </span>
            ) : (
              <span className="text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                Circuit: Healthy
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            Real-time monitoring of BullMQ background workers, rate pacing, and job delivery.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto justify-between sm:justify-end">
          <button
            onClick={handleTogglePause}
            disabled={actionLoading === 'pause-toggle'}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              stats.isPaused
                ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/30'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {stats.isPaused ? (
              <>
                <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 fill-emerald-500 shrink-0" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            onClick={handleToggleAutoRefresh}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
              autoRefresh
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${autoRefresh ? 'animate-pulse text-emerald-500' : 'text-slate-400'}`} />
            <span>{autoRefresh ? 'Live (5s)' : 'Live Off'}</span>
          </button>

          <button
            onClick={() => {
              fetchStats();
              fetchJobs(activeTab, pagination.page);
            }}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
            title="Refresh now"
            aria-label="Refresh now"
          >
            <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loadingStats || loadingJobs ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Circuit Breaker Alert Banner */}
      {stats.circuitBreaker?.state === 'OPEN' && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-700 dark:text-red-300 text-xs sm:text-sm">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
            <div>
              <span className="font-bold">Circuit Breaker Tripped:</span> 5 consecutive SMTP errors detected ({stats.circuitBreaker.tripReason || 'Auth / Network error'}). Queue paused to prevent account suspension.
            </div>
          </div>
          <button
            onClick={handleTogglePause}
            className="w-full sm:w-auto px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition-colors shrink-0 text-center"
          >
            Reset & Resume
          </button>
        </div>
      )}

      {/* Manual Paused Banner */}
      {stats.isPaused && stats.circuitBreaker?.state !== 'OPEN' && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs sm:text-sm">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Queue is Paused.</span> Jobs remain in Redis and will not be dispatched until resumed.
            </div>
          </div>
          <button
            onClick={handleTogglePause}
            className="w-full sm:w-auto px-3 py-1.5 bg-amber-500 text-white rounded-lg text-xs font-semibold hover:bg-amber-600 transition-colors shrink-0 text-center"
          >
            Resume Queue
          </button>
        </div>
      )}

      {/* 5 Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
        {/* Waiting */}
        <div
          onClick={() => setActiveTab('waiting')}
          className={`card cursor-pointer p-3.5 sm:p-5 hover:border-blue-500 transition-all ${
            activeTab === 'waiting' ? 'ring-2 ring-blue-500 border-transparent' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Waiting</span>
            <div className="p-1.5 sm:p-2 rounded-lg bg-blue-500/10 text-blue-500">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black mt-1.5 sm:mt-2 text-slate-900 dark:text-white">{stats.waiting}</p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Ready for worker</p>
        </div>

        {/* Active */}
        <div
          onClick={() => setActiveTab('active')}
          className={`card cursor-pointer p-3.5 sm:p-5 hover:border-indigo-500 transition-all ${
            activeTab === 'active' ? 'ring-2 ring-indigo-500 border-transparent' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active</span>
            <div className="p-1.5 sm:p-2 rounded-lg bg-indigo-500/10 text-indigo-500">
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${stats.active > 0 ? 'animate-spin' : ''}`} />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black mt-1.5 sm:mt-2 text-slate-900 dark:text-white">{stats.active}</p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Sending via SMTP</p>
        </div>

        {/* Delayed */}
        <div
          onClick={() => setActiveTab('delayed')}
          className={`card cursor-pointer p-3.5 sm:p-5 hover:border-amber-500 transition-all ${
            activeTab === 'delayed' ? 'ring-2 ring-amber-500 border-transparent' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Delayed</span>
            <div className="p-1.5 sm:p-2 rounded-lg bg-amber-500/10 text-amber-500">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black mt-1.5 sm:mt-2 text-slate-900 dark:text-white">{stats.delayed}</p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">3–5m job pace</p>
        </div>

        {/* Completed */}
        <div
          onClick={() => setActiveTab('completed')}
          className={`card cursor-pointer p-3.5 sm:p-5 hover:border-emerald-500 transition-all ${
            activeTab === 'completed' ? 'ring-2 ring-emerald-500 border-transparent' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Completed</span>
            <div className="p-1.5 sm:p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black mt-1.5 sm:mt-2 text-slate-900 dark:text-white">{stats.completed}</p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Delivered</p>
        </div>

        {/* Failed */}
        <div
          onClick={() => setActiveTab('failed')}
          className={`card cursor-pointer p-3.5 sm:p-5 hover:border-red-500 transition-all col-span-2 sm:col-span-1 ${
            activeTab === 'failed' ? 'ring-2 ring-red-500 border-transparent' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Failed</span>
            <div className="p-1.5 sm:p-2 rounded-lg bg-red-500/10 text-red-500">
              <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black mt-1.5 sm:mt-2 text-red-600 dark:text-red-400">{stats.failed}</p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Requires retry</p>
        </div>
      </div>

      {/* Tabs & Bulk Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        {/* Status Navigation Tabs with mobile horizontal scroll */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {tabList.map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full font-bold ${
                  activeTab === tab.id ? 'bg-white/20 text-white' : `${tab.bg} ${tab.color}`
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Tab-Specific Action Buttons */}
        <div className="flex items-center gap-2 justify-end">
          {activeTab === 'failed' && stats.failed > 0 && (
            <button
              onClick={handleRetryAllFailed}
              disabled={actionLoading === 'retry-all'}
              className="btn-primary text-xs flex items-center justify-center gap-1.5 py-1.5 px-3 w-full sm:w-auto"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${actionLoading === 'retry-all' ? 'animate-spin' : ''}`} />
              Retry All Failed ({stats.failed})
            </button>
          )}

          {activeTab === 'completed' && stats.completed > 0 && (
            <button
              onClick={() => handleCleanQueue('completed')}
              disabled={actionLoading === 'clean-completed'}
              className="btn-secondary text-xs flex items-center justify-center gap-1.5 py-1.5 px-3 w-full sm:w-auto"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-500" />
              Clear History
            </button>
          )}
        </div>
      </div>

      {/* Jobs Container: Mobile Card View (< md) + Desktop Table View (>= md) */}
      <div className="card overflow-hidden !p-0">
        {/* Loading State */}
        {loadingJobs ? (
          <div className="py-12 text-center text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
            <p className="text-xs sm:text-sm">Loading queue jobs...</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="py-12 sm:py-16 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="font-semibold text-sm sm:text-base text-slate-700 dark:text-slate-300">
              No {activeTab} jobs in the queue
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {activeTab === 'failed'
                ? 'All recent email deliveries completed without failures.'
                : activeTab === 'delayed'
                ? 'No campaigns are currently waiting on their 3–5 minute pacing timer.'
                : 'Workers are currently idle and waiting for new campaigns.'}
            </p>
          </div>
        ) : (
          <>
            {/* 1. MOBILE CARD VIEW (Phones and Small Devices: md:hidden) */}
            <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {jobs.map(job => (
                <div key={job.id} className="p-3.5 space-y-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  {/* Row 1: Recipient & Attempts Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{job.recipientEmail}</span>
                      </div>
                      {(job.recipientName || job.company) && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {job.recipientName} {job.company ? `• ${job.company}` : ''}
                        </p>
                      )}
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                      {job.attemptsMade} / {job.maxAttempts}
                    </span>
                  </div>

                  {/* Row 2: Campaign info */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium truncate" title={job.campaignName}>
                      {job.campaignName}
                    </span>
                    {job.campaignType === 'JOB_APPLICATION' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 shrink-0">
                        <Briefcase className="w-3 h-3" /> Job App (3-5m)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                        Marketing
                      </span>
                    )}
                  </div>

                  {/* Row 3: Status Details */}
                  {activeTab === 'failed' ? (
                    <div
                      onClick={() => setSelectedJobError(job)}
                      className="cursor-pointer flex items-start gap-1.5 p-2 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 text-xs border border-red-500/20 active:bg-red-500/20"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <div className="truncate flex-1 font-mono text-[11px]">
                        {job.failedReason || 'Delivery failure - tap for details'}
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    </div>
                  ) : activeTab === 'delayed' ? (
                    <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400">
                      <span className="flex items-center gap-1 font-semibold">
                        <Clock className="w-3.5 h-3.5" /> {formatDelayCountdown(job.scheduledFor)}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {job.scheduledFor ? new Date(job.scheduledFor).toLocaleTimeString() : ''}
                      </span>
                    </div>
                  ) : activeTab === 'active' ? (
                    <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 text-xs font-medium">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Sending via SMTP...
                    </div>
                  ) : activeTab === 'completed' ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Finished: {job.finishedOn ? new Date(job.finishedOn).toLocaleString() : 'Delivered'}
                    </p>
                  ) : null}

                  {/* Row 4: Action Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    {activeTab === 'failed' && (
                      <button
                        onClick={() => handleRetryJob(job.id)}
                        disabled={actionLoading === `retry-${job.id}`}
                        className="btn-primary text-xs py-1 px-2.5 flex items-center gap-1"
                      >
                        <RotateCcw className={`w-3 h-3 ${actionLoading === `retry-${job.id}` ? 'animate-spin' : ''}`} />
                        Retry
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteJob(job.id)}
                      disabled={actionLoading === `delete-${job.id}`}
                      className="p-1 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      title="Remove job"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 2. DESKTOP TABLE VIEW (Tablets and Desktops: hidden md:table) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm min-w-[650px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">Recipient</th>
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">Campaign</th>
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">
                      {activeTab === 'failed'
                        ? 'Failure Reason'
                        : activeTab === 'delayed'
                        ? 'Scheduled Execution'
                        : 'Execution State'}
                    </th>
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">Attempts</th>
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {jobs.map(job => (
                    <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[200px]">{job.recipientEmail}</span>
                        </div>
                        {(job.recipientName || job.company) && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[200px]">
                            {job.recipientName} {job.company ? `• ${job.company}` : ''}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[180px]" title={job.campaignName}>
                          {job.campaignName}
                        </div>
                        <div className="mt-1">
                          {job.campaignType === 'JOB_APPLICATION' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                              <Briefcase className="w-3 h-3" /> Job App (3-5m pace)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                              Marketing
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 max-w-[300px]">
                        {activeTab === 'failed' ? (
                          <div
                            onClick={() => setSelectedJobError(job)}
                            className="cursor-pointer group flex items-start gap-1.5 p-2 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 text-xs border border-red-500/20 hover:bg-red-500/20 transition-colors"
                          >
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <div className="truncate flex-1 font-mono">
                              {job.failedReason || 'Unknown execution error'}
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 shrink-0" />
                          </div>
                        ) : activeTab === 'delayed' ? (
                          <div>
                            <div className="flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400 text-xs">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              {formatDelayCountdown(job.scheduledFor)}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Target: {job.scheduledFor ? new Date(job.scheduledFor).toLocaleTimeString() : 'N/A'}
                            </div>
                          </div>
                        ) : activeTab === 'active' ? (
                          <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 text-xs font-semibold">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Sending via SMTP...
                          </div>
                        ) : activeTab === 'completed' ? (
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {job.finishedOn ? new Date(job.finishedOn).toLocaleString() : 'Done'}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 font-mono">Job #{job.id}</div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-xs font-mono text-slate-600 dark:text-slate-400">
                        {job.attemptsMade} / {job.maxAttempts}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {activeTab === 'failed' && (
                            <button
                              onClick={() => handleRetryJob(job.id)}
                              disabled={actionLoading === `retry-${job.id}`}
                              className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 transition-colors"
                              title="Retry this job now"
                            >
                              <RotateCcw className={`w-3.5 h-3.5 ${actionLoading === `retry-${job.id}` ? 'animate-spin' : ''}`} />
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteJob(job.id)}
                            disabled={actionLoading === `delete-${job.id}`}
                            className="p-1.5 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors"
                            title="Remove job from queue"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-3 sm:px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <div>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} jobs)
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Error Details Modal */}
      {selectedJobError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="modal-content card max-w-xl w-full max-h-[90vh] overflow-y-auto border border-red-500/30 shadow-2xl p-4 sm:p-6 relative">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <h3 className="font-bold text-sm sm:text-base">Failed Job Details</h3>
              </div>
              <button
                onClick={() => setSelectedJobError(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Recipient:</span>
                <span className="font-mono font-medium text-slate-800 dark:text-slate-200 break-all">
                  {selectedJobError.recipientEmail}
                </span>
              </div>

              <div>
                <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Campaign:</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {selectedJobError.campaignName}
                </span>
              </div>

              <div>
                <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Failure Reason:</span>
                <div className="p-2.5 sm:p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-300 font-mono text-xs whitespace-pre-wrap break-all">
                  {selectedJobError.failedReason || 'No error message provided'}
                </div>
              </div>

              {selectedJobError.stacktrace && selectedJobError.stacktrace.length > 0 && (
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Stack Trace:</span>
                  <div className="p-2.5 sm:p-3 max-h-36 overflow-y-auto rounded-lg bg-slate-900 border border-slate-800 text-slate-400 font-mono text-[11px] whitespace-pre-wrap break-all">
                    {selectedJobError.stacktrace.join('\n')}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-col-reverse sm:flex-row items-center justify-end gap-2">
              <button
                onClick={() => setSelectedJobError(null)}
                className="btn-secondary text-xs w-full sm:w-auto py-2"
              >
                Close
              </button>
              <button
                onClick={async () => {
                  const id = selectedJobError.id;
                  setSelectedJobError(null);
                  await handleRetryJob(id);
                }}
                className="btn-primary text-xs flex items-center justify-center gap-1.5 w-full sm:w-auto py-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry This Job Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
