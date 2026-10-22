import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function RegisterForm({ compact = false }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async event => {
    event.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const response = await api.post('/api/auth/register', {
        name: form.name,
        email: form.email,
        password: form.password
      });
      login(response.data.token, response.data.user);
      navigate('/settings/smtp');
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-3' : 'space-y-4'}>
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</div>}
      <div>
        <label className="label">Full name</label>
        <input className="input" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} autoComplete="name" required />
      </div>
      <div>
        <label className="label">Email address</label>
        <input type="email" className="input" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} autoComplete="email" required />
      </div>
      <div>
        <label className="label">Password</label>
        <div className="relative">
          <input type={showPassword ? 'text' : 'password'} className="input pr-11" minLength={8} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} autoComplete="new-password" required />
          <button type="button" onClick={() => setShowPassword(value => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Toggle password visibility">
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div>
        <label className="label">Confirm password</label>
        <input type={showPassword ? 'text' : 'password'} className="input" minLength={8} value={form.confirmPassword} onChange={event => setForm({ ...form, confirmPassword: event.target.value })} autoComplete="new-password" required />
      </div>
      <button type="submit" disabled={loading} className="btn-primary flex w-full items-center justify-center gap-2 py-3 disabled:opacity-60">
        <ShieldCheck className="h-4 w-4" />
        {loading ? 'Creating account…' : 'Create subadmin account'}
      </button>
      <p className="text-center text-xs leading-5 text-slate-500 dark:text-slate-400">After registration, you’ll securely connect your own SMTP account before sending.</p>
    </form>
  );
}
