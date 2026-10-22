import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Brand from '../components/Brand';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async event => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post('/api/auth/login', form);
      login(response.data.token, response.data.user);
      navigate(response.data.user.hasSmtpConfig ? '/dashboard' : '/settings/smtp');
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-slate-950 lg:grid-cols-2">
      <div className="hidden flex-col justify-between overflow-hidden p-12 lg:flex">
        <Link to="/"><Brand light /></Link>
        <div className="max-w-xl"><p className="text-sm font-black uppercase tracking-[.18em] text-cyan-300">Welcome back</p><h1 className="mt-4 text-5xl font-black leading-tight text-white">Your campaign signal is waiting.</h1><p className="mt-5 text-lg leading-8 text-slate-300">Create purposeful email, send through your verified identity, and learn what earns attention.</p></div>
        <p className="text-sm text-slate-500">InboxOrbit · Responsible campaigns, clearer engagement.</p>
      </div>
      <div className="flex items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 flex justify-center lg:hidden"><Brand /></Link>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <h2 className="text-2xl font-black">Sign in</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Continue to your InboxOrbit workspace.</p>
            {error && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</div>}
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div><label className="label">Email address</label><input type="email" className="input" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} autoComplete="email" required /></div>
              <div><div className="mb-1 flex items-center justify-between"><label className="label mb-0">Password</label><Link to="/forgot-password" className="text-xs font-bold text-indigo-600 hover:underline">Forgot password?</Link></div><div className="relative"><input type={showPassword ? 'text' : 'password'} className="input pr-11" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} autoComplete="current-password" required /><button type="button" onClick={() => setShowPassword(value => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Toggle password visibility">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div>
              <button disabled={loading} className="btn-primary flex w-full items-center justify-center gap-2 py-3 disabled:opacity-60"><LogIn className="h-4 w-4" />{loading ? 'Signing in…' : 'Sign in'}</button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">Need an account? <Link to="/register" className="font-bold text-indigo-600 hover:underline dark:text-indigo-400">Register</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
