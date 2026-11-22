import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Plus, Trash2, Edit3, Search, Users, FolderOpen, UserPlus, UserMinus, X, Check, EyeOff } from 'lucide-react';

export default function Lists() {
  const { user } = useAuth();
  const [lists, setLists] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedList, setSelectedList] = useState(null);

  // Form states
  const [listForm, setListForm] = useState({ name: '', description: '' });
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  // Existing Users Picker State (for create/edit)
  const [allContacts, setAllContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSource, setContactSource] = useState('ALL');

  // List View Members State
  const [listMembers, setListMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberLoading, setMemberLoading] = useState(false);
  const canManage = list => user?.role === 'SUPERADMIN' || list?.createdById === user?.id;

  useEffect(() => {
    fetchLists();
  }, [search]);

  const fetchLists = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/lists?search=${encodeURIComponent(search)}`);
      setLists(res.data.lists || []);
    } catch (err) {
      console.error('Failed to fetch lists:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchContacts = async (query = '', source = 'ALL') => {
    try {
      setContactLoading(true);
      if (source === 'UNOPENED') {
        const res = await api.get(`/api/lists/audiences/unopened?search=${encodeURIComponent(query)}`);
        setAllContacts(res.data.contacts || []);
        return;
      }

      const pageSize = 250;
      const firstPage = await api.get(`/api/contacts?search=${encodeURIComponent(query)}&page=1&limit=${pageSize}`);
      const contacts = [...(firstPage.data.contacts || [])];
      const totalPages = Number(firstPage.data.pages || 1);

      for (let page = 2; page <= totalPages; page += 1) {
        const response = await api.get(`/api/contacts?search=${encodeURIComponent(query)}&page=${page}&limit=${pageSize}`);
        contacts.push(...(response.data.contacts || []));
      }

      setAllContacts(contacts);
    } catch (err) {
      console.error(err);
    } finally {
      setContactLoading(false);
    }
  };

  useEffect(() => {
    if (showCreateModal || showEditModal) {
      const timer = setTimeout(() => {
        fetchContacts(contactSearch, showCreateModal ? contactSource : 'ALL');
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [contactSearch, contactSource, showCreateModal, showEditModal]);

  const openCreateModal = () => {
    setListForm({ name: '', description: '' });
    setSelectedUserIds([]);
    setContactSearch('');
    setContactSource('ALL');
    fetchContacts('', 'ALL');
    setShowCreateModal(true);
  };

  const handleContactSourceChange = source => {
    setContactSource(source);
    setSelectedUserIds([]);
    setContactSearch('');
    setAllContacts([]);
  };

  const selectAllVisibleContacts = () => {
    setSelectedUserIds(current => [...new Set([...current, ...allContacts.map(contact => contact.id)])]);
  };

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!listForm.name.trim()) return;
    try {
      await api.post('/api/lists', {
        name: listForm.name,
        description: listForm.description,
        contactIds: selectedUserIds
      });
      setShowCreateModal(false);
      fetchLists();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create list');
    }
  };

  const openEditModal = async (list) => {
    setSelectedList(list);
    setListForm({ name: list.name, description: list.description || '' });
    setContactSearch('');
    setShowEditModal(true);
    fetchContacts('');
    try {
      const res = await api.get(`/api/lists/${list.id}?limit=1000`);
      const existingMemberIds = (res.data.contacts || []).map(c => c.id);
      setSelectedUserIds(existingMemberIds);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateList = async (e) => {
    e.preventDefault();
    if (!selectedList || !listForm.name.trim()) return;
    try {
      await api.put(`/api/lists/${selectedList.id}`, {
        name: listForm.name,
        description: listForm.description,
        contactIds: selectedUserIds
      });
      setShowEditModal(false);
      setSelectedList(null);
      fetchLists();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update list');
    }
  };

  const handleDeleteList = async (id, name) => {
    if (!confirm(`Are you sure you want to delete list "${name}"? This action cannot be undone.`)) return;
    try {
      await api.delete(`/api/lists/${id}`);
      fetchLists();
    } catch (err) {
      alert('Failed to delete list');
    }
  };

  const openViewModal = async (list) => {
    setSelectedList(list);
    setMemberSearch('');
    setShowViewModal(true);
    fetchListMembers(list.id, '');
  };

  const fetchListMembers = async (listId, query) => {
    try {
      setMemberLoading(true);
      const res = await api.get(`/api/lists/${listId}?search=${encodeURIComponent(query)}&limit=100`);
      setListMembers(res.data.contacts || []);
    } catch (err) {
      console.error(err);
    } finally {
      setMemberLoading(false);
    }
  };

  useEffect(() => {
    if (showViewModal && selectedList) {
      const timer = setTimeout(() => {
        fetchListMembers(selectedList.id, memberSearch);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [memberSearch]);

  const handleRemoveMember = async (contactId) => {
    if (!selectedList) return;
    try {
      await api.delete(`/api/lists/${selectedList.id}/contacts/${contactId}`);
      fetchListMembers(selectedList.id, memberSearch);
      fetchLists();
    } catch (err) {
      alert('Failed to remove contact');
    }
  };

  const toggleUserSelection = (id) => {
    setSelectedUserIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">User Lists</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Organize contacts into custom email target lists</p>
        </div>
        <button
          onClick={openCreateModal}
          className="btn-primary flex items-center justify-center gap-2 text-xs sm:text-sm py-2 px-4 shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          Create New List
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
        <input
          type="text"
          placeholder="Search lists by name or description..."
          className="input pl-10 text-xs sm:text-sm"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Lists Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 dark:text-slate-400">Loading lists...</div>
      ) : lists.length === 0 ? (
        <div className="card p-8 text-center space-y-3">
          <FolderOpen className="w-12 h-12 text-slate-400 dark:text-slate-500 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">No lists found</h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Create a list to segment your contacts for targeted email campaigns.
          </p>
          <button onClick={openCreateModal} className="btn-primary text-xs sm:text-sm py-2 px-4">
            Create List Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {lists.map(list => (
            <div key={list.id} className="card p-4 sm:p-5 hover:shadow-md transition-shadow flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 rounded-lg">
                      <FolderOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">{list.name}</h3>
                      <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {list._count?.contacts || 0} contacts
                      </span>
                    </div>
                  </div>
                </div>
                {list.description && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mt-1">{list.description}</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  onClick={() => openViewModal(list)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 font-medium flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" /> View Members
                </button>
                {canManage(list) ? <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEditModal(list)}
                    className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Edit List"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteList(list.id, list.name)}
                    className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Delete List"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div> : <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Shared</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE LIST MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col my-auto border border-slate-200 dark:border-slate-800">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg">Create New List</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateList} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="label">List Name *</label>
                <input
                  type="text"
                  placeholder="e.g. VIP Customers, Newsletter Subscribers"
                  className="input text-xs sm:text-sm"
                  required
                  value={listForm.name}
                  onChange={e => setListForm({ ...listForm, name: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Description (Optional)</label>
                <textarea
                  placeholder="Describe the target audience for this list..."
                  className="input text-xs sm:text-sm"
                  rows={2}
                  value={listForm.description}
                  onChange={e => setListForm({ ...listForm, description: e.target.value })}
                />
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div>
                  <label className="label">Contact Source</label>
                  <select
                    className="input text-xs sm:text-sm"
                    value={contactSource}
                    onChange={event => handleContactSourceChange(event.target.value)}
                  >
                    <option value="ALL">All available contacts</option>
                    <option value="UNOPENED">Previously emailed but not opened</option>
                  </select>
                </div>

                {contactSource === 'UNOPENED' && (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
                    <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <p className="text-xs font-bold text-amber-900 dark:text-amber-200">Unopened recipients across all your campaigns</p>
                      <p className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-300">Shows each contact once when at least one successful campaign delivery from your account remains unopened. Emails sent by other accounts are not included.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Add Existing Users Section */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="label mb-0">Add Existing Users ({selectedUserIds.length} selected)</label>
                  <div className="flex items-center gap-3">
                    {allContacts.some(contact => !selectedUserIds.includes(contact.id)) && (
                      <button
                        type="button"
                        onClick={selectAllVisibleContacts}
                        className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Select all {allContacts.length}
                      </button>
                    )}
                    {selectedUserIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedUserIds([])}
                        className="text-xs text-red-600 dark:text-red-400 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder={contactSource === 'UNOPENED' ? 'Search unopened recipients...' : 'Search users by name or email...'}
                    className="input pl-10 text-xs sm:text-sm"
                    value={contactSearch}
                    onChange={e => setContactSearch(e.target.value)}
                  />
                </div>

                <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                  {contactLoading ? (
                    <div className="p-3 text-xs text-center text-slate-500 dark:text-slate-400">Searching contacts...</div>
                  ) : allContacts.length === 0 ? (
                    <div className="p-3 text-xs text-center text-slate-500 dark:text-slate-400">No contacts found</div>
                  ) : (
                    allContacts.map(c => {
                      const isSelected = selectedUserIds.includes(c.id);
                      return (
                        <div
                          key={c.id}
                          onClick={() => toggleUserSelection(c.id)}
                          className={`p-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 text-xs ${
                            isSelected ? 'bg-blue-50/70 dark:bg-blue-950/40' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-slate-100">{c.firstName} {c.lastName}</p>
                            <p className="truncate text-slate-500 dark:text-slate-400 font-mono">{c.email}</p>
                            {contactSource === 'UNOPENED' && (
                              <p className="mt-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                {c.unopenedCampaignCount} unopened {c.unopenedCampaignCount === 1 ? 'campaign' : 'campaigns'}{c.lastCampaign?.name ? ` · Latest: ${c.lastCampaign.name}` : ''}
                              </p>
                            )}
                          </div>
                          <div className={`w-5 h-5 rounded border flex items-center justify-center ${
                            isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'
                          }`}>
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button type="submit" className="btn-primary flex-1 py-2 text-xs sm:text-sm">
                  Create List
                </button>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary flex-1 py-2 text-xs sm:text-sm">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT LIST MODAL */}
      {showEditModal && selectedList && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col my-auto border border-slate-200 dark:border-slate-800">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg">Edit List: {selectedList.name}</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateList} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="label">List Name *</label>
                <input
                  type="text"
                  className="input text-xs sm:text-sm"
                  required
                  value={listForm.name}
                  onChange={e => setListForm({ ...listForm, name: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input text-xs sm:text-sm"
                  rows={2}
                  value={listForm.description}
                  onChange={e => setListForm({ ...listForm, description: e.target.value })}
                />
              </div>

              {/* Manage List Contacts */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="label mb-0">Manage Members ({selectedUserIds.length} selected)</label>
                  {selectedUserIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedUserIds([])}
                      className="text-xs text-red-600 dark:text-red-400 hover:underline"
                    >
                      Remove All
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search existing users to add/remove..."
                    className="input pl-10 text-xs sm:text-sm"
                    value={contactSearch}
                    onChange={e => setContactSearch(e.target.value)}
                  />
                </div>

                <div className="max-h-52 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                  {contactLoading ? (
                    <div className="p-3 text-xs text-center text-slate-500 dark:text-slate-400">Searching users...</div>
                  ) : allContacts.length === 0 ? (
                    <div className="p-3 text-xs text-center text-slate-500 dark:text-slate-400">No users found</div>
                  ) : (
                    allContacts.map(c => {
                      const isSelected = selectedUserIds.includes(c.id);
                      return (
                        <div
                          key={c.id}
                          onClick={() => toggleUserSelection(c.id)}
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
                    })
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button type="submit" className="btn-primary flex-1 py-2 text-xs sm:text-sm">
                  Save Changes
                </button>
                <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary flex-1 py-2 text-xs sm:text-sm">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW LIST MEMBERS MODAL */}
      {showViewModal && selectedList && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-3xl max-h-[85vh] flex flex-col my-auto border border-slate-200 dark:border-slate-800">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg">List Members: {selectedList.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedList.description || 'No description provided'}</p>
              </div>
              <button onClick={() => setShowViewModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  placeholder="Filter list members..."
                  className="input pl-10 text-xs sm:text-sm"
                  value={memberSearch}
                  onChange={e => setMemberSearch(e.target.value)}
                />
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-xs sm:text-sm text-left min-w-[500px]">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5">Company</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {memberLoading ? (
                      <tr>
                        <td colSpan={4} className="text-center py-6 text-slate-500 dark:text-slate-400">Loading members...</td>
                      </tr>
                    ) : listMembers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-6 text-slate-500 dark:text-slate-400">No members in this list</td>
                      </tr>
                    ) : (
                      listMembers.map(m => (
                        <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{m.firstName} {m.lastName}</td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">{m.email}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{m.company || '-'}</td>
                          <td className="px-4 py-3 text-right">
                            {canManage(selectedList) && <button
                              onClick={() => handleRemoveMember(m.id)}
                              className="text-red-600 dark:text-red-400 hover:text-red-800 font-semibold p-1 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                            >
                              Remove
                            </button>}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button onClick={() => setShowViewModal(false)} className="btn-secondary text-xs sm:text-sm py-2 px-6">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
