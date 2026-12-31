import React, { useEffect, useState } from 'react';
import { Camera, CheckCircle2, LayoutDashboard, LogOut, Mail, ShieldCheck, User, X } from 'lucide-react';
import { OrderHistoryItem, UserProfile } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatUgx } from '../data/starterProducts';
import { registerUserLocal, updateUserProfile, uploadProductImage } from '../lib/storeApi';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile | null;
  history: OrderHistoryItem[];
  onSetUser: (profile: UserProfile | null) => void;
  onOpenAdmin: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  user,
  history,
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

  // Edit profile state
  const [editName, setEditName] = useState(user?.name ?? '');
  const [editPhone, setEditPhone] = useState(user?.phone ?? '');
  const [editNotes, setEditNotes] = useState(user?.savedNotes ?? '');
  const [editAvatar, setEditAvatar] = useState(user?.avatarUrl ?? '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditPhone(user.phone);
      setEditNotes(user.savedNotes ?? '');
      setEditAvatar(user.avatarUrl ?? '');
    }
  }, [user]);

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
          if (data.user && !data.session) {
            setError('Account created! Please check your email inbox to confirm, then Sign In.');
            setMode('signin');
            return;
          }
          if (data.user && data.session) {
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
      if (mode === 'signin') {
        if (!matched) {
          throw new Error('No account found with this email. Please Sign Up first.');
        }
        onSetUser(matched);
        onClose();
        if (matched.role === 'admin') onOpenAdmin();
        return;
      }
      if (matched) {
        throw new Error('An account with this email already exists. Please Sign In instead.');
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
          <div className="space-y-4 max-h-[82vh] overflow-y-auto pr-1">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl neu-inset flex items-center justify-center text-[#0f214d] overflow-hidden shrink-0">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6" />
                )}
              </div>
              <div>
                <h3 className="font-heading font-bold text-lg text-[#0f214d]">{user.name}</h3>
                <p className="text-xs text-slate-500">
                  {user.email} • <span className="uppercase font-semibold">{user.role}</span>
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

            {/* Edit Profile Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setLoading(true);
                try {
                  const updated: UserProfile = {
                    ...user,
                    name: editName.trim() || user.name,
                    phone: editPhone.trim(),
                    savedNotes: editNotes.trim(),
                    avatarUrl: editAvatar.trim(),
                  };
                  await updateUserProfile(updated);
                  onSetUser(updated);
                  setProfileSaved(true);
                  setTimeout(() => setProfileSaved(false), 2500);
                } finally {
                  setLoading(false);
                }
              }}
              className="neu-inset p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[#0f214d]">Edit Profile</div>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[11px] font-semibold text-[#0f214d] shadow-sm cursor-pointer">
                  <Camera className="w-3.5 h-3.5 text-[#f95738]" />
                  {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingAvatar(true);
                      try {
                        const url = await uploadProductImage(file);
                        setEditAvatar(url);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Photo upload failed');
                      } finally {
                        setUploadingAvatar(false);
                      }
                    }}
                  />
                </label>
              </div>
              <input
                required
                placeholder="Full Name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/80 text-xs focus:outline-none"
              />
              <input
                placeholder="Phone Number (e.g. 077...)"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/80 text-xs focus:outline-none"
              />
              <input
                placeholder="Default Delivery Landmark (Busia)"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/80 text-xs focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 rounded-xl neu-btn text-xs font-semibold text-[#0f214d] cursor-pointer flex items-center justify-center gap-1.5"
              >
                {profileSaved ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Profile Saved!
                  </>
                ) : (
                  'Save Profile Changes'
                )}
              </button>
            </form>

            {/* User Past Order History */}
            {history.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Your Recent WhatsApp History ({history.length})
                </div>
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {history.slice(0, 5).map((h) => (
                    <div key={h.id} className="neu-card-sm p-2.5 text-[11px] space-y-0.5">
                      <div className="font-semibold text-slate-800 truncate">{h.itemsSummary}</div>
                      <div className="flex justify-between text-slate-500">
                        <span>{formatUgx(h.totalUgx)}</span>
                        <span>{new Date(h.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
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
