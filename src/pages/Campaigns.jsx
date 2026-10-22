import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Plus, Send, Trash2, Eye, Edit3 } from 'lucide-react';

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const res = await api.get('/api/campaigns');
      setCampaigns(res.data.campaigns);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;
    try {
      await api.delete(`/api/campaigns/${id}`);
      fetchCampaigns();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete');
    }
  };

  const handleSend = async (id) => {
    if (!confirm('Send this campaign now?')) return;
    try {
      await api.post(`/api/campaigns/${id}/send`);
      alert('Campaign sending started!');
      fetchCampaigns();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to send');
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-500 dark:text-slate-400">Loading campaigns...</div>;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">Campaigns</h2>
        <Link to="/campaigns/new" className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto text-sm">
          <Plus className="w-4 h-4" />
          New Campaign
        </Link>
      </div>

      {campaigns.length === 0 ? (
        <div className="card flex min-h-[320px] flex-col items-center justify-center px-5 py-12 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
            <Send className="h-7 w-7" />
          </div>
          <h3 className="mt-5 text-lg font-black text-slate-900 dark:text-white">No campaigns yet</h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
            Create your first campaign to send emails and start collecting open and click analytics.
          </p>
          <Link to="/campaigns/new" className="btn-primary mt-6 flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Create your first campaign
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:gap-4">
          {campaigns.map((c) => (
            <article key={c.id} className="card overflow-hidden !p-0">
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-base font-bold leading-snug text-slate-900 dark:text-slate-100 sm:text-lg">{c.name}</h3>
                    <p className="mt-1 break-words text-xs leading-5 text-slate-500 dark:text-slate-400 sm:text-sm">{c.subject || 'No subject'}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide sm:text-xs ${
                    c.status === 'SENT' ? 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400' :
                    c.status === 'SENDING' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-400' :
                    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}>
                    {c.status}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="min-w-0 rounded-lg bg-slate-50 px-2 py-2.5 text-center dark:bg-slate-800/70">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">{c.stats.totalRecipients}</p>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Recipients</p>
                  </div>
                  <div className="min-w-0 rounded-lg bg-slate-50 px-2 py-2.5 text-center dark:bg-slate-800/70">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">{c.stats.uniqueOpens} <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">({c.stats.openRate}%)</span></p>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Opens</p>
                  </div>
                  <div className="min-w-0 rounded-lg bg-slate-50 px-2 py-2.5 text-center dark:bg-slate-800/70">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">{c._count.links}</p>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Links</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/30 sm:flex sm:items-center sm:justify-end">
                <Link
                  to={`/campaigns/${c.id}`}
                  className="flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-blue-950/40 dark:hover:text-blue-400 sm:text-sm"
                  title="View Details"
                >
                  <Eye className="h-4 w-4" />
                  <span>View</span>
                </Link>
                {c.status === 'DRAFT' && (
                  <>
                    <Link
                      to={`/campaigns/${c.id}/edit`}
                      className="flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400 sm:text-sm"
                      title="Edit Campaign Draft"
                    >
                      <Edit3 className="h-4 w-4" />
                      <span>Edit</span>
                    </Link>
                    <button
                      onClick={() => handleSend(c.id)}
                      className="flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-green-50 hover:text-green-600 dark:text-slate-300 dark:hover:bg-green-950/40 dark:hover:text-green-400 sm:text-sm"
                      title="Send Campaign"
                    >
                      <Send className="h-4 w-4" />
                      <span>Send</span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => handleDelete(c.id)}
                  className="flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-400 sm:text-sm"
                  title="Delete Campaign"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
