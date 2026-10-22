import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Link2,
  MailCheck,
  Send,
  Server,
  ShieldCheck,
  Unplug
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const initialForm = {
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  username: '',
  password: '',
  fromEmail: '',
  fromName: ''
};

export default function SmtpSettings() {
  const [form, setForm] = useState(initialForm);
  const [config, setConfig] = useState(null);
  const [googleOAuthAvailable, setGoogleOAuthAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { user, refreshUser } = useAuth();
  const canUseGoogle = user?.role === 'SUPERADMIN';

  const applyConfig = value => {
    setConfig(value);
    if (value && value.authType === 'PASSWORD') {
      setForm({ ...initialForm, ...value, password: '' });
      setShowManual(true);
    }
  };

  const loadSettings = async () => {
    const response = await api.get('/api/smtp');
    applyConfig(response.data.config);
    setGoogleOAuthAvailable(response.data.googleOAuthAvailable);
  };

  useEffect(() => {
    const initialize = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const state = params.get('state');
      const googleError = params.get('error');

      if (code || state || googleError) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      try {
        if (googleError) {
          throw new Error(googleError === 'access_denied'
            ? 'Google connection was cancelled.'
            : `Google authorization failed: ${googleError}`);
        }

        if (code && state) {
          const response = await api.post('/api/smtp/google/callback', { code, state });
          setMessage(response.data.message);
          applyConfig(response.data.config);
          await refreshUser();
        }

        await loadSettings();
      } catch (requestError) {
        setError(requestError.response?.data?.error || requestError.message || 'Unable to load email settings.');
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, []);

  const connectGoogle = async () => {
    setConnectingGoogle(true);
    setError('');
    setMessage('');
    try {
      const response = await api.get('/api/smtp/google/authorization-url');
      window.location.assign(response.data.authorizationUrl);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to start Google connection.');
      setConnectingGoogle(false);
    }
  };

  const disconnectGoogle = async () => {
    if (!window.confirm('Disconnect Gmail? Campaign sending will stop until another email connection is verified.')) return;
    setDisconnecting(true);
    setError('');
    setMessage('');
    try {
      const response = await api.delete('/api/smtp/google');
      setConfig(null);
      setForm(initialForm);
      setMessage(response.data.message);
      await refreshUser();
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to disconnect Gmail.');
    } finally {
      setDisconnecting(false);
    }
  };

  const save = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await api.put('/api/smtp', form);
      applyConfig(response.data.config);
      setForm(current => ({ ...current, password: '' }));
      setMessage(response.data.message);
      await refreshUser();
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to verify SMTP settings.');
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setError('');
    setMessage('');
    try {
      const response = await api.post('/api/smtp/test');
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Test email failed.');
    } finally {
      setTesting(false);
    }
  };

  if (loading) return <div className="py-16 text-center text-sm text-slate-400">Loading email settings…</div>;

  const isGoogleConnected = config?.authType === 'GOOGLE_OAUTH';
  const hasManualPassword = config?.authType === 'PASSWORD' && config.hasPassword;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-black uppercase tracking-[.16em] text-indigo-400">Account setup</p>
        <h2 className="mt-2 text-2xl font-black text-white">Email connection</h2>
        <p className="mt-1 text-sm text-slate-400">{canUseGoogle ? 'Connect Gmail in one click, or configure another SMTP provider manually.' : 'Configure and verify the SMTP provider used to send your campaigns.'}</p>
      </div>

      <div className={`rounded-2xl border p-4 ${config?.verifiedAt ? 'border-emerald-900 bg-emerald-950/30' : 'border-amber-900 bg-amber-950/30'}`}>
        <div className="flex items-center gap-3">
          {config?.verifiedAt ? <CheckCircle2 className="h-6 w-6 text-emerald-400" /> : <ShieldCheck className="h-6 w-6 text-amber-400" />}
          <div>
            <p className="font-bold text-white">{config?.verifiedAt ? 'Email connection verified' : 'Email setup required'}</p>
            <p className="text-xs text-slate-400">
              {config?.verifiedAt ? `Verified ${new Date(config.verifiedAt).toLocaleString()}` : 'Connect an account before creating or sending campaigns.'}
            </p>
          </div>
        </div>
      </div>

      {message && <div className="rounded-xl border border-emerald-900 bg-emerald-950/40 p-4 text-sm text-emerald-300">{message}</div>}
      {error && <div className="rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">{error}</div>}

      {canUseGoogle && <section className="card overflow-hidden p-0">
        <div className="bg-gradient-to-br from-indigo-600/20 via-slate-900 to-cyan-600/10 p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-xl font-black text-blue-600 shadow-lg">G</div>
              <div>
                <h3 className="text-lg font-black text-white">Connect Gmail</h3>
                <p className="mt-1 max-w-xl text-sm leading-6 text-slate-300">Authorize InboxOrbit to send email on your behalf. No SMTP host, username, or App Password is required.</p>
                <p className="mt-2 text-xs text-slate-500">InboxOrbit requests permission to send email only. It cannot read your inbox.</p>
              </div>
            </div>

            {isGoogleConnected ? (
              <button type="button" onClick={disconnectGoogle} disabled={disconnecting} className="btn-secondary flex shrink-0 items-center justify-center gap-2 border-red-900/70 text-red-300 hover:bg-red-950/50 disabled:opacity-50">
                <Unplug className="h-4 w-4" />{disconnecting ? 'Disconnecting…' : 'Disconnect'}
              </button>
            ) : (
              <button type="button" onClick={connectGoogle} disabled={!googleOAuthAvailable || connectingGoogle} className="btn-primary flex shrink-0 items-center justify-center gap-2 px-5 py-3 disabled:cursor-not-allowed disabled:opacity-50">
                <Link2 className="h-4 w-4" />{connectingGoogle ? 'Opening Google…' : 'Connect Gmail'}
              </button>
            )}
          </div>

          {isGoogleConnected && (
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-emerald-800/70 bg-emerald-950/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-xs font-bold uppercase tracking-wider text-emerald-400">Connected account</p><p className="mt-1 font-semibold text-white">{config.fromName || 'Gmail'} &lt;{config.fromEmail}&gt;</p></div>
              <button type="button" onClick={test} disabled={testing} className="btn-secondary flex items-center justify-center gap-2 disabled:opacity-50"><Send className="h-4 w-4" />{testing ? 'Sending…' : 'Send test'}</button>
            </div>
          )}

          {!googleOAuthAvailable && !isGoogleConnected && (
            <p className="mt-4 rounded-lg border border-amber-900/60 bg-amber-950/30 p-3 text-xs text-amber-300">Google OAuth is not configured on the server yet. Add the Google client environment variables, then restart the backend.</p>
          )}
        </div>
      </section>}

      {(!isGoogleConnected || !canUseGoogle) && (
        <section className="card space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><h3 className="font-bold text-white">Manual SMTP</h3><p className="mt-1 text-sm text-slate-400">Use this for Outlook, SES, SendGrid, Brevo, or another SMTP service.</p></div>
            <button type="button" className="btn-secondary" onClick={() => setShowManual(value => !value)}>{showManual ? 'Hide manual setup' : 'Configure manually'}</button>
          </div>

          {showManual && (
            <form onSubmit={save} className="space-y-5 border-t border-slate-800 pt-5">
              <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
                <div><label className="label">SMTP host</label><div className="relative"><Server className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-10" value={form.host} onChange={event => setForm({ ...form, host: event.target.value })} required /></div></div>
                <div><label className="label">Port</label><select className="input" value={form.port} onChange={event => { const port = Number(event.target.value); setForm({ ...form, port, secure: port === 465 }); }}><option value={465}>465 (SSL)</option><option value={587}>587 (TLS)</option><option value={2525}>2525 (TLS)</option></select></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label">SMTP username</label><input className="input" value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} autoComplete="username" required /></div>
                <div><label className="label">SMTP password {hasManualPassword && <span className="font-normal text-slate-400">(leave blank to keep existing)</span>}</label><div className="relative"><KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input type="password" className="input pl-10" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} autoComplete="new-password" required={!hasManualPassword} /></div></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label">From email</label><input type="email" className="input" value={form.fromEmail} onChange={event => setForm({ ...form, fromEmail: event.target.value })} required /></div>
                <div><label className="label">From name</label><input className="input" value={form.fromName || ''} onChange={event => setForm({ ...form, fromName: event.target.value })} placeholder="Your team or brand" /></div>
              </div>
              <div className="rounded-xl border border-blue-900/60 bg-blue-950/30 p-4 text-xs leading-5 text-blue-300"><strong>Manual Gmail:</strong> use an App Password rather than your normal account password.{canUseGoogle ? ' Connecting Gmail above is easier and safer.' : ''}</div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button disabled={saving} className="btn-primary flex flex-1 items-center justify-center gap-2 py-3 disabled:opacity-60"><MailCheck className="h-4 w-4" />{saving ? 'Verifying…' : 'Verify and save SMTP'}</button>
                <button type="button" onClick={test} disabled={!config?.verifiedAt || testing} className="btn-secondary flex items-center justify-center gap-2 py-3 disabled:opacity-50"><Send className="h-4 w-4" />{testing ? 'Sending…' : 'Send test email'}</button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
