import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import Brand from '../components/Brand';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async event => {
    event.preventDefault(); setError('');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    setLoading(true);
    try { await api.post('/api/auth/reset-password', { token: params.get('token'), password: form.password }); navigate('/login', { replace: true }); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to reset password.'); }
    finally { setLoading(false); }
  };
  return <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4"><div className="w-full max-w-md"><Link to="/" className="mb-8 flex justify-center"><Brand light /></Link><div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl sm:p-8"><h1 className="text-2xl font-black">Choose a new password</h1><p className="mt-2 text-sm text-slate-400">Use at least eight characters.</p>{error && <div className="mt-5 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">{error}</div>}<form onSubmit={submit} className="mt-6 space-y-4"><div><label className="label">New password</label><input type="password" className="input" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} required /></div><div><label className="label">Confirm new password</label><input type="password" className="input" value={form.confirmPassword} onChange={event => setForm({ ...form, confirmPassword: event.target.value })} required /></div><button disabled={loading || !params.get('token')} className="btn-primary w-full py-3 disabled:opacity-60">{loading ? 'Updating…' : 'Reset password'}</button></form></div></div></div>;
}
