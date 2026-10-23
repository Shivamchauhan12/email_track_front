import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Link as LinkIcon, Tag, ListFilter, Search, UserPlus, X, Edit3, Check, Users, Paperclip, FileText, Video, Trash2, ShieldCheck, BriefcaseBusiness, Megaphone } from 'lucide-react';

export default function CreateCampaign() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;
  const { user } = useAuth();

  const [form, setForm] = useState({
    name: '',
    subject: '',
    fromEmail: '',
    fromName: '',
    bodyHtml: '',
    bodyText: '',
    campaignType: 'MARKETING'
  });
  const isJobApplication = form.campaignType === 'JOB_APPLICATION';

  // Recipient selection states
  const [selectedListId, setSelectedListId] = useState('');
  const [availableLists, setAvailableLists] = useState([]);
  const [selectedContacts, setSelectedContacts] = useState([]); // full objects or list of contacts
  const [detectedLinks, setDetectedLinks] = useState([]);
  const [linkNames, setLinkNames] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadingCampaign, setLoadingCampaign] = useState(isEditMode);
  const [smtpConfig, setSmtpConfig] = useState(null);
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [removedAttachmentIds, setRemovedAttachmentIds] = useState([]);
  const [newAttachments, setNewAttachments] = useState([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [contentError, setContentError] = useState('');

  // User search states (debounced)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Templates modal state
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templates, setTemplates] = useState({ defaults: [], custom: [] });

  // Edit List Modal state (for editing list inline while preparing campaign)
  const [showEditListModal, setShowEditListModal] = useState(false);
  const [editingList, setEditingList] = useState(null);
  const [editListForm, setEditListForm] = useState({ name: '', description: '' });
  const [editListContactIds, setEditListContactIds] = useState([]);
  const [editListSearch, setEditListSearch] = useState('');
  const [editListSearchContacts, setEditListSearchContacts] = useState([]);
  const selectedList = availableLists.find(list => String(list.id) === String(selectedListId));
  const canEditSelectedList = selectedList && (user?.role === 'SUPERADMIN' || selectedList.createdById === user?.id);

  useEffect(() => {
    fetchLists();
    fetchTemplates();
    fetchSmtpConfig();
    if (isEditMode) {
      fetchExistingCampaign(id);
    }
  }, [id]);

  const fetchExistingCampaign = async (campaignId) => {
    try {
      setLoadingCampaign(true);
      const res = await api.get(`/api/campaigns/${campaignId}`);
      const data = res.data;

      if (data.status !== 'DRAFT') {
        alert('Only DRAFT campaigns can be edited.');
        navigate(`/campaigns/${campaignId}`);
        return;
      }

      setForm({
        name: data.name || '',
        subject: data.subject || '',
        fromEmail: data.fromEmail || '',
        fromName: data.fromName || '',
        bodyHtml: data.bodyHtml || '',
        bodyText: data.bodyText || '',
        campaignType: data.campaignType || 'MARKETING'
      });

      // Populate selected contacts from existing campaign contacts
      if (data.contacts && data.contacts.length > 0) {
        setSelectedContacts(data.contacts.map(cc => cc.contact));
      }

      // Populate custom link names
      if (data.links && data.links.length > 0) {
        const linkMap = {};
        data.links.forEach(l => {
          if (l.name) linkMap[l.originalUrl] = l.name;
        });
        setLinkNames(linkMap);
      }
      setExistingAttachments(data.attachments || []);
    } catch (err) {
      console.error(err);
      alert('Failed to load campaign for editing.');
      navigate('/campaigns');
    } finally {
      setLoadingCampaign(false);
    }
  };

  const fetchSmtpConfig = async () => {
    try {
      const res = await api.get('/api/smtp');
      setSmtpConfig(res.data.config?.verifiedAt ? res.data.config : null);
    } catch (err) {
      console.error('Failed to load SMTP settings:', err);
    }
  };

  const activeExistingAttachments = existingAttachments.filter(file => !removedAttachmentIds.includes(file.id));
  const totalAttachmentBytes = activeExistingAttachments.reduce((sum, file) => sum + file.sizeBytes, 0)
    + newAttachments.reduce((sum, file) => sum + file.size, 0);

  const handleAttachmentSelection = event => {
    const files = Array.from(event.target.files || []);
    setAttachmentError('');

    if (isJobApplication) {
      if (files.some(file => file.type !== 'application/pdf')) {
        setAttachmentError('Job application campaigns support only a PDF resume.');
        event.target.value = '';
        return;
      }
      if (activeExistingAttachments.length + newAttachments.length + files.length > 1) {
        setAttachmentError('Job application campaigns can contain only one resume PDF.');
        event.target.value = '';
        return;
      }
      const nextTotal = totalAttachmentBytes + files.reduce((sum, file) => sum + file.size, 0);
      if (nextTotal >= 1024 * 1024) {
        setAttachmentError('The resume PDF must be smaller than 1 MB.');
        event.target.value = '';
        return;
      }
      setNewAttachments(current => [...current, ...files]);
      event.target.value = '';
      return;
    }

    const allowed = new Set(['application/pdf', 'video/mp4', 'video/webm', 'video/quicktime']);
    if (files.some(file => !allowed.has(file.type))) {
      setAttachmentError('Only PDF, MP4, WebM, and MOV files are supported.');
      event.target.value = '';
      return;
    }
    if (activeExistingAttachments.length + newAttachments.length + files.length > 3) {
      setAttachmentError('A campaign can contain up to three attachments.');
      event.target.value = '';
      return;
    }
    const nextTotal = totalAttachmentBytes + files.reduce((sum, file) => sum + file.size, 0);
    if (nextTotal > 5 * 1024 * 1024) {
      setAttachmentError('All campaign attachments together must be 5 MB or less.');
      event.target.value = '';
      return;
    }
    setNewAttachments(current => [...current, ...files]);
    event.target.value = '';
  };

  const handleCampaignTypeChange = campaignType => {
    setForm(current => ({ ...current, campaignType }));
    setAttachmentError('');
  };

  // Fetch available lists
  const fetchLists = async () => {
    try {
      const res = await api.get('/api/lists?limit=100');
      setAvailableLists(res.data.lists || []);
    } catch (err) {
      console.error('Failed to fetch lists:', err);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await api.get('/api/templates');
      setTemplates(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Extract links whenever bodyHtml changes
  useEffect(() => {
    if (!form.bodyHtml) {
      setDetectedLinks([]);
      return;
    }
    const regex = /href=["'](https?:\/\/[^"']+)["']/gi;
    const links = [];
    let match;
    while ((match = regex.exec(form.bodyHtml)) !== null) {
      if (!links.includes(match[1])) {
        links.push(match[1]);
      }
    }
    setDetectedLinks(links);
  }, [form.bodyHtml]);

  // Debounced search for individual contacts
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchContacts(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchContacts = async (query = '') => {
    try {
      setSearchLoading(true);
      const res = await api.get(`/api/contacts?search=${encodeURIComponent(query)}&limit=100`);
      setSearchResults(res.data.contacts || []);
    } catch (err) {
      console.error(err);
    } finally {
      setSearchLoading(false);
    }
  };

  // Handle selecting an entire List
  const handleListSelect = async (listId) => {
    setSelectedListId(listId);
    if (!listId) return;

    try {
      const res = await api.get(`/api/lists/${listId}?limit=1000`);
      const listContacts = res.data.contacts || [];

      // Add contacts from the list that aren't already selected
      setSelectedContacts(prev => {
        const existingIds = new Set(prev.map(c => c.id));
        const newContacts = listContacts.filter(c => !existingIds.has(c.id));
        return [...prev, ...newContacts];
      });
    } catch (err) {
      alert('Failed to load list members');
    }
  };

  // Add individual contact
  const addContactToCampaign = (contact) => {
    if (selectedContacts.some(c => c.id === contact.id)) return;
    setSelectedContacts(prev => [...prev, contact]);
  };

  // Remove contact from selection
  const removeContactFromCampaign = (contactId) => {
    setSelectedContacts(prev => prev.filter(c => c.id !== contactId));
  };

  const handleLinkNameChange = (url, name) => {
    setLinkNames(prev => ({ ...prev, [url]: name }));
  };

  const insertTag = (tag) => {
    setForm(prev => ({ ...prev, bodyHtml: prev.bodyHtml + tag }));
  };

  const applyTemplate = (template) => {
    setForm(prev => ({
      ...prev,
      subject: prev.subject || template.subject || '',
      bodyHtml: template.bodyHtml || ''
    }));
    setShowTemplateModal(false);
  };

  const openEditSelectedListModal = async () => {
    if (!selectedListId) return;
    try {
      const res = await api.get(`/api/lists/${selectedListId}?limit=1000`);
      setEditingList(res.data);
      setEditListForm({ name: res.data.name, description: res.data.description || '' });
      setEditListContactIds((res.data.contacts || []).map(c => c.id));
      setShowEditListModal(true);
    } catch (err) {
      alert('Failed to load list details for editing');
    }
  };

  const fetchEditListSearchContacts = async (query) => {
    try {
      const res = await api.get(`/api/contacts?search=${encodeURIComponent(query)}&limit=100`);
      setEditListSearchContacts(res.data.contacts || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (showEditListModal) {
      const timer = setTimeout(() => {
        fetchEditListSearchContacts(editListSearch);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [editListSearch, showEditListModal]);

  const toggleEditListContact = (contactId) => {
    setEditListContactIds(prev =>
      prev.includes(contactId) ? prev.filter(id => id !== contactId) : [...prev, contactId]
    );
  };

  const handleSaveEditedList = async (e) => {
    e.preventDefault();
    if (!editingList) return;
    try {
      await api.put(`/api/lists/${editingList.id}`, {
        name: editListForm.name,
        description: editListForm.description,
        contactIds: editListContactIds
      });

      const freshListRes = await api.get(`/api/lists/${editingList.id}?limit=1000`);
      const freshListContacts = freshListRes.data.contacts || [];

      setSelectedContacts(freshListContacts);
      setShowEditListModal(false);
      fetchLists();
    } catch (err) {
      alert('Failed to save list edits');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.bodyHtml.trim() && !form.bodyText.trim()) {
      setContentError('Add HTML content or a plain text message before creating the campaign.');
      return;
    }
    setContentError('');

    if (selectedContacts.length === 0) {
      alert('Please select at least one recipient for this campaign.');
      return;
    }

    if (isJobApplication) {
      const attachments = [...activeExistingAttachments, ...newAttachments];
      if (attachments.length > 1 || attachments.some(file => (file.mimeType || file.type) !== 'application/pdf')) {
        setAttachmentError('Job application campaigns can contain only one PDF resume.');
        return;
      }
      if (totalAttachmentBytes >= 1024 * 1024) {
        setAttachmentError('The resume PDF must be smaller than 1 MB.');
        return;
      }
    }

    setSaving(true);
    try {
      const customLinks = detectedLinks.map(url => ({
        originalUrl: url,
        name: linkNames[url] || ''
      }));

      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.append(key, value || ''));
      payload.append('contactIds', JSON.stringify(selectedContacts.map(c => c.id)));
      payload.append('customLinks', JSON.stringify(customLinks));
      payload.append('removeAttachmentIds', JSON.stringify(removedAttachmentIds));
      newAttachments.forEach(file => payload.append('attachments', file));

      if (isEditMode) {
        await api.put(`/api/campaigns/${id}`, payload);
        alert('Campaign updated successfully!');
        navigate(`/campaigns/${id}`);
      } else {
        const res = await api.post('/api/campaigns', payload);
        navigate(`/campaigns/${res.data.id}`);
      }
    } catch (err) {
      alert(err.response?.data?.error || `Failed to ${isEditMode ? 'update' : 'create'} campaign`);
    } finally {
      setSaving(false);
    }
  };

  if (loadingCampaign) {
    return <div className="text-center py-12 text-slate-500 dark:text-slate-400">Loading campaign details...</div>;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/campaigns')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg shrink-0 text-slate-700 dark:text-slate-300" aria-label="Go back">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">{isEditMode ? 'Edit Campaign' : 'New Campaign'}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{isEditMode ? 'Modify draft campaign details and audience' : 'Design email content and choose audience recipients'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-4 sm:p-6 space-y-4">
            <div>
              <label className="label">Campaign Type *</label>
              <select
                className="input text-xs sm:text-sm"
                value={form.campaignType}
                onChange={e => handleCampaignTypeChange(e.target.value)}
              >
                <option value="MARKETING">Marketing campaign</option>
                <option value="JOB_APPLICATION">Job application from personal email</option>
              </select>
            </div>

            {isJobApplication ? (
              <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 dark:border-cyan-900 dark:bg-cyan-950/30">
                <div className="flex items-start gap-3">
                  <BriefcaseBusiness className="mt-0.5 h-5 w-5 shrink-0 text-cyan-700 dark:text-cyan-400" />
                  <div>
                    <p className="text-sm font-bold text-cyan-950 dark:text-cyan-100">Personal job application delivery</p>
                    <p className="mt-1 text-xs leading-5 text-cyan-800 dark:text-cyan-300">Open tracking stays enabled. Links remain direct and are not rewritten. The marketing unsubscribe footer and list headers are disabled. A random 3–7 minute delay is used between recipients, with no application daily-count limit.</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
                <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700 dark:text-indigo-400" />
                <div>
                  <p className="text-sm font-bold text-indigo-950 dark:text-indigo-100">Standard tracked campaign</p>
                  <p className="mt-1 text-xs leading-5 text-indigo-800 dark:text-indigo-300">Open and click tracking, visible unsubscribe content, one-click list headers, and normal campaign pacing remain enabled.</p>
                </div>
              </div>
            )}

            <div>
              <label className="label">Campaign Name *</label>
              <input
                type="text"
                className="input text-xs sm:text-sm"
                placeholder="e.g. Q3 Product Launch Announcement"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Subject Line *</label>
              <input
                type="text"
                className="input text-xs sm:text-sm"
                placeholder="e.g. Exclusive Update for our Valued Members!"
                value={form.subject}
                onChange={e => setForm({ ...form, subject: e.target.value })}
                required
              />
            </div>
            {smtpConfig ? (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="flex min-w-0 items-center gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" /><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Verified sender</p><p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{smtpConfig.fromName || smtpConfig.fromEmail} &lt;{smtpConfig.fromEmail}&gt;</p></div></div>
                <button type="button" onClick={() => navigate('/settings/smtp')} className="shrink-0 text-xs font-bold text-indigo-600 hover:underline">Change</button>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">Configure and verify SMTP before creating this campaign. <button type="button" onClick={() => navigate('/settings/smtp')} className="font-bold underline">Open SMTP settings</button></div>
            )}
          </div>

          <div className="card space-y-4 p-4 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white"><Paperclip className="h-5 w-5 text-indigo-600" />{isJobApplication ? 'Resume attachment' : 'Campaign attachments'}</h3><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isJobApplication ? 'One PDF resume smaller than 1 MB.' : 'Up to 3 PDF or video files, 5 MB combined per campaign.'}</p></div><span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{(totalAttachmentBytes / 1024 / 1024).toFixed(2)} / {isJobApplication ? '1' : '5'} MB</span></div>
            {attachmentError && <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{attachmentError}</div>}
            {(activeExistingAttachments.length > 0 || newAttachments.length > 0) && <div className="space-y-2">
              {activeExistingAttachments.map(file => <div key={file.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 dark:bg-indigo-950/50">{file.mimeType.startsWith('video/') ? <Video className="h-4 w-4 text-indigo-600" /> : <FileText className="h-4 w-4 text-indigo-600" />}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{file.fileName}</p><p className="text-xs text-slate-400">{(file.sizeBytes / 1024 / 1024).toFixed(2)} MB · Uploaded</p></div><button type="button" onClick={() => setRemovedAttachmentIds(ids => [...ids, file.id])} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${file.fileName}`}><Trash2 className="h-4 w-4" /></button></div>)}
              {newAttachments.map((file, index) => <div key={`${file.name}-${file.lastModified}`} className="flex items-center gap-3 rounded-xl border border-cyan-200 bg-cyan-50/50 p-3 dark:border-cyan-900 dark:bg-cyan-950/20"><div className="grid h-9 w-9 place-items-center rounded-lg bg-white dark:bg-slate-900">{file.type.startsWith('video/') ? <Video className="h-4 w-4 text-cyan-600" /> : <FileText className="h-4 w-4 text-cyan-600" />}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{file.name}</p><p className="text-xs text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB · Ready to upload</p></div><button type="button" onClick={() => setNewAttachments(files => files.filter((_, itemIndex) => itemIndex !== index))} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${file.name}`}><Trash2 className="h-4 w-4" /></button></div>)}
            </div>}
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:hover:bg-indigo-950/20"><Paperclip className="h-6 w-6 text-indigo-500" /><span className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">{isJobApplication ? 'Choose resume PDF' : 'Choose PDF or video'}</span><span className="mt-1 text-xs text-slate-400">{isJobApplication ? 'PDF only, smaller than 1 MB' : 'PDF, MP4, WebM, or MOV'}</span><input type="file" multiple={!isJobApplication} accept={isJobApplication ? '.pdf,application/pdf' : '.pdf,.mp4,.webm,.mov,application/pdf,video/mp4,video/webm,video/quicktime'} className="sr-only" onChange={handleAttachmentSelection} disabled={activeExistingAttachments.length + newAttachments.length >= (isJobApplication ? 1 : 3)} /></label>
          </div>

          <div className="card p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <label className="label mb-0">HTML Email (optional)</label>
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(true)}
                  className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md font-semibold transition-colors flex items-center gap-1 border border-blue-200 dark:border-blue-900/50"
                >
                  ✨ Select Template
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['{{firstName}}','{{lastName}}','{{email}}','{{company}}'].map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => insertTag(tag)}
                    className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 font-mono transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Provide HTML, plain text, or both. At least one version is required.</p>
            {contentError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                {contentError}
              </div>
            )}
            <textarea
              className="input font-mono text-xs sm:text-sm"
              rows={12}
              value={form.bodyHtml}
              onChange={e => {
                setForm({ ...form, bodyHtml: e.target.value });
                if (e.target.value.trim() || form.bodyText.trim()) setContentError('');
              }}
              placeholder="<p>Hello {{firstName}},</p><p>Check out our latest product feature <a href='https://example.com/demo'>here</a>!</p>"
            />
            <div>
              <label className="label">Plain Text Email (optional)</label>
              <textarea
                className="input text-xs sm:text-sm"
                rows={3}
                value={form.bodyText}
                onChange={e => {
                  setForm({ ...form, bodyText: e.target.value });
                  if (e.target.value.trim() || form.bodyHtml.trim()) setContentError('');
                }}
                placeholder="Hello {{firstName}}, type your plain text email here..."
              />
            </div>
          </div>

          {/* Tracked Links */}
          {detectedLinks.length > 0 && !isJobApplication && (
            <div className="card p-4 sm:p-6 border-l-4 border-blue-600 dark:border-blue-500 space-y-3">
              <div className="flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base">
                  Detected Links in Email ({detectedLinks.length})
                </h3>
              </div>
              <div className="space-y-3 pt-2">
                {detectedLinks.map((url, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg space-y-2 border border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-2 min-w-0">
                      <Tag className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate flex-1">{url}</span>
                    </div>
                    <input
                      type="text"
                      className="input text-xs sm:text-sm py-1.5"
                      placeholder="e.g. Call To Action Button"
                      value={linkNames[url] || ''}
                      onChange={e => handleLinkNameChange(url, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          {detectedLinks.length > 0 && isJobApplication && (
            <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-xs leading-5 text-cyan-800 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-300">
              This template contains {detectedLinks.length} direct {detectedLinks.length === 1 ? 'link' : 'links'}. Job application mode leaves every destination unchanged and does not create click redirects. Open tracking remains active through the email pixel.
            </div>
          )}
        </div>

        {/* Right Column: Recipient Selection */}
        <div className="space-y-4">
          <div className="card p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Recipients ({selectedContacts.length})
              </h3>
              {selectedContacts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedContacts([])}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Select a List Option */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="label mb-0 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  Option 1: Select a List
                </label>
                {canEditSelectedList && (
                  <button
                    type="button"
                    onClick={openEditSelectedListModal}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit List
                  </button>
                )}
              </div>

              <select
                className="input text-xs sm:text-sm"
                value={selectedListId}
                onChange={e => handleListSelect(e.target.value)}
              >
                <option value="">-- Choose a Contact List --</option>
                {availableLists.map(list => (
                  <option key={list.id} value={list.id}>
                    {list.name} — {list._count?.contacts || 0} users
                  </option>
                ))}
              </select>
            </div>

            {/* Option 2: Search & Add Individual Users */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="label mb-0 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Option 2: Search & Add Users
              </label>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  placeholder="Search users by name or email..."
                  className="input pl-10 text-xs sm:text-sm"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Search Results List */}
              <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
                {searchLoading ? (
                  <div className="p-3 text-xs text-center text-slate-500 dark:text-slate-400">Searching users...</div>
                ) : searchResults.length === 0 ? (
                  <div className="p-3 text-xs text-center text-slate-500 dark:text-slate-400">No users found</div>
                ) : (
                  searchResults.map(contact => {
                    const isAlreadySelected = selectedContacts.some(c => c.id === contact.id);
                    return (
                      <div key={contact.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {contact.firstName} {contact.lastName}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 truncate font-mono">{contact.email}</p>
                        </div>
                        {isAlreadySelected ? (
                          <span className="text-[10px] bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400 font-semibold px-2 py-0.5 rounded shrink-0">
                            Added
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addContactToCampaign(contact)}
                            className="btn-secondary py-1 px-2 text-[11px] flex items-center gap-1 shrink-0"
                          >
                            <UserPlus className="w-3.5 h-3.5" /> Add
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Currently Selected Campaign Recipients */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="label mb-0 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Selected Recipients ({selectedContacts.length})
              </label>

              <div className="max-h-60 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                {selectedContacts.length === 0 ? (
                  <div className="p-4 text-xs text-center text-slate-400 dark:text-slate-500">
                    No recipients selected yet. Select a list or add individual users above.
                  </div>
                ) : (
                  selectedContacts.map(c => (
                    <div key={c.id} className="p-2.5 flex items-center justify-between gap-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{c.firstName} {c.lastName}</p>
                        <p className="text-slate-500 dark:text-slate-400 truncate font-mono text-[11px]">{c.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeContactFromCampaign(c.id)}
                        className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Remove recipient"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || selectedContacts.length === 0 || !smtpConfig}
            className="w-full btn-primary py-3 disabled:opacity-50 text-sm font-medium shadow-sm"
          >
            {saving ? `${isEditMode ? 'Updating' : 'Creating'} Campaign...` : `${isEditMode ? 'Save Campaign Changes' : 'Create Campaign'} (${selectedContacts.length} recipients)`}
          </button>
        </div>
      </form>

      {/* INLINE EDIT LIST MODAL */}
      {showEditListModal && editingList && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col my-auto border border-slate-200 dark:border-slate-800">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg">Edit List: {editingList.name}</h3>
              <button type="button" onClick={() => setShowEditListModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedList} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="label">List Name *</label>
                <input
                  type="text"
                  className="input text-xs sm:text-sm"
                  required
                  value={editListForm.name}
                  onChange={e => setEditListForm({ ...editListForm, name: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input text-xs sm:text-sm"
                  rows={2}
                  value={editListForm.description}
                  onChange={e => setEditListForm({ ...editListForm, description: e.target.value })}
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="label mb-0">List Members ({editListContactIds.length} members)</label>
                </div>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search users to add/remove..."
                    className="input pl-10 text-xs sm:text-sm"
                    value={editListSearch}
                    onChange={e => setEditListSearch(e.target.value)}
                  />
                </div>

                <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                  {editListSearchContacts.map(c => {
                    const isSelected = editListContactIds.includes(c.id);
                    return (
                      <div
                        key={c.id}
                        onClick={() => toggleEditListContact(c.id)}
                        className={`p-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 text-xs ${
                          isSelected ? 'bg-blue-50/70 dark:bg-blue-950/40' : ''
                        }`}
                      >
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">{c.firstName} {c.lastName}</p>
                          <p className="text-slate-500 dark:text-slate-400 font-mono">{c.email}</p>
                        </div>
                        <div className={`w-5 h-5 rounded border flex items-center justify-center ${
                          isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button type="submit" className="btn-primary flex-1 py-2 text-xs sm:text-sm">
                  Save List & Update Recipients
                </button>
                <button type="button" onClick={() => setShowEditListModal(false)} className="btn-secondary flex-1 py-2 text-xs sm:text-sm">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEMPLATE PICKER MODAL */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-4xl max-h-[85vh] flex flex-col my-auto border border-slate-200 dark:border-slate-800">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg">Choose Email Template</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Select a pre-designed template to load into your email body.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50 dark:bg-slate-950/60">
              {templates.custom && templates.custom.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Your Saved Templates</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {templates.custom.map(t => (
                      <div key={t.id} className="bg-white dark:bg-slate-900 p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all space-y-2 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">{t.category || 'Custom'}</span>
                          </div>
                          <h5 className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-1">{t.name}</h5>
                          {t.subject && <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Subject: {t.subject}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => applyTemplate(t)}
                          className="w-full btn-primary text-xs py-2 mt-2 font-medium"
                        >
                          Use This Template
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Starter Templates</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {templates.defaults && templates.defaults.map(t => (
                    <div key={t.id} className="bg-white dark:bg-slate-900 p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all space-y-2 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">{t.category}</span>
                        </div>
                        <h5 className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-1">{t.name}</h5>
                        {t.subject && <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Subject: {t.subject}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => applyTemplate(t)}
                        className="w-full btn-primary text-xs py-2 mt-2 font-medium"
                      >
                        Use This Template
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
