import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Plus, Trash2, Upload, Search, Image as ImageIcon, Loader2 } from 'lucide-react';
import { extractEmailsFromImages, formatEmailsForBulkImport } from '../utils/emailOcr';

export default function Contacts() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [newContact, setNewContact] = useState({ email: '', firstName: '', lastName: '', company: '', tags: '' });
  const [bulkText, setBulkText] = useState('');
  const [bulkListOption, setBulkListOption] = useState('none');
  const [bulkNewListName, setBulkNewListName] = useState('');
  const [bulknewListDesc, setBulknewListDesc] = useState('');
  const [bulkSelectedListId, setBulkSelectedListId] = useState('');
  const [bulkOnlyNewToList, setBulkOnlyNewToList] = useState(true);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const ocrInProgressRef = useRef(false);
  const [availableLists, setAvailableLists] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContacts();
    fetchLists();
  }, [search]);

  const fetchContacts = async () => {
    try {
      const res = await api.get(`/api/contacts?search=${search}&limit=100`);
      setContacts(res.data.contacts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLists = async () => {
    try {
      const res = await api.get('/api/lists?limit=100');
      setAvailableLists(res.data.lists || []);
    } catch (err) {
      console.error('Failed to fetch lists:', err);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/contacts', newContact);
      setNewContact({ email: '', firstName: '', lastName: '', company: '', tags: '' });
      setShowAdd(false);
      fetchContacts();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add contact');
    }
  };

  const handleBulk = async (e) => {
    e.preventDefault();
    try {
      const lines = bulkText.trim().split('\n');
      const contactsData = lines.map(line => {
        const [email, firstName, lastName, company, tags] = line.split(',').map(s => s.trim());
        return { email, firstName, lastName, company, tags };
      }).filter(c => c.email);

      const res = await api.post('/api/contacts/bulk', {
        contacts: contactsData,
        listOption: bulkListOption,
        listId: bulkSelectedListId,
        newListName: bulkNewListName,
        listDescription: bulknewListDesc,
        onlyNewToList: bulkOnlyNewToList
      });

      let alertMsg = `Import completed!\n• Created: ${res.data.created}\n• Skipped (existing): ${res.data.skipped}`;
      if (res.data.listId) {
        alertMsg += `\n• Added to List ID: ${res.data.listId} (${res.data.addedToList ?? res.data.created} contacts)`;
      } else if (bulkListOption === 'create') {
        alertMsg += `\n• New list was not created (no new contacts to add)`;
      }

      alert(alertMsg);
      setShowBulk(false);
      setBulkText('');
      setBulkNewListName('');
      setBulknewListDesc('');
      setBulkSelectedListId('');
      setBulkListOption('none');
      setBulkOnlyNewToList(true);
      setOcrStatus('');
      fetchContacts();
      fetchLists();
    } catch (err) {
      alert('Bulk import failed');
    }
  };

  const handleExtractImages = async (fileList) => {
    if (ocrInProgressRef.current) return;
    const files = Array.from(fileList || []).filter(f => f.type?.startsWith('image/'));
    if (files.length === 0) return;

    ocrInProgressRef.current = true;
    setOcrLoading(true);
    setOcrStatus(`Preparing ${files.length} screenshot${files.length > 1 ? 's' : ''}...`);
    try {
      const extracted = await extractEmailsFromImages(files, ({ current, total }) => {
        setOcrStatus(`Scanning screenshot ${current} of ${total}...`);
      });

      if (extracted.length === 0) {
        setOcrStatus('No emails detected in the selected screenshots.');
        return;
      }

      let addedCount = 0;
      setBulkText(prev => {
        const existingEmails = new Set(
          prev
            .split('\n')
            .map(line => line.split(',')[0]?.trim().toLowerCase())
            .filter(Boolean)
        );

        const newEmails = extracted.filter(email => !existingEmails.has(email));
        addedCount = newEmails.length;
        if (newEmails.length === 0) return prev;

        const formatted = formatEmailsForBulkImport(newEmails);
        return prev.trim() ? `${prev.trim()}\n${formatted}` : formatted;
      });

      setOcrStatus(
        `Extracted ${extracted.length} unique email${extracted.length > 1 ? 's' : ''} (${addedCount} added to box).`
      );
    } catch (err) {
      console.error('OCR extraction failed:', err);
      setOcrStatus('Failed to extract emails from screenshots.');
    } finally {
      ocrInProgressRef.current = false;
      setOcrLoading(false);
    }
  };

  const handleBulkPaste = (e) => {
    if (ocrInProgressRef.current) return;
    const items = Array.from(e.clipboardData?.items || []);
    const pastedImages = items
      .filter(item => item.type?.startsWith('image/'))
      .map(item => item.getAsFile())
      .filter(Boolean);

    if (pastedImages.length > 0) {
      e.preventDefault();
      handleExtractImages(pastedImages);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this contact?')) return;
    try {
      await api.delete(`/api/contacts/${id}`);
      fetchContacts();
    } catch (err) {
      alert('Failed to delete');
    }
  };

  const canManage = contact => user?.role === 'SUPERADMIN' || contact.createdById === user?.id;
  const manageableLists = availableLists.filter(list => user?.role === 'SUPERADMIN' || list.createdById === user?.id);

  if (loading) return <div className="text-center py-12 text-slate-500 dark:text-slate-400">Loading contacts...</div>;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">Contacts</h2>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button onClick={() => setShowBulk(true)} className="btn-secondary flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs sm:text-sm py-2">
            <Upload className="w-4 h-4 shrink-0" /> <span className="truncate">Bulk Import</span>
          </button>
          <button onClick={() => setShowAdd(true)} className="btn-primary flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs sm:text-sm py-2">
            <Plus className="w-4 h-4 shrink-0" /> <span className="truncate">Add Contact</span>
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
        <input type="text" placeholder="Search contacts..." className="input pl-10 text-xs sm:text-sm"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {showAdd && (
        <div className="card p-4 sm:p-6">
          <h3 className="font-semibold text-base sm:text-lg text-slate-900 dark:text-slate-100 mb-4">Add Contact</h3>
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <input type="email" placeholder="Email *" className="input text-xs sm:text-sm" required
              value={newContact.email} onChange={e => setNewContact({...newContact, email: e.target.value})} />
            <input type="text" placeholder="First Name" className="input text-xs sm:text-sm"
              value={newContact.firstName} onChange={e => setNewContact({...newContact, firstName: e.target.value})} />
            <input type="text" placeholder="Last Name" className="input text-xs sm:text-sm"
              value={newContact.lastName} onChange={e => setNewContact({...newContact, lastName: e.target.value})} />
            <input type="text" placeholder="Company" className="input text-xs sm:text-sm"
              value={newContact.company} onChange={e => setNewContact({...newContact, company: e.target.value})} />
            <input type="text" placeholder="Tags (comma separated)" className="input text-xs sm:text-sm"
              value={newContact.tags} onChange={e => setNewContact({...newContact, tags: e.target.value})} />
            <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
              <button type="submit" className="btn-primary flex-1 text-xs sm:text-sm py-2">Save</button>
              <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary flex-1 text-xs sm:text-sm py-2">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {showBulk && (
        <div className="card p-4 sm:p-6 space-y-4" onPaste={handleBulkPaste}>
          <h3 className="font-semibold text-base sm:text-lg text-slate-900 dark:text-slate-100 mb-1">Bulk Import Contacts</h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Format: email, firstName, lastName, company, tags (one per line)</p>

          {/* Client-side Screenshot OCR Extractor */}
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              handleExtractImages(e.dataTransfer.files);
            }}
            className="p-3 bg-blue-50/60 dark:bg-blue-950/20 rounded-lg border border-dashed border-blue-300 dark:border-blue-800 space-y-2"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                <ImageIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Extract emails from screenshots (100% free, runs in browser)</span>
              </div>
              <label className={`btn-secondary w-full sm:w-auto justify-center text-xs sm:text-sm py-2 sm:py-1.5 px-3 inline-flex items-center gap-1.5 cursor-pointer ${ocrLoading ? 'opacity-60 pointer-events-none' : ''}`}>
                {ocrLoading ? <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin shrink-0" /> : <Upload className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />}
                <span>{ocrLoading ? 'Scanning...' : 'Upload Screenshots'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={ocrLoading}
                  className="hidden"
                  onChange={e => {
                    handleExtractImages(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Select multiple screenshots<span className="hidden sm:inline">, drag &amp; drop, or press <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-[10px]">Ctrl+V</kbd> to paste</span>. Sets <code>firstName</code> = email and leaves other fields empty.
            </p>
            {ocrStatus && (
              <p className="text-xs font-medium text-blue-700 dark:text-blue-300 break-words">{ocrStatus}</p>
            )}
          </div>

          <form onSubmit={handleBulk} className="space-y-4">
            <textarea
              className="input w-full font-mono text-xs sm:text-sm"
              rows={5}
              value={bulkText}
              onChange={e => setBulkText(e.target.value)}
              placeholder="john@example.com, John, Doe, Acme Inc, lead&#10;jane@example.com, Jane, Smith, Tech Corp, customer"
              required
            />

            {/* List Import Options */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
              <label className="label mb-1 text-slate-800 dark:text-slate-200 font-semibold">List Assignment Option</label>
              <div className="flex flex-col sm:flex-row gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="listOption"
                    value="none"
                    checked={bulkListOption === 'none'}
                    onChange={() => setBulkListOption('none')}
                    className="text-blue-600 dark:accent-blue-500"
                  />
                  <span>Don't add to a list</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="listOption"
                    value="create"
                    checked={bulkListOption === 'create'}
                    onChange={() => setBulkListOption('create')}
                    className="text-blue-600 dark:accent-blue-500"
                  />
                  <span>Create a new list</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="listOption"
                    value="existing"
                    checked={bulkListOption === 'existing'}
                    onChange={() => setBulkListOption('existing')}
                    className="text-blue-600 dark:accent-blue-500"
                  />
                  <span>Add to existing list</span>
                </label>
              </div>

              {bulkListOption === 'create' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <input
                    type="text"
                    placeholder="New List Name *"
                    className="input text-xs sm:text-sm"
                    required
                    value={bulkNewListName}
                    onChange={e => setBulkNewListName(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="List Description (optional)"
                    className="input text-xs sm:text-sm"
                    value={bulknewListDesc}
                    onChange={e => setBulknewListDesc(e.target.value)}
                  />
                </div>
              )}

              {bulkListOption === 'existing' && (
                <div className="pt-2">
                  <select
                    className="input text-xs sm:text-sm"
                    value={bulkSelectedListId}
                    onChange={e => setBulkSelectedListId(e.target.value)}
                    required
                  >
                    <option value="">-- Select an Existing List --</option>
                    {manageableLists.map(l => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l._count?.contacts || 0} users)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {bulkListOption !== 'none' && (
                <label className="flex items-start sm:items-center gap-2 pt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bulkOnlyNewToList}
                    onChange={e => setBulkOnlyNewToList(e.target.checked)}
                    className="mt-0.5 sm:mt-0 shrink-0 rounded text-blue-600 dark:accent-blue-500"
                  />
                  <span>Only add newly created emails to this list (exclude existing contacts)</span>
                </label>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button type="submit" className="btn-primary w-full sm:w-auto text-xs sm:text-sm py-2.5 sm:py-2 px-6">
                Complete Import
              </button>
              <button type="button" onClick={() => setShowBulk(false)} className="btn-secondary w-full sm:w-auto text-xs sm:text-sm py-2.5 sm:py-2 px-6">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card p-4 sm:p-6 overflow-hidden">
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-xs sm:text-sm text-left min-w-[600px]">
            <thead className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase bg-slate-50 dark:bg-slate-900/60">
              <tr>
                <th className="px-3 sm:px-4 py-3">Name</th>
                <th className="px-3 sm:px-4 py-3">Email</th>
                <th className="px-3 sm:px-4 py-3">Company</th>
                <th className="px-3 sm:px-4 py-3">Tags</th>
                <th className="px-3 sm:px-4 py-3">Campaigns</th>
                <th className="px-3 sm:px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {contacts.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-3 sm:px-4 py-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{c.firstName} {c.lastName}</td>
                  <td className="px-3 sm:px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">{c.email}</td>
                  <td className="px-3 sm:px-4 py-3 text-slate-600 dark:text-slate-400">{c.company || '-'}</td>
                  <td className="px-3 sm:px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {c.tags?.split(',').map(tag => (
                        <span key={tag} className="inline-block px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-[10px] sm:text-xs rounded-full font-medium">{tag.trim()}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 sm:px-4 py-3 text-slate-600 dark:text-slate-400">{c._count.campaigns}</td>
                  <td className="px-3 sm:px-4 py-3 text-right">
                    {canManage(c) ? <button onClick={() => handleDelete(c.id)} className="p-1 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors" title="Delete"><Trash2 className="w-4 h-4" /></button> : <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Shared</span>}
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
