import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { LogIn, Pickaxe, AlertCircle, Github, Mail, Lock, UserPlus, User, CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck, ArrowLeft, RefreshCw, Shield } from 'lucide-react';
import { auth, signInWithGoogle, signInWithGithub, signInWithEmailAndPassword, createUserWithEmailAndPassword, db } from '../firebase';
import { sendEmailVerification, sendPasswordResetEmail, updateProfile, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { cn } from '../utils/cn';
import { motion, AnimatePresence } from 'motion/react';

type AuthMode = 'login' | 'register' | 'forgot-password';

const INPUT_CLASS = "w-full bg-zinc-950 border-4 border-zinc-700 shadow-[inset_-2px_-2px_0_rgba(0,0,0,0.5),inset_2px_2px_0_rgba(255,255,255,0.1)] py-3 pl-10 pr-4 text-white placeholder:text-zinc-600 focus:outline-none focus:border-ai-500 transition-all font-sans";
const INPUT_WITH_TOGGLE_CLASS = "w-full bg-zinc-950 border-4 border-zinc-700 shadow-[inset_-2px_-2px_0_rgba(0,0,0,0.5),inset_2px_2px_0_rgba(255,255,255,0.1)] py-3 pl-10 pr-12 text-white placeholder:text-zinc-600 focus:outline-none focus:border-ai-500 transition-all font-sans";

function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score, label: 'Fraca', color: 'bg-red-500' };
  if (score <= 2) return { score, label: 'Razoável', color: 'bg-orange-500' };
  if (score <= 3) return { score, label: 'Boa', color: 'bg-yellow-500' };
  if (score <= 4) return { score, label: 'Forte', color: 'bg-ai-500' };
  return { score, label: 'Muito Forte', color: 'bg-ai-400' };
}

const PasswordInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  autoComplete?: string;
}> = ({ value, onChange, placeholder, autoComplete }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={INPUT_WITH_TOGGLE_CLASS}
        required
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setVisible(!visible)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
        aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
      >
        {visible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
      </button>
    </div>
  );
};

const PasswordStrengthMeter: React.FC<{ password: string }> = ({ password }) => {
  const strength = useMemo(() => getPasswordStrength(password), [password]);
  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((level) => (
          <div
            key={level}
            className={cn(
              'h-1.5 flex-1 transition-all duration-300',
              level <= strength.score ? strength.color : 'bg-zinc-700'
            )}
          />
        ))}
      </div>
      <p className={cn('text-xs font-sans transition-colors', {
        'text-red-400': strength.score <= 1,
        'text-orange-400': strength.score === 2,
        'text-yellow-400': strength.score === 3,
        'text-ai-400': strength.score >= 4,
      })}>
        Força: {strength.label}
      </p>
    </div>
  );
};

