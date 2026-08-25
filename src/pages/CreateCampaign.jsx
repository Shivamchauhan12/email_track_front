import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { ArrowLeft, Link as LinkIcon, Tag, ListFilter, Search, UserPlus, X, Edit3, Check, Users } from 'lucide-react';

export default function CreateCampaign() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [form, setForm] = useState({
    name: '',
    subject: '',
    fromEmail: '',
    fromName: '',
    bodyHtml: '',
    bodyText: ''
  });

  // Recipient selection states
  const [selectedListId, setSelectedListId] = useState('');
  const [availableLists, setAvailableLists] = useState([]);
  const [selectedContacts, setSelectedContacts] = useState([]); // full objects or list of contacts
  const [detectedLinks, setDetectedLinks] = useState([]);
  const [linkNames, setLinkNames] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadingCampaign, setLoadingCampaign] = useState(isEditMode);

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

  useEffect(() => {
    fetchLists();
    fetchTemplates();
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
        bodyText: data.bodyText || ''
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
    } catch (err) {
      console.error(err);
      alert('Failed to load campaign for editing.');
      navigate('/campaigns');
    } finally {
      setLoadingCampaign(false);
    }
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
    if (selectedContacts.length === 0) {
      alert('Please select at least one recipient for this campaign.');
      return;
    }

    setSaving(true);
    try {
      const customLinks = detectedLinks.map(url => ({
        originalUrl: url,
        name: linkNames[url] || ''
      }));

      const payload = {
        ...form,
        contactIds: selectedContacts.map(c => c.id),
        customLinks
      };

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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">From Email *</label>
                <input
                  type="email"
                  className="input text-xs sm:text-sm"
                  placeholder="newsletter@company.com"
                  value={form.fromEmail}
                  onChange={e => setForm({ ...form, fromEmail: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label">From Name</label>
                <input
                  type="text"
                  className="input text-xs sm:text-sm"
                  placeholder="e.g. Sarah from Acme"
                  value={form.fromName}
                  onChange={e => setForm({ ...form, fromName: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="card p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <label className="label mb-0">Email Body (HTML) *</label>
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
            <textarea
              className="input font-mono text-xs sm:text-sm"
              rows={12}
              value={form.bodyHtml}
              onChange={e => setForm({ ...form, bodyHtml: e.target.value })}
              placeholder="<p>Hello {{firstName}},</p><p>Check out our latest product feature <a href='https://example.com/demo'>here</a>!</p>"
              required
            />
            <div>
              <label className="label">Plain Text Version (optional)</label>
              <textarea
                className="input text-xs sm:text-sm"
                rows={3}
                value={form.bodyText}
                onChange={e => setForm({ ...form, bodyText: e.target.value })}
              />
            </div>
          </div>

          {/* Tracked Links */}
          {detectedLinks.length > 0 && (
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
                {selectedListId && (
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
            disabled={saving || selectedContacts.length === 0}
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
