import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
import RegisterForm from '../components/RegisterForm';

export default function Register() {
  return <div className="min-h-screen bg-slate-950 px-4 py-10"><div className="mx-auto max-w-md"><Link to="/" className="mb-8 flex justify-center"><Brand light /></Link><div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl sm:p-8"><h1 className="text-2xl font-black">Create your account</h1><p className="mb-6 mt-1 text-sm text-slate-400">Join the shared InboxOrbit workspace as a subadmin.</p><RegisterForm /><p className="mt-6 text-center text-sm text-slate-400">Already registered? <Link className="font-bold text-indigo-400 hover:underline" to="/login">Sign in</Link></p></div></div></div>;
}