export const AuthView: React.FC = () => {
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  // Anti-DDoS / Rate Limiting
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [lockoutTimer, setLockoutTimer] = useState<number>(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (lockoutUntil && lockoutUntil > Date.now()) {
      setLockoutTimer(Math.ceil((lockoutUntil - Date.now()) / 1000));
      interval = setInterval(() => {
        const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000);
        if (remaining <= 0) {
          setLockoutUntil(null);
          setLockoutTimer(0);
          clearInterval(interval);
        } else {
          setLockoutTimer(remaining);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [lockoutUntil]);

  // Form fields
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const [isLoading, setIsLoading] = useState(false);

  // Real-time validation
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  useEffect(() => {
    if (authMode !== 'register' || username.length < 3 || username.includes(' ') || username.includes('@')) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    const timeout = setTimeout(async () => {
      try {
        const usernameDoc = await getDoc(doc(db, 'usernames', username.toLowerCase()));
        setUsernameStatus(usernameDoc.exists() ? 'taken' : 'available');
      } catch {
        setUsernameStatus('idle');
      }
    }, 600);

    return () => clearTimeout(timeout);
  }, [username, authMode]);

  const handleError = useCallback((err: any) => {
    console.error(err);
    const errorMessages: Record<string, string> = {
      'auth/popup-blocked': 'O popup de login foi bloqueado pelo seu navegador. Por favor, permita popups para este site.',
      'auth/user-not-found': 'Usuário ou senha incorretos.',
      'auth/wrong-password': 'Usuário ou senha incorretos.',
      'auth/email-already-in-use': 'Este email já está em uso.',
      'auth/weak-password': 'A senha deve ter pelo menos 6 caracteres.',
      'auth/invalid-credential': 'Credenciais inválidas. Verifique seu usuário e senha.',
      'auth/too-many-requests': 'Muitas tentativas de login. Tente novamente mais tarde.',
      'auth/network-request-failed': 'Erro de conexão. Verifique sua internet.',
      'auth/popup-closed-by-user': 'Login cancelado. A janela foi fechada.',
      'auth/account-exists-with-different-credential': 'Já existe uma conta com este email usando outro método de login.',
    };
    setError(errorMessages[err.code] || `Ocorreu um erro: ${err.message}`);
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      setError(null);
      setIsLoading(true);
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      await signInWithGoogle();
    } catch (err: any) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGithubSignIn = async () => {
    try {
      setError(null);
      setIsLoading(true);
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      await signInWithGithub();
    } catch (err: any) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!resetEmail) {
      setError('Por favor, insira seu email.');
      return;
    }

    try {
      setIsLoading(true);
      await sendPasswordResetEmail(auth, resetEmail);
      setSuccessMsg('Email de recuperação enviado! Verifique sua caixa de entrada e spam.');
    } catch (err: any) {
      if (err.code === 'auth/user-not-found') {
        setError('Nenhuma conta encontrada com este email.');
      } else {
        handleError(err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (lockoutUntil && Date.now() < lockoutUntil) {
      setError(`Proteção ativada. Aguarde ${lockoutTimer} segundos para tentar novamente.`);
      return;
    }

    if (authMode === 'register') {
      if (!username || !email || !password || !confirmPassword) {
        setError('Por favor, preencha todos os campos.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas não coincidem.');
        return;
      }
      if (username.length < 3) {
        setError('O usuário deve ter pelo menos 3 caracteres.');
        return;
      }
      if (username.includes(' ') || username.includes('@')) {
        setError('O usuário não pode conter espaços ou @.');
        return;
      }
      if (getPasswordStrength(password).score < 2) {
        setError('Sua senha é muito fraca. Adicione letras maiúsculas, números ou caracteres especiais.');
        return;
      }
    } else {
      if (!identifier || !password) {
        setError('Por favor, preencha todos os campos.');
        return;
      }
    }

    try {
      setIsLoading(true);

      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

      if (authMode === 'register') {
        const usernameLower = username.toLowerCase();
        const usernameDoc = await getDoc(doc(db, 'usernames', usernameLower));
        if (usernameDoc.exists()) {
          setError('Este nome de usuário já está em uso.');
          setIsLoading(false);
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await updateProfile(user, { displayName: username });
        await setDoc(doc(db, 'usernames', usernameLower), {
          email: email,
          uid: user.uid
        });

        await sendEmailVerification(user);
        await signOut(auth);

        setSuccessMsg('Conta criada com sucesso! Verifique sua caixa de entrada (e spam) para confirmar seu email antes de fazer login.');
        switchMode('login');
      } else {
        let loginEmail = identifier;

        if (!identifier.includes('@')) {
          const usernameDoc = await getDoc(doc(db, 'usernames', identifier.toLowerCase()));
          if (usernameDoc.exists()) {
            loginEmail = usernameDoc.data().email;
          } else {
            setError('Usuário não encontrado.');
            setIsLoading(false);
            return;
          }
        }

        const userCredential = await signInWithEmailAndPassword(auth, loginEmail, password);

        if (!userCredential.user.emailVerified) {
          await signOut(auth);
          setError('Por favor, confirme seu email antes de fazer login. Verifique sua caixa de entrada e spam.');
          return;
        }

        setLoginAttempts(0);
      }
    } catch (err: any) {
      handleError(err);

      const newAttempts = loginAttempts + 1;
      setLoginAttempts(newAttempts);
      if (newAttempts >= 5) {
        setLockoutUntil(Date.now() + 60000);
        setLoginAttempts(0);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setError(null);
    setSuccessMsg(null);
    setIdentifier('');
    setPassword('');
    setConfirmPassword('');
    setUsername('');
    setEmail('');
    setResetEmail('');
    setUsernameStatus('idle');
  };

  const isLocked = lockoutUntil !== null && lockoutUntil > Date.now();

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-900 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1607853202273-797f1c22a38e?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay" />
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-950/90 via-zinc-900/90 to-zinc-950/90" />
      </div>

      <div className="relative z-10 max-w-md w-full mx-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="mc-panel p-8"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="inline-flex items-center justify-center w-16 h-16 bg-ai-600 mc-border mb-6"
            >
              {authMode === 'forgot-password' ? (
                <KeyRound className="w-8 h-8 text-white" />
              ) : (
                <Pickaxe className="w-8 h-8 text-white" />
              )}
            </motion.div>
            <h1 className="text-2xl md:text-3xl font-pixel text-white mb-2 tracking-tight leading-relaxed">CraftMaster</h1>
            <p className="text-zinc-400 text-sm font-sans">
              {authMode === 'login' && 'Acesse o painel do arquiteto'}
              {authMode === 'register' && 'Crie sua conta de arquiteto'}
              {authMode === 'forgot-password' && 'Recupere sua senha'}
            </p>
          </div>

          {/* Lockout Warning */}
          <AnimatePresence>
            {isLocked && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6 overflow-hidden"
              >
                <div className="p-4 bg-amber-900/40 mc-border">
                  <div className="flex items-center gap-3 mb-3">
                    <Shield className="w-5 h-5 text-amber-400 shrink-0" />
                    <p className="text-sm text-amber-200 font-sans font-medium">Proteção Anti-DDoS Ativada</p>
                  </div>
                  <p className="text-xs text-amber-300/80 font-sans mb-3">Muitas tentativas de login. Aguarde para tentar novamente.</p>
                  <div className="w-full bg-zinc-800 h-2">
                    <motion.div
                      className="h-full bg-amber-500"
                      initial={{ width: '100%' }}
                      animate={{ width: '0%' }}
                      transition={{ duration: lockoutTimer, ease: 'linear' }}
                    />
                  </div>
                  <p className="text-center text-xs text-amber-400 font-pixel mt-2">{lockoutTimer}s</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error Message */}
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="mb-6 p-4 bg-red-900/50 mc-border flex items-start gap-3 text-left"
              >
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-200 font-sans">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Success Message */}
          <AnimatePresence mode="wait">
            {successMsg && (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="mb-6 p-4 bg-green-900/50 mc-border flex items-start gap-3 text-left"
              >
                <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                <p className="text-sm text-green-200 font-sans">{successMsg}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Forms */}
          <AnimatePresence mode="wait">
            {/* Forgot Password Form */}
            {authMode === 'forgot-password' && (
              <motion.div
                key="forgot"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
              >
                <form onSubmit={handlePasswordReset} className="space-y-4 mb-6">
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="Seu email cadastrado"
                      autoComplete="email"
                      className={INPUT_CLASS}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 mc-button-primary disabled:opacity-50"
                  >
                    {isLoading ? (
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    ) : (
                      <Mail className="w-5 h-5" />
                    )}
                    <span className="font-pixel text-xs">ENVIAR LINK</span>
                  </button>
                </form>

                <div className="text-center">
                  <button
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-2 text-xs text-ai-400 hover:text-ai-300 font-pixel transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    VOLTAR AO LOGIN
                  </button>
                </div>
              </motion.div>
            )}

            {/* Login / Register Form */}
            {authMode !== 'forgot-password' && (
              <motion.div
                key={authMode}
                initial={{ opacity: 0, x: authMode === 'register' ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: authMode === 'register' ? -20 : 20 }}
                transition={{ duration: 0.25 }}
              >
                <form onSubmit={handleEmailAuth} className="space-y-4 mb-4">
                  {authMode === 'register' ? (
                    <>
                      {/* Username */}
                      <div>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                          <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Nome de Usuário"
                            autoComplete="username"
                            className={cn(INPUT_CLASS, {
                              'border-green-600 focus:border-green-500': usernameStatus === 'available',
                              'border-red-600 focus:border-red-500': usernameStatus === 'taken',
                            })}
                            required
                          />
                          {usernameStatus === 'checking' && (
                            <RefreshCw className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 animate-spin" />
                          )}
                          {usernameStatus === 'available' && (
                            <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
                          )}
                          {usernameStatus === 'taken' && (
                            <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500" />
                          )}
                        </div>
                        {usernameStatus === 'taken' && (
                          <p className="mt-1.5 text-xs text-red-400 font-sans">Este nome de usuário já está em uso</p>
                        )}
                        {usernameStatus === 'available' && (
                          <p className="mt-1.5 text-xs text-green-400 font-sans">Nome de usuário disponível</p>
                        )}
                      </div>

                      {/* Email */}
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Seu email (para confirmação)"
                          autoComplete="email"
                          className={INPUT_CLASS}
                          required
                        />
                      </div>

                      {/* Password */}
                      <div>
                        <PasswordInput
                          value={password}
                          onChange={setPassword}
                          placeholder="Sua senha"
                          autoComplete="new-password"
                        />
                        <PasswordStrengthMeter password={password} />
                      </div>

                      {/* Confirm Password */}
                      <div>
                        <PasswordInput
                          value={confirmPassword}
                          onChange={setConfirmPassword}
                          placeholder="Confirmar senha"
                          autoComplete="new-password"
                        />
                        {confirmPassword && password !== confirmPassword && (
                          <p className="mt-1.5 text-xs text-red-400 font-sans">As senhas não coincidem</p>
                        )}
                        {confirmPassword && password === confirmPassword && confirmPassword.length > 0 && (
                          <p className="mt-1.5 text-xs text-green-400 font-sans flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" /> Senhas coincidem
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Username/Email */}
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                        <input
                          type="text"
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="Usuário ou Email"
                          autoComplete="username"
                          className={INPUT_CLASS}
                          required
                        />
                      </div>

                      {/* Password */}
                      <PasswordInput
                        value={password}
                        onChange={setPassword}
                        placeholder="Sua senha"
                        autoComplete="current-password"
                      />
                    </>
                  )}

                  {/* Remember Me + Forgot Password */}
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 accent-ai-500 bg-zinc-950 border-2 border-zinc-700 cursor-pointer"
                      />
                      <span className="text-xs text-zinc-400 font-sans">Lembrar de mim</span>
                    </label>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot-password')}
                        className="text-xs text-zinc-500 hover:text-ai-400 font-sans transition-colors"
                      >
                        Esqueceu a senha?
                      </button>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isLoading || isLocked}
                    className="w-full flex items-center justify-center gap-2 py-3 mc-button-primary disabled:opacity-50"
                  >
                    {isLoading ? (
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    ) : authMode === 'register' ? (
                      <UserPlus className="w-5 h-5" />
                    ) : (
                      <LogIn className="w-5 h-5" />
                    )}
                    <span className="font-pixel text-xs">
                      {authMode === 'register' ? 'CRIAR CONTA' : 'ENTRAR'}
                    </span>
                  </button>
                </form>

                {/* Divider */}
                <div className="relative flex items-center py-4">
                  <div className="flex-grow border-t border-zinc-700"></div>
                  <span className="flex-shrink-0 mx-4 text-zinc-500 text-xs font-pixel">OU</span>
                  <div className="flex-grow border-t border-zinc-700"></div>
                </div>

                {/* OAuth Buttons */}
                <div className="space-y-3 mb-6">
                  <button
                    onClick={handleGoogleSignIn}
                    disabled={isLoading || isLocked}
                    className="w-full flex items-center justify-center gap-3 py-3 bg-white hover:bg-gray-100 text-black mc-border transition-colors disabled:opacity-50"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 15.02 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    <span className="font-pixel text-xs">CONTINUAR COM GOOGLE</span>
                  </button>

                  <button
                    onClick={handleGithubSignIn}
                    disabled={isLoading || isLocked}
                    className="w-full flex items-center justify-center gap-3 py-3 bg-zinc-900 hover:bg-zinc-800 text-white mc-border transition-colors disabled:opacity-50"
                  >
                    <Github className="w-5 h-5" />
                    <span className="font-pixel text-xs">CONTINUAR COM GITHUB</span>
                  </button>
                </div>

                {/* Toggle Login/Register */}
                <div className="text-center">
                  <button
                    onClick={() => switchMode(authMode === 'register' ? 'login' : 'register')}
                    className="text-xs text-ai-400 hover:text-ai-300 font-pixel transition-colors"
                  >
                    {authMode === 'register' ? 'JÁ TEM CONTA? LOGIN' : 'NÃO TEM CONTA? REGISTRE-SE'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Security Badge */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-4 text-center"
        >
          <p className="text-xs text-zinc-600 font-sans flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Conexão segura com Firebase Authentication
          </p>
        </motion.div>
      </div>
    </div>
  );
};
