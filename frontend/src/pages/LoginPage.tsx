import React, { useState } from 'react';
import { ShieldAlert, Lock, User, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      await login(username, password);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = () => {
    setUsername('admin');
    setPassword('admin123');
  };

  return (
    <div className="min-h-screen bg-[#0b0b0c] flex items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-[#ff6b35]/30">
      {/* Background ambient radial spotlights */}
      <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-[#ff6b35]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-[#ff914d]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md rounded-3xl bg-[#171719] border border-[#29292d] p-8 shadow-keynote relative z-10 space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#ff6b35] to-[#ff914d] mx-auto flex items-center justify-center shadow-keynote-orange">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#f5f5f5] mt-3">
            GRAPH<span className="text-[#ff6b35]">SHIELD</span>
          </h1>
          <p className="text-xs text-[#a1a1aa] font-mono">
            Graph-Augmented Fraud Detection Enterprise Portal
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs font-mono text-center">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-[#a1a1aa] mb-1.5 uppercase">
              Username / Analyst ID
            </label>
            <div className="relative">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#111113] border border-[#29292d] text-[#f5f5f5] font-mono text-sm focus:border-[#ff6b35] focus:outline-none transition-colors"
                required
              />
              <User className="w-4 h-4 text-[#a1a1aa] absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-[#a1a1aa] mb-1.5 uppercase">
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#111113] border border-[#29292d] text-[#f5f5f5] font-mono text-sm focus:border-[#ff6b35] focus:outline-none transition-colors"
                required
              />
              <Lock className="w-4 h-4 text-[#a1a1aa] absolute left-3 top-3" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#ff6b35] hover:bg-[#ff7b47] text-white font-bold text-sm tracking-wide shadow-keynote-orange transition-all flex items-center justify-center space-x-2 hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>{loading ? 'AUTHENTICATING...' : 'SIGN IN TO PORTAL'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-[#29292d] text-center">
          <button
            type="button"
            onClick={handleQuickDemo}
            className="text-xs font-mono text-[#ff914d] hover:text-[#ff6b35] underline"
          >
            Auto-fill Lead Analyst Demo Account
          </button>
          <p className="text-[10px] text-[#a1a1aa] font-mono mt-1">
            Default credentials: <code className="text-[#ff6b35]">admin</code> / <code className="text-[#ff6b35]">admin123</code>
          </p>
        </div>
      </div>
    </div>
  );
};
