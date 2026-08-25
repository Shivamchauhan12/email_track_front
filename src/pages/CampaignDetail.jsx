import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { ArrowLeft, Send, Users, Eye, MousePointer, Clock, RotateCcw, ArrowRight, CornerDownRight, X, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function CampaignDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);

  // Resend Modal state
  const [showResendModal, setShowResendModal] = useState(false);
  const [resendForm, setResendForm] = useState({ name: '', subject: '' });
  const [resending, setResending] = useState(false);

  useEffect(() => {
    fetchCampaign();
  }, [id]);

  const fetchCampaign = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/campaigns/${id}`);
      setCampaign(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!confirm('Send this campaign now? Emails will be dispatched immediately.')) return;
    try {
      await api.post(`/api/campaigns/${id}/send`);
      alert('Campaign sending started!');
      fetchCampaign();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to send');
    }
  };

  const openResendModal = () => {
    if (!campaign) return;
    setResendForm({
      name: `${campaign.name} (Resend)`,
      subject: campaign.subject
    });
    setShowResendModal(true);
  };

  const handleResendToUnopened = async (e) => {
    e.preventDefault();
    if (!campaign) return;
    setResending(true);
    try {
      const res = await api.post(`/api/campaigns/${campaign.id}/resend-unopened`, {
        name: resendForm.name,
        subject: resendForm.subject
      });
      alert(`Resend Campaign "${res.data.campaign.name}" created for ${res.data.unopenedCount} unopened recipients!`);
      setShowResendModal(false);
      navigate(`/campaigns/${res.data.campaign.id}`);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create resend campaign');
    } finally {
      setResending(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-gray-500">Loading campaign details...</div>;
  if (!campaign) return <div className="text-center py-12 text-gray-500">Campaign not found</div>;

  const unopenedCount = campaign.stats ? (campaign.stats.totalRecipients - campaign.stats.uniqueOpens) : 0;
  const isSent = campaign.status === 'SENT' || campaign.status === 'SENDING';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => navigate('/campaigns')} className="p-2 hover:bg-gray-100 rounded-lg shrink-0" aria-label="Go back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">{campaign.name}</h2>
              {campaign.originalCampaign && (
                <Link
                  to={`/campaigns/${campaign.originalCampaign.id}`}
                  className="text-xs bg-purple-100 text-purple-800 font-semibold px-2 py-0.5 rounded-full hover:underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Resend of: {campaign.originalCampaign.name}
                </Link>
              )}
            </div>
            <p className="text-xs sm:text-sm text-gray-500 truncate">{campaign.subject}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {campaign.status === 'DRAFT' && (
            <button onClick={handleSend} className="btn-primary flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs sm:text-sm py-2 px-4 shrink-0">
              <Send className="w-4 h-4" />
              Send Now
            </button>
          )}

          {isSent && (
            <button
              onClick={openResendModal}
              disabled={unopenedCount <= 0}
              className={`btn-primary flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs sm:text-sm py-2 px-4 shrink-0 ${
                unopenedCount <= 0 ? 'opacity-50 cursor-not-allowed bg-gray-400 hover:bg-gray-400' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
              title={unopenedCount <= 0 ? 'Everyone opened this campaign' : `Resend to ${unopenedCount} unopened recipients`}
            >
              <RotateCcw className="w-4 h-4" />
              Resend to Unopened ({unopenedCount})
            </button>
          )}
        </div>
      </div>

      {/* Linked Resend Campaigns list (if any resends exist for this campaign) */}
      {campaign.resends && campaign.resends.length > 0 && (
        <div className="card p-4 border-l-4 border-indigo-600 bg-indigo-50/40 space-y-2">
          <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
            <CornerDownRight className="w-4 h-4 text-indigo-600" />
            Resend Campaigns Triggered ({campaign.resends.length})
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {campaign.resends.map(resend => (
              <Link
                key={resend.id}
                to={`/campaigns/${resend.id}`}
                className="p-3 bg-white rounded-lg border border-indigo-100 hover:border-indigo-400 hover:shadow-sm transition-all flex items-center justify-between text-xs"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-gray-900 truncate">{resend.name}</p>
                  <p className="text-gray-500 text-[11px]">{resend._count?.contacts || 0} recipients &middot; {resend.status}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-indigo-600 shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Key Metric Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="card p-3.5 sm:p-5">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-blue-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-500 truncate">Total Recipients</p>
              <p className="text-lg sm:text-xl font-bold">{campaign.stats.totalRecipients}</p>
            </div>
          </div>
        </div>
        <div className="card p-3.5 sm:p-5">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-green-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-500 truncate">Opened</p>
              <p className="text-lg sm:text-xl font-bold">{campaign.stats.uniqueOpens} ({campaign.stats.openRate}%)</p>
            </div>
          </div>
        </div>
        <div className="card p-3.5 sm:p-5">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-500 truncate">Unopened</p>
              <p className="text-lg sm:text-xl font-bold">{unopenedCount}</p>
            </div>
          </div>
        </div>
        <div className="card p-3.5 sm:p-5">
          <div className="flex items-center gap-3">
            <MousePointer className="w-5 h-5 text-purple-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-500 truncate">Clicks</p>
              <p className="text-lg sm:text-xl font-bold">{campaign.stats.uniqueClickers} ({campaign.stats.clickRate}%)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recipient Details & Tracked Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Recipients Table */}
        <div className="card p-4 sm:p-6">
          <h3 className="font-semibold text-base sm:text-lg mb-4">Recipients & Activity</h3>
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-xs sm:text-sm min-w-[550px]">
              <thead className="text-[11px] sm:text-xs text-gray-500 uppercase bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Contact</th>
                  <th className="px-3 py-2 text-left">Sent</th>
                  <th className="px-3 py-2 text-left">Opened</th>
                  <th className="px-3 py-2 text-left">Clicks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaign.contacts.map(cc => (
                  <tr key={cc.id} className="hover:bg-gray-50/50">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-gray-900">{cc.contact.firstName} {cc.contact.lastName}</p>
                        {cc.contact.company && (
                          <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-semibold border border-blue-100">
                            🏢 {cc.contact.company}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">{cc.contact.email}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">
                      {cc.sentAt ? format(new Date(cc.sentAt), 'MMM d, HH:mm') : '-'}
                    </td>
                    <td className="px-3 py-3">
                      {cc.openedAt ? (
                        <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded font-medium inline-block whitespace-nowrap">
                          {cc.openCount} {cc.openCount === 1 ? 'open' : 'opens'} &middot; {format(new Date(cc.openedAt), 'MMM d')}
                        </span>
                      ) : (
                        <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-medium">Unopened</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {cc.clicks && cc.clicks.length > 0 ? (
                        <div className="space-y-1 max-w-xs">
                          {cc.clicks.map(click => (
                            <div key={click.id} className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded border border-purple-100 flex items-center justify-between gap-2">
                              <span className="font-semibold truncate max-w-[140px]" title={click.link.name || click.link.originalUrl}>
                                🔗 {click.link.name || click.link.originalUrl}
                              </span>
                              <span className="font-bold bg-purple-200 text-purple-800 px-1.5 py-0.5 rounded text-[10px] shrink-0">
                                {click.clickCount || 1} {click.clickCount === 1 ? 'click' : 'clicks'}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">No clicks</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tracked Links Table */}
        <div className="card p-4 sm:p-6">
          <h3 className="font-semibold text-base sm:text-lg mb-4">Tracked Links Performance</h3>
          <div className="space-y-3">
            {campaign.links && campaign.links.length > 0 ? (
              campaign.links.map(link => (
                <div key={link.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-gray-900 truncate">
                      {link.name || link.originalUrl}
                    </p>
                    {link.name && (
                      <p className="text-[11px] sm:text-xs text-gray-500 truncate font-mono">{link.originalUrl}</p>
                    )}
                    <p className="text-[11px] sm:text-xs text-gray-400">Code: {link.trackingCode}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm bg-purple-50 px-2.5 py-1 rounded-md text-purple-700 shrink-0">
                    <MousePointer className="w-3.5 h-3.5 text-purple-600" />
                    <span className="font-bold">{link._count ? link._count.clicks : (link.clickCount || 0)}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500">No tracked links in this campaign.</p>
            )}
          </div>
        </div>
      </div>

      {/* RESEND TO UNOPENED MODAL */}
      {showResendModal && (
        <div className="fixed inset-0 bg-gray-900/60 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg flex flex-col my-auto border border-gray-200">
            <div className="p-4 sm:p-5 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-indigo-600" />
                Resend to Unopened Contacts
              </h3>
              <button onClick={() => setShowResendModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResendToUnopened} className="p-4 sm:p-6 space-y-4">
              <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-100 text-xs text-indigo-900">
                This will create a new draft campaign targeted strictly at the <strong>{unopenedCount} contacts</strong> who did not open "{campaign.name}".
              </div>

              <div>
                <label className="label">Resend Campaign Name *</label>
                <input
                  type="text"
                  className="input text-xs sm:text-sm"
                  required
                  value={resendForm.name}
                  onChange={e => setResendForm({ ...resendForm, name: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Subject Line *</label>
                <input
                  type="text"
                  className="input text-xs sm:text-sm"
                  required
                  value={resendForm.subject}
                  onChange={e => setResendForm({ ...resendForm, subject: e.target.value })}
                />
                <p className="text-[11px] text-gray-400 mt-1">You can tweak the subject line to improve open rate for resending.</p>
              </div>

              <div className="flex gap-2 pt-4 border-t border-gray-100">
                <button
                  type="submit"
                  disabled={resending}
                  className="btn-primary flex-1 py-2 text-xs sm:text-sm bg-indigo-600 hover:bg-indigo-700"
                >
                  {resending ? 'Creating...' : `Create Resend Campaign (${unopenedCount} recipients)`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowResendModal(false)}
                  className="btn-secondary flex-1 py-2 text-xs sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
