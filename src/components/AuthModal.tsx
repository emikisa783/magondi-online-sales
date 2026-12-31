import React, { useState } from 'react';
import { LayoutDashboard, LogOut, Mail, ShieldCheck, User, X } from 'lucide-react';
import { UserProfile } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { registerUserLocal } from '../lib/storeApi';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onSetUser: (profile: UserProfile | null) => void;
  onOpenAdmin: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  user,
  onSetUser,
  onOpenAdmin,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setError('');
    if (isSupabaseConfigured && supabase) {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (oauthErr) setError(oauthErr.message);
      return;
    }
    setError(
      'Google Sign-In requires Supabase Auth configuration (VITE_SUPABASE_URL & Google OAuth provider enabled).'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        if (mode === 'signup') {
          const { data, error: signUpErr } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { full_name: name.trim(), phone: phone.trim() },
            },
          });
          if (signUpErr) throw signUpErr;
          if (data.user) {
            await supabase.from('profiles').upsert({
              id: data.user.id,
              full_name: name.trim(),
              email: email.trim(),
              phone: phone.trim(),
              role: 'customer',
            });
            const isAdmin = data.user.app_metadata?.role === 'admin';
            onSetUser({
              id: data.user.id,
              name: name.trim() || email.split('@')[0],
              email: email.trim(),
              phone: phone.trim(),
              role: isAdmin ? 'admin' : 'customer',
              provider: 'email',
              createdAt: new Date().toISOString(),
            });
          }
        } else {
          const { data, error: signInErr } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (signInErr) throw signInErr;
          if (data.user) {
            const isAdmin = data.user.app_metadata?.role === 'admin';
            const profile: UserProfile = {
              id: data.user.id,
              name: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
              email: data.user.email || email.trim(),
              phone: (data.user.user_metadata?.phone as string) || '',
              role: isAdmin ? 'admin' : 'customer',
              provider: 'email',
              createdAt: data.user.created_at,
            };
            onSetUser(profile);
            onClose();
            if (isAdmin) onOpenAdmin();
            return;
          }
        }
        onClose();
        return;
      }

      // Local mode (before Supabase .env is connected): first registered user is store owner
      if (mode === 'signup' && (!name.trim() || !phone.trim())) {
        throw new Error('Please enter your name and phone number.');
      }
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      const { fetchRegisteredUsers } = await import('../lib/storeApi');
      const existingUsers = await fetchRegisteredUsers();
      const matched = existingUsers.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (mode === 'signin' && matched) {
        onSetUser(matched);
        onClose();
        if (matched.role === 'admin') onOpenAdmin();
        return;
      }
      const role: UserProfile['role'] =
        existingUsers.length === 0 ? 'admin' : 'customer';
      const profile: UserProfile = {
        id: `usr-${Date.now()}`,
        name: name.trim() || email.split('@')[0],
        email: email.trim(),
        phone: phone.trim(),
        role,
        provider: 'email',
        createdAt: new Date().toISOString(),
      };
      await registerUserLocal(profile);
      onSetUser(profile);
      onClose();
      if (role === 'admin') onOpenAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    onSetUser(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="neu-card max-w-md w-full p-5 sm:p-6 relative space-y-4">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 w-8 h-8 rounded-full neu-btn flex items-center justify-center text-slate-600 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {user ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl neu-inset flex items-center justify-center text-[#0f214d]">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-lg text-[#0f214d]">{user.name}</h3>
                <p className="text-xs text-slate-500">
                  {user.email} {user.phone ? `• ${user.phone}` : ''}
                </p>
              </div>
            </div>

            {user.role === 'admin' && (
              <button
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="w-full py-3 rounded-xl neu-btn-dark text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                Open Store Dashboard
              </button>
            )}

            <button
              onClick={handleSignOut}
              className="w-full py-2.5 rounded-xl neu-btn text-xs font-semibold text-rose-600 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h3 className="font-heading font-bold text-xl text-[#0f214d]">
                {mode === 'signin' ? 'Sign In to Magondi' : 'Create Your Account'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Save your wishlist &amp; delivery details across Busia District
              </p>
            </div>

            {/* Google Sign-In Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <div className="flex-1 h-px bg-slate-300/70" />
              <span>OR</span>
              <div className="flex-1 h-px bg-slate-300/70" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <>
                  <input
                    required
                    placeholder="Full Name *"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                  />
                  <input
                    required
                    placeholder="Phone Number (e.g. 077...)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                  />
                </>
              )}
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  placeholder="Email address *"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
                />
              </div>
              <input
                required
                type="password"
                placeholder="Password (min 6 chars) *"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 neu-inset text-base sm:text-xs focus:outline-none"
              />

              {error && (
                <div className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl neu-btn-dark text-xs font-semibold cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'signin'
                  ? 'Sign In'
                  : 'Create Account'}
              </button>
            </form>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                }}
                className="text-[#0f214d] font-semibold hover:underline cursor-pointer"
              >
                {mode === 'signin'
                  ? "Don't have an account? Sign Up"
                  : 'Already have an account? Sign In'}
              </button>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> Secure
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
