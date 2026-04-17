import React, { useState, useEffect } from 'react';
import { Mail, Lock, ArrowRight, Loader2, ChevronLeft, Link as LinkIcon, UserPlus, LogIn } from 'lucide-react';
import { auth } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendSignInLinkToEmail, 
  isSignInWithEmailLink, 
  signInWithEmailLink 
} from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../utils/cn';
import { Language, translations } from '../translations';

interface AuthProps {
  onSuccess: (user: any) => void;
  language: Language;
}

export const Auth = ({ onSuccess, language }: AuthProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup' | 'magic-link'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const t = translations[language];

  // Handle Magic Link on mount
  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let emailForSignIn = window.localStorage.getItem('emailForSignIn');
      if (!emailForSignIn) {
        emailForSignIn = window.prompt('Please provide your email for confirmation');
      }
      if (emailForSignIn) {
        setLoading(true);
        signInWithEmailLink(auth, emailForSignIn, window.location.href)
          .then((result) => {
            window.localStorage.removeItem('emailForSignIn');
            onSuccess(result.user);
          })
          .catch((err) => {
            setError(err.message);
            setLoading(false);
          });
      }
    }
  }, [onSuccess]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      if (mode === 'login') {
        const result = await signInWithEmailAndPassword(auth, email, password);
        onSuccess(result.user);
      } else if (mode === 'signup') {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        onSuccess(result.user);
      } else if (mode === 'magic-link') {
        const actionCodeSettings = {
          url: window.location.href,
          handleCodeInApp: true,
        };
        await sendSignInLinkToEmail(auth, email, actionCodeSettings);
        window.localStorage.setItem('emailForSignIn', email);
        setMessage('Magic link sent! Please check your email to sign in.');
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      if (err.code === 'auth/unauthorized-continue-uri') {
        setError(`Domain not allowlisted. Please add ${window.location.hostname} to "Authorized domains" in your Firebase Console.`);
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('Email/Password sign-in is not enabled in your Firebase Console. Please go to Build > Authentication > Sign-in method and enable Email/Password provider.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col p-6">
        <div className="mb-12 mt-12 text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-600 text-white shadow-xl shadow-emerald-100">
            {mode === 'magic-link' ? <LinkIcon size={32} /> : mode === 'signup' ? <UserPlus size={32} /> : <LogIn size={32} />}
          </div>
          <h1 className="text-3xl font-bold text-zinc-900">
            {mode === 'login' ? t.welcomeBack : mode === 'signup' ? t.createAccount : t.magicLink}
          </h1>
          <p className="mt-2 text-zinc-500">
            {mode === 'login' ? t.loginToManage : mode === 'signup' ? 'Join us to manage your shop' : 'Sign in without a password'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          <motion.form
            key={mode}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onSubmit={handleAuth}
            className="space-y-6"
          >
            <div className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                <input
                  type="email"
                  placeholder={t.email}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-16 w-full rounded-2xl border-2 border-zinc-100 bg-white pl-12 pr-4 text-lg font-medium outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50/50"
                  required
                />
              </div>

              {mode !== 'magic-link' && (
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                  <input
                    type="password"
                    placeholder={t.password}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-16 w-full rounded-2xl border-2 border-zinc-100 bg-white pl-12 pr-4 text-lg font-medium outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50/50"
                    required
                  />
                </div>
              )}
            </div>

            {error && (
              <p className="text-center text-sm font-medium text-red-500">{error}</p>
            )}

            {message && (
              <p className="text-center text-sm font-medium text-emerald-600">{message}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group relative flex h-16 w-full items-center justify-center overflow-hidden rounded-2xl bg-emerald-600 font-bold text-white shadow-lg shadow-emerald-100 transition-all hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="animate-spin" />
              ) : (
                <>
                  <span>{mode === 'login' ? t.login : mode === 'signup' ? t.signUp : t.sendMagicLink}</span>
                  <ArrowRight className="ml-2 transition-transform group-hover:translate-x-1" size={20} />
                </>
              )}
            </button>

            <div className="flex flex-col gap-4 pt-4">
              <div className="flex items-center justify-between px-2">
                <button
                  type="button"
                  onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                  className="text-sm font-medium text-zinc-500 hover:text-zinc-900"
                >
                  {mode === 'login' ? t.dontHaveAccount : t.alreadyHaveAccount}
                </button>
              </div>
              
              <button
                type="button"
                onClick={() => setMode(mode === 'magic-link' ? 'login' : 'magic-link')}
                className="flex items-center justify-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
              >
                <LinkIcon size={16} />
                {mode === 'magic-link' ? t.backToPassword : t.magicLink}
              </button>
            </div>
          </motion.form>
        </AnimatePresence>
      </div>
    </div>
  );
};
