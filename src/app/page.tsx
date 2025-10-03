"use client";

import { useState, useEffect, KeyboardEvent, MouseEvent, FormEvent, ChangeEvent } from 'react';
import { auth, googleProvider, githubProvider } from '@/lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail,
  signInWithPopup,
  updateProfile,
  sendEmailVerification,
  User
} from 'firebase/auth';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';

export default function HomePage() {
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [showRegisterModal, setShowRegisterModal] = useState<boolean>(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState<boolean>(false);
  const [showVerificationModal, setShowVerificationModal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        if (user.emailVerified) {
          router.push('/dashboard');
        } else {
          setShowVerificationModal(true);
        }
      }
    });
    return unsubscribe;
  }, [router]);

  const handleRegister = async (email: string, password: string, name: string) => {
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: name });
      await sendEmailVerification(userCredential.user);
      toast.success('Conta criada! Verifique seu e-mail para ativar sua conta.');
      setShowRegisterModal(false);
      setCurrentUser(userCredential.user);
      setShowVerificationModal(true);
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message || 'Erro ao criar conta');
      } else {
        toast.error('Erro ao criar conta');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      if (!user.emailVerified) {
        toast.error('Verifique seu e-mail antes de continuar.');
        await auth.signOut();
        setCurrentUser(null);
        setShowVerificationModal(true);
        return;
      }

      toast.success('Seja bem-vindo(a) de volta!');
      setShowLoginModal(false);
      router.push('/dashboard');
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message || 'Erro ao fazer login');
      } else {
        toast.error('Erro ao fazer login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (email: string) => {
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Enviamos um link para redefinir sua senha.');
      setShowForgotPasswordModal(false);
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message || 'Erro ao enviar e-mail');
      } else {
        toast.error('Erro ao enviar e-mail');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: import("firebase/auth").AuthProvider) => {
    setLoading(true);
    try {
      await signInWithPopup(auth, provider);
      toast.success('Login realizado com sucesso!');
      setShowLoginModal(false);
      setShowRegisterModal(false);
      setShowForgotPasswordModal(false);
      setShowVerificationModal(false);
      router.push('/dashboard');
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message || 'Erro ao fazer login');
      } else {
        toast.error('Erro ao fazer login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser) return;
    try {
      await sendEmailVerification(currentUser);
      toast.success('Novo e-mail de verificação enviado!');
    } catch (error) {
      toast.error('Erro ao reenviar. Tente novamente.');
    }
  };

  const handleCheckVerification = async () => {
    if (!currentUser) return;
    try {
      await currentUser.reload();
      if (currentUser.emailVerified) {
        toast.success('Seu e-mail foi confirmado!');
        setShowVerificationModal(false);
        router.push('/dashboard');
      } else {
        toast.error('Ainda não verificado. Confira sua caixa de entrada.');
      }
    } catch (error) {
      toast.error('Erro ao verificar.');
    }
  };

  const handleLogout = async () => {
    await auth.signOut();
    setCurrentUser(null);
    setShowVerificationModal(false);
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-teal-50">
      {/* Navbar */}
      <nav className="py-4 px-6 flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-rose-700">FinTrack</h1>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowLoginModal(true)}
            className="text-rose-600 hover:text-rose-800 font-medium"
          >
            Entrar
          </button>
          <button 
            onClick={() => setShowRegisterModal(true)}
            className="bg-rose-200 text-rose-800 hover:bg-rose-300 px-5 py-2 rounded-full text-sm font-medium transition"
          >
            Começar
          </button>
        </div>
      </nav>

      {/* Hero Section - Layout Invertido */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col lg:flex-row items-center gap-12">
          {/* Texto à esquerda */}
          <div className="lg:w-1/2 text-center lg:text-left">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-800 leading-tight">
              Finanças que <span className="text-teal-600">respiram</span> com você
            </h1>
            <p className="mt-6 text-lg text-gray-600 max-w-lg mx-auto lg:mx-0">
              Pare de se estressar com contas. Aqui, cada real tem seu lugar, 
              e você tem paz de espírito. Comece sua jornada financeira com calma.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <button 
                onClick={() => setShowRegisterModal(true)}
                className="bg-teal-400 hover:bg-teal-500 text-white px-6 py-3 rounded-full font-medium shadow-sm transition"
              >
                Criar minha conta
              </button>
              <button 
                onClick={() => setShowLoginModal(true)}
                className="border border-rose-300 text-rose-700 hover:bg-rose-50 px-6 py-3 rounded-full font-medium transition"
              >
                Já tenho acesso
              </button>
            </div>
          </div>

          {/* Ilustração à direita (placeholder com cor suave) */}
          <div className="lg:w-1/2 flex justify-center">
            <div className="bg-gradient-to-br from-teal-100 to-rose-100 w-64 h-64 rounded-3xl shadow-inner flex items-center justify-center">
              <span className="text-4xl">💰</span>
            </div>
          </div>
        </div>
      </div>

      {/* Benefícios - Nova ordem e palavras */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-semibold text-gray-800">Por que milhares escolhem o FinTrack?</h2>
          <p className="text-gray-600 mt-3">Porque finanças não precisam ser complicadas, só claras.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white/80 backdrop-blur rounded-2xl p-6 text-center border border-rose-100">
            <div className="text-4xl mb-4">🧘</div>
            <h3 className="text-xl font-semibold text-gray-800">Sem pressão</h3>
            <p className="text-gray-600 mt-2">Nada de alertas agressivos. Apenas lembretes gentis e insights úteis.</p>
          </div>

          <div className="bg-white/80 backdrop-blur rounded-2xl p-6 text-center border border-teal-100">
            <div className="text-4xl mb-4">🌱</div>
            <h3 className="text-xl font-semibold text-gray-800">Cresça com calma</h3>
            <p className="text-gray-600 mt-2">Metas realistas, progresso visível e celebração de cada passo.</p>
          </div>

          <div className="bg-white/80 backdrop-blur rounded-2xl p-6 text-center border border-lavender-100">
            <div className="text-4xl mb-4">🔒</div>
            <h3 className="text-xl font-semibold text-gray-800">Segurança tranquila</h3>
            <p className="text-gray-600 mt-2">Seus dados nunca são vendidos. Só você controla sua jornada.</p>
          </div>
        </div>
      </div>

      {/* Footer minimalista */}
      <footer className="mt-20 py-8 text-center text-gray-500 text-sm border-t border-rose-100">
        <p>FinTrack • 2025 • Feito para quem quer viver com mais leveza e menos dívidas.</p>
      </footer>

      {/* Modais */}
      {showLoginModal && (
        <LoginModal 
          onClose={() => setShowLoginModal(false)} 
          onForgotPassword={() => {
            setShowLoginModal(false);
            setShowForgotPasswordModal(true);
          }}
          onRegister={() => {
            setShowLoginModal(false);
            setShowRegisterModal(true);
          }}
          onLogin={handleLogin}
          onSocialLogin={handleSocialLogin}
          loading={loading}
        />
      )}

      {showRegisterModal && (
        <RegisterModal 
          onClose={() => setShowRegisterModal(false)} 
          onLogin={() => {
            setShowRegisterModal(false);
            setShowLoginModal(true);
          }}
          onRegister={handleRegister}
          onSocialLogin={handleSocialLogin}
          loading={loading}
        />
      )}

      {showForgotPasswordModal && (
        <ForgotPasswordModal 
          onClose={() => setShowForgotPasswordModal(false)} 
          onLogin={() => {
            setShowForgotPasswordModal(false);
            setShowLoginModal(true);
          }}
          onForgotPassword={handleForgotPassword}
          loading={loading}
        />
      )}

      {showVerificationModal && currentUser && (
        <VerificationModal
          email={currentUser.email || ''}
          onResend={handleResendVerification}
          onCheck={handleCheckVerification}
          onLogout={handleLogout}
          loading={loading}
        />
      )}
    </div>
  );
}

// ==================== MODAL DE VERIFICAÇÃO ====================
function VerificationModal({ 
  email, 
  onResend, 
  onCheck, 
  onLogout,
  loading
}: { 
  email: string; 
  onResend: () => void; 
  onCheck: () => void;
  onLogout: () => void;
  loading: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/10 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl shadow-lg max-w-md w-full p-8">
        <div className="text-center">
          <div className="w-14 h-14 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800">Confirme seu e-mail</h2>
          <p className="text-gray-600 mt-3">
            Enviamos um link para:
            <br />
            <span className="font-medium text-rose-600">{email}</span>
          </p>
        </div>

        <div className="mt-8 space-y-3">
          <button
            onClick={onCheck}
            className="w-full bg-rose-400 hover:bg-rose-500 text-white font-medium py-3 rounded-full transition"
          >
            Verificar agora
          </button>
          <button
            onClick={onResend}
            disabled={loading}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-3 rounded-full transition disabled:opacity-70"
          >
            {loading ? 'Enviando...' : 'Reenviar e-mail'}
          </button>
          <button
            onClick={onLogout}
            className="w-full text-gray-600 hover:text-gray-800 font-medium py-3 rounded-full transition"
          >
            Sair da conta
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== MODAIS (REESTILIZADOS COM NOVAS PALAVRAS) ====================

function LoginModal({ 
  onClose, 
  onForgotPassword, 
  onRegister,
  onLogin,
  onSocialLogin,
  loading
}: { 
  onClose: () => void; 
  onForgotPassword: () => void;
  onRegister: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onSocialLogin: (provider: import("firebase/auth").AuthProvider) => Promise<void>;
  loading: boolean;
}) {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');

  useEffect(() => {
    const handleEsc = (e: WindowEventMap['keydown']) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLogin(email, password);
  };

  return (
    <div className="fixed inset-0 bg-black/10 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={handleBackdropClick}>
      <div className="bg-white rounded-3xl shadow-lg max-w-md w-full p-8 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          ✕
        </button>
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Boas-vindas de volta</h2>
          <p className="text-gray-600 mt-1">Entre com sua conta para continuar</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-rose-200 rounded-full focus:ring-2 focus:ring-rose-300 outline-none"
            placeholder="seu@email.com"
            required
          />
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 border border-rose-200 rounded-full focus:ring-2 focus:ring-rose-300 outline-none"
            placeholder="sua senha"
            required
          />
          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-rose-400 hover:bg-rose-500 text-white font-medium py-3 rounded-full disabled:opacity-70"
          >
            {loading ? 'Entrando...' : 'Acessar minha conta'}
          </button>
        </form>

        <div className="my-6 flex items-center">
          <div className="flex-grow border-t border-rose-200"></div>
          <span className="mx-3 text-gray-500 text-sm">ou entre com</span>
          <div className="flex-grow border-t border-rose-200"></div>
        </div>

        <div className="space-y-3">
          <button 
            onClick={() => onSocialLogin(googleProvider)}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border border-rose-200 rounded-full py-3 disabled:opacity-70"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuar com Google
          </button>
          <button 
            onClick={() => onSocialLogin(githubProvider)}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-gray-900 text-white rounded-full py-3 disabled:opacity-70"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
            Continuar com GitHub
          </button>
        </div>

        <div className="mt-6 text-center">
          <button onClick={onForgotPassword} className="text-rose-600 hover:text-rose-800 text-sm">
            Esqueci minha senha
          </button>
        </div>
      </div>
    </div>
  );
}

function RegisterModal({ 
  onClose, 
  onLogin,
  onRegister,
  onSocialLogin,
  loading
}: { 
  onClose: () => void; 
  onLogin: () => void;
  onRegister: (email: string, password: string, name: string) => Promise<void>;
  onSocialLogin: (provider: import("firebase/auth").AuthProvider) => Promise<void>;
  loading: boolean;
}) {
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [cpf, setCpf] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  const formatCPF = (value: string): string => {
    const cleanValue = value.replace(/\D/g, '');
    if (cleanValue.length <= 3) return cleanValue;
    if (cleanValue.length <= 6) return `${cleanValue.slice(0, 3)}.${cleanValue.slice(3)}`;
    if (cleanValue.length <= 9) return `${cleanValue.slice(0, 3)}.${cleanValue.slice(3, 6)}.${cleanValue.slice(6)}`;
    return `${cleanValue.slice(0, 3)}.${cleanValue.slice(3, 6)}.${cleanValue.slice(6, 9)}-${cleanValue.slice(9, 11)}`;
  };

  const handleCPFChange = (e: ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCPF(e.target.value);
    setCpf(formatted);
  };

  const validateCPFLocal = (cpf: string): boolean => {
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i)) * (10 - i);
    let remainder = sum % 11;
    const firstDigit = remainder < 2 ? 0 : 11 - remainder;
    if (firstDigit !== parseInt(cpf.charAt(9))) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i)) * (11 - i);
    remainder = sum % 11;
    const secondDigit = remainder < 2 ? 0 : 11 - remainder;
    return secondDigit === parseInt(cpf.charAt(10));
  };

  const validateCPFWithAPI = async (cpf: string): Promise<boolean> => {
    const cleanCPF = cpf.replace(/\D/g, '');
    if (cleanCPF.length !== 11) return false;
    return validateCPFLocal(cleanCPF);
  };

  useEffect(() => {
    const handleEsc = (e: WindowEventMap['keydown']) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc as EventListener);
    return () => window.removeEventListener('keydown', handleEsc as EventListener);
  }, [onClose]);

  const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('As senhas não coincidem.');
      return;
    }

    const cleanCPF = cpf.replace(/\D/g, '');
    if (cleanCPF.length !== 11) {
      toast.error('CPF inválido.');
      return;
    }

    const isCPFValid = await validateCPFWithAPI(cleanCPF);
    if (!isCPFValid) {
      toast.error('CPF inválido. Verifique os dígitos.');
      return;
    }

    onRegister(email, password, name);
  };

  return (
    <div className="fixed inset-0 bg-black/10 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={handleBackdropClick}>
      <div className="bg-white rounded-3xl shadow-lg max-w-md w-full p-8 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">✕</button>
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Criar sua conta</h2>
          <p className="text-gray-600 mt-1">Comece sua jornada com calma</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            type="text" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 border border-rose-200 rounded-full focus:ring-2 focus:ring-rose-300 outline-none"
            placeholder="Seu nome completo"
            required
          />
          <input 
            type="text" 
            value={cpf}
            onChange={handleCPFChange}
            className="w-full px-4 py-3 border border-rose-200 rounded-full focus:ring-2 focus:ring-rose-300 outline-none"
            placeholder="000.000.000-00"
            required
            maxLength={14}
          />
          <input 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-rose-200 rounded-full focus:ring-2 focus:ring-rose-300 outline-none"
            placeholder="seu@email.com"
            required
          />
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 border border-rose-200 rounded-full focus:ring-2 focus:ring-rose-300 outline-none"
            placeholder="crie uma senha segura"
            required
          />
          <input 
            type="password" 
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 border border-rose-200 rounded-full focus:ring-2 focus:ring-rose-300 outline-none"
            placeholder="confirme sua senha"
            required
          />
          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-teal-400 hover:bg-teal-500 text-white font-medium py-3 rounded-full disabled:opacity-70"
          >
            {loading ? 'Verificando...' : 'Criar minha conta'}
          </button>
        </form>

        <div className="my-6 flex items-center">
          <div className="flex-grow border-t border-rose-200"></div>
          <span className="mx-3 text-gray-500 text-sm">ou crie com</span>
          <div className="flex-grow border-t border-rose-200"></div>
        </div>

        <div className="space-y-3">
          <button 
            onClick={() => onSocialLogin(googleProvider)}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border border-rose-200 rounded-full py-3 disabled:opacity-70"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Google
          </button>
          <button 
            onClick={() => onSocialLogin(githubProvider)}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-gray-900 text-white rounded-full py-3 disabled:opacity-70"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
            GitHub
          </button>
        </div>

        <div className="mt-6 text-center">
          <p className="text-gray-600 text-sm">
            Já tem conta?{' '}
            <button onClick={onLogin} className="text-rose-600 hover:text-rose-800 font-medium">
              Faça login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function ForgotPasswordModal({ 
  onClose, 
  onLogin,
  onForgotPassword,
  loading
}: { 
  onClose: () => void; 
  onLogin: () => void;
  onForgotPassword: (email: string) => Promise<void>;
  loading: boolean;
}) {
  const [email, setEmail] = useState<string>('');

  useEffect(() => {
    const handleEsc = (e: Event) => {
      const event = e as unknown as KeyboardEvent;
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onForgotPassword(email);
  };

  return (
    <div className="fixed inset-0 bg-black/10 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={handleBackdropClick}>
      <div className="bg-white rounded-3xl shadow-lg max-w-md w-full p-8 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">✕</button>
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Recuperar acesso</h2>
          <p className="text-gray-600 mt-1">Informe seu e-mail para redefinir sua senha</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-rose-200 rounded-full focus:ring-2 focus:ring-rose-300 outline-none"
            placeholder="seu@email.com"
            required
          />
          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-amber-400 hover:bg-amber-500 text-white font-medium py-3 rounded-full disabled:opacity-70"
          >
            {loading ? 'Enviando...' : 'Enviar link de recuperação'}
          </button>
        </form>
        <div className="mt-6 text-center">
          <button onClick={onLogin} className="text-rose-600 hover:text-rose-800 text-sm">
            Voltar ao login
          </button>
        </div>
      </div>
    </div>
  );
}