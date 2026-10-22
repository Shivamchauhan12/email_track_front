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
          <div key={c.id} className="card p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className="font-semibold text-base sm:text-lg text-slate-900 dark:text-slate-100 truncate max-w-full">{c.name}</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium ${
                  c.status === 'SENT' ? 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400' :
                  c.status === 'SENDING' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-400' :
                  'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}>
                  {c.status}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">{c.subject}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                <span>{c.stats.totalRecipients} recipients</span>
                <span>{c.stats.uniqueOpens} opens ({c.stats.openRate}%)</span>
                <span>{c._count.links} links</span>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 dark:border-slate-800">
              <Link
                to={`/campaigns/${c.id}`}
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium sm:text-sm"
                title="View Details"
              >
                <Eye className="w-4 h-4" />
                <span className="sm:hidden">View</span>
              </Link>
              {c.status === 'DRAFT' && (
                <>
                  <Link
                    to={`/campaigns/${c.id}/edit`}
                    className="p-2 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium sm:text-sm"
                    title="Edit Campaign Draft"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span className="sm:hidden">Edit</span>
                  </Link>
                  <button
                    onClick={() => handleSend(c.id)}
                    className="p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/40 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium sm:text-sm"
                    title="Send Campaign"
                  >
                    <Send className="w-4 h-4" />
                    <span className="sm:hidden">Send</span>
                  </button>
                </>
              )}
              <button
                onClick={() => handleDelete(c.id)}
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium sm:text-sm"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
                <span className="sm:hidden">Delete</span>
              </button>
            </div>
          </div>
          ))}
        </div>
      )}
    </div>
  );
}
