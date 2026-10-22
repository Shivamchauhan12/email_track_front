import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import api from '../services/api';
import Brand from '../components/Brand';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async event => {
    event.preventDefault(); setLoading(true); setError('');
    try { const response = await api.post('/api/auth/forgot-password', { email }); setMessage(response.data.message); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to request a reset link.'); }
    finally { setLoading(false); }
  };
  return <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4"><div className="w-full max-w-md"><Link to="/" className="mb-8 flex justify-center"><Brand light /></Link><div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl sm:p-8"><div className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-950"><Mail className="h-5 w-5 text-indigo-400" /></div><h1 className="mt-5 text-2xl font-black">Forgot your password?</h1><p className="mt-2 text-sm leading-6 text-slate-400">Enter your account email and we’ll send a secure link that expires in one hour.</p>{message ? <div className="mt-6 rounded-xl border border-emerald-900 bg-emerald-950/40 p-4 text-sm text-emerald-300">{message}</div> : <form onSubmit={submit} className="mt-6 space-y-4">{error && <div className="rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">{error}</div>}<div><label className="label">Email address</label><input type="email" className="input" value={email} onChange={event => setEmail(event.target.value)} required /></div><button disabled={loading} className="btn-primary w-full py-3 disabled:opacity-60">{loading ? 'Sending…' : 'Send reset link'}</button></form>}<Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-bold text-indigo-400"><ArrowLeft className="h-4 w-4" />Back to sign in</Link></div></div></div>;
}
