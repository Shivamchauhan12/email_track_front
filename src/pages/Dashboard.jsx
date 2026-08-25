import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Mail, Users, Eye, MousePointer, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/api/analytics/dashboard');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-500 dark:text-slate-400">Loading dashboard...</div>;

  const statCards = [
    { label: 'Total Campaigns', value: stats.totalCampaigns, icon: Mail, color: 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400' },
    { label: 'Total Contacts', value: stats.totalContacts, icon: Users, color: 'bg-green-100 text-green-600 dark:bg-green-950/60 dark:text-green-400' },
    { label: 'Emails Sent', value: stats.totalSent, icon: TrendingUp, color: 'bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400' },
    { label: 'Total Opens', value: stats.totalOpens, icon: Eye, color: 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400' },
    { label: 'Total Clicks', value: stats.totalClicks, icon: MousePointer, color: 'bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">Dashboard</h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="card p-3.5 sm:p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3">
              <div className={`p-2 rounded-lg shrink-0 ${card.color}`}>
                <card.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">{card.label}</p>
                <p className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-slate-100">{card.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">Recent Campaigns</h3>
          <Link to="/campaigns" className="text-xs sm:text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium">
            View All
          </Link>
        </div>
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-xs sm:text-sm text-left min-w-[500px]">
            <thead className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase bg-slate-50 dark:bg-slate-900/60">
              <tr>
                <th className="px-3 sm:px-4 py-3">Name</th>
                <th className="px-3 sm:px-4 py-3">Status</th>
                <th className="px-3 sm:px-4 py-3">Recipients</th>
                <th className="px-3 sm:px-4 py-3">Open Rate</th>
                <th className="px-3 sm:px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.recentCampaigns.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-3 sm:px-4 py-3 font-medium">
                    <Link to={`/campaigns/${c.id}`} className="text-blue-600 dark:text-blue-400 hover:underline truncate block max-w-[150px] sm:max-w-none">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-3 sm:px-4 py-3">
                    <span className={`px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium ${
                      c.status === 'SENT' ? 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400' :
                      c.status === 'SENDING' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-400' :
                      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-3 sm:px-4 py-3 text-slate-700 dark:text-slate-300">{c.stats.totalRecipients}</td>
                  <td className="px-3 sm:px-4 py-3 text-slate-700 dark:text-slate-300">{c.stats.openRate}%</td>
                  <td className="px-3 sm:px-4 py-3 text-slate-500 dark:text-slate-400">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
