import React, { useState, useEffect } from 'react';
import { KeyRound, User, BookOpen, Mail, ShieldAlert, CheckCircle, LogIn, UserPlus, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../services/supabase';

export interface UserSession {
  email: string;
  name: string;
  age?: string;
  gender?: string;
  status: 'Student' | 'Employed' | 'Job Seeker';
  college: string;
  gradYear: string;
  isLoggedIn: boolean;
}

interface LoginOnboardingProps {
  onComplete: (session: UserSession) => void;
}

type FlowState = 'login' | 'signup' | 'forgot-password' | 'reset-password';

interface StoredUser {
  email: string;
  name: string;
  passwordHash: string;
  college: string;
  gradYear: string;
  status: 'Student' | 'Employed' | 'Job Seeker';
  isVerified: boolean;
}

// Preset users seeded database
const SEED_USERS: Record<string, StoredUser> = {
  'john@example.com': {
    email: 'john@example.com',
    name: 'John Doe',
    passwordHash: 'mock_hash_Password123',
    college: 'State Technical University',
    gradYear: '2025',
    status: 'Job Seeker',
    isVerified: true
  },
  'jane@example.com': {
    email: 'jane@example.com',
    name: 'Jane Smith',
    passwordHash: 'mock_hash_Password123',
    college: 'National University',
    gradYear: '2024',
    status: 'Employed',
    isVerified: true
  }
};

export const LoginOnboarding: React.FC<LoginOnboardingProps> = ({ onComplete }) => {
  const [flowState, setFlowState] = useState<FlowState>('login');

  // Login inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Signup inputs
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [signupCollege, setSignupCollege] = useState('');
  const [signupGradYear, setSignupGradYear] = useState('2026');
  const [signupStatus, setSignupStatus] = useState<'Student' | 'Employed' | 'Job Seeker'>('Student');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  // Forgot Password input
  const [forgotEmail, setForgotEmail] = useState('');

  // Target Email for recovery state
  const [recoveryEmail, setRecoveryEmail] = useState('');

  // Reset Password inputs
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  // UI state logs
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [usersDb, setUsersDb] = useState<Record<string, StoredUser>>(SEED_USERS);
  const [isLoading, setIsLoading] = useState(false);

  // Load user database on mount
  useEffect(() => {
    const savedDb = localStorage.getItem('mockmate_users_db_v2');
    if (savedDb) {
      try {
        setUsersDb(JSON.parse(savedDb));
      } catch (e) {
        console.error('Failed to parse database', e);
      }
    } else {
      localStorage.setItem('mockmate_users_db_v2', JSON.stringify(SEED_USERS));
    }
  }, []);

  // Simple mock hashing function matching pwd_context simulation
  const hashPassword = (pwd: string): string => {
    return `mock_hash_${pwd}`;
  };

  // Password complexity check: Min 8 chars, 1 uppercase, 1 lowercase, 1 number
  const validatePasswordStrength = (pwd: string): boolean => {
    if (pwd.length < 8) return false;
    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasNumber = /[0-9]/.test(pwd);
    return hasUpper && hasLower && hasNumber;
  };

  // Helper to check if Supabase is properly configured
  const isSupabaseConfigured = () => {
    const url = import.meta.env.VITE_SUPABASE_URL;
    return !!url && !url.includes('your-project-id');
  };

  // 1. SIGN UP
  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!signupName.trim()) return setError('Full name is required.');
    if (!signupEmail.trim() || !signupEmail.includes('@')) return setError('Please enter a valid email address.');
    
    // Check password rules
    if (!validatePasswordStrength(signupPassword)) {
      return setError('Password must be at least 8 characters long, containing 1 uppercase letter, 1 lowercase letter, and 1 number.');
    }
    if (signupPassword !== signupConfirmPassword) {
      return setError('Passwords do not match.');
    }
    if (!signupCollege.trim()) return setError('College name is required.');

    if (isSupabaseConfigured()) {
      setIsLoading(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: signupEmail.toLowerCase(),
          password: signupPassword,
          options: {
            data: {
              name: signupName,
              college: signupCollege,
              gradYear: signupGradYear,
              status: signupStatus,
            }
          }
        });

        if (error) {
          setError(error.message);
          return;
        }

        if (data.session) {
          // Auto-logged in (email confirmation disabled in Supabase)
          const session: UserSession = {
            email: data.user?.email || '',
            name: data.user?.user_metadata?.name || '',
            college: data.user?.user_metadata?.college || '',
            gradYear: data.user?.user_metadata?.gradYear || '',
            status: data.user?.user_metadata?.status || 'Student',
            isLoggedIn: true
          };
          onComplete(session);
        } else {
          // Email confirmation link sent by Supabase
          setSuccessMsg('Account created successfully! Please check your email for the confirmation link to activate your account, then log in.');
          setFlowState('login');
          setLoginEmail(signupEmail.toLowerCase());
          setLoginPassword('');
        }
      } catch (err: any) {
        setError(err.message || 'An unexpected error occurred during signup.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock Fallback
      if (usersDb[signupEmail.toLowerCase()]) {
        return setError('Email already registered. Try logging in.');
      }

      // Save user details in local DB (auto-verified since no OTP is used)
      const updatedDb = {
        ...usersDb,
        [signupEmail.toLowerCase()]: {
          email: signupEmail.toLowerCase(),
          name: signupName,
          passwordHash: hashPassword(signupPassword),
          college: signupCollege,
          gradYear: signupGradYear,
          status: signupStatus,
          isVerified: true
        }
      };
      setUsersDb(updatedDb);
      localStorage.setItem('mockmate_users_db_v2', JSON.stringify(updatedDb));

      // Auto login in mock mode
      const session: UserSession = {
        email: signupEmail.toLowerCase(),
        name: signupName,
        college: signupCollege,
        gradYear: signupGradYear,
        status: signupStatus,
        isLoggedIn: true
      };
      localStorage.setItem('mockmate_user_session', JSON.stringify(session));
      localStorage.setItem('mockmate_jwt_token', `mock_jwt_token_${Date.now()}`);
      onComplete(session);
    }
  };

  // 2. LOGIN
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (isSupabaseConfigured()) {
      setIsLoading(true);
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: loginEmail.toLowerCase(),
          password: loginPassword
        });

        if (error) {
          setError(error.message);
          return;
        }

        if (data.user) {
          const session: UserSession = {
            email: data.user.email || '',
            name: data.user.user_metadata?.name || '',
            college: data.user.user_metadata?.college || '',
            gradYear: data.user.user_metadata?.gradYear || '',
            status: data.user.user_metadata?.status || 'Student',
            isLoggedIn: true
          };
          onComplete(session);
        }
      } catch (err: any) {
        setError(err.message || 'An error occurred during login.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock Fallback
      const targetEmail = loginEmail.toLowerCase();
      const user = usersDb[targetEmail];

      if (!user) {
        return setError('Invalid email credentials.');
      }

      // Verify Password hash simulation
      if (user.passwordHash !== hashPassword(loginPassword)) {
        return setError('Invalid password credentials.');
      }

      // Login Success
      const session: UserSession = {
        email: user.email,
        name: user.name,
        college: user.college,
        gradYear: user.gradYear,
        status: user.status,
        isLoggedIn: true
      };
      localStorage.setItem('mockmate_user_session', JSON.stringify(session));
      localStorage.setItem('mockmate_jwt_token', `mock_jwt_token_${Date.now()}`);
      onComplete(session);
    }
  };

  // 3. FORGOT PASSWORD REQUEST
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (isSupabaseConfigured()) {
      setIsLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail.toLowerCase(), {
          redirectTo: window.location.origin
        });

        if (error) {
          setError(error.message);
          return;
        }

        setSuccessMsg('A password recovery link has been sent to your email.');
        setFlowState('login');
      } catch (err: any) {
        setError(err.message || 'An error occurred sending reset email.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock Fallback
      const targetEmail = forgotEmail.toLowerCase();
      const user = usersDb[targetEmail];

      if (!user) {
        return setError('No account found matching this email address.');
      }

      setRecoveryEmail(targetEmail);
      setFlowState('reset-password');
    }
  };

  // 4. RESET PASSWORD COMPLETE
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!validatePasswordStrength(newPassword)) {
      return setError('Password must be at least 8 characters long, containing 1 uppercase letter, 1 lowercase letter, and 1 number.');
    }
    if (newPassword !== confirmNewPassword) {
      return setError('Passwords do not match.');
    }

    if (isSupabaseConfigured()) {
      setIsLoading(true);
      try {
        const { error } = await supabase.auth.updateUser({
          password: newPassword
        });

        if (error) {
          setError(error.message);
          return;
        }

        setSuccessMsg('Password reset successfully. You can now login with your new password.');
        setFlowState('login');
        setLoginEmail(recoveryEmail || '');
        setLoginPassword('');
      } catch (err: any) {
        setError(err.message || 'An error occurred updating your password.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock Fallback
      const user = usersDb[recoveryEmail];
      if (user) {
        user.passwordHash = hashPassword(newPassword);
        const updatedDb = { ...usersDb, [recoveryEmail]: user };
        setUsersDb(updatedDb);
        localStorage.setItem('mockmate_users_db_v2', JSON.stringify(updatedDb));

        setSuccessMsg('Password reset successfully. You can now login with your new password.');
        setFlowState('login');
        setLoginEmail(recoveryEmail);
        setLoginPassword('');
      }
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '80vh',
      width: '100%',
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '2rem 1rem',
    }}>
      {/* Onboarding form card wrapper */}
      <div className="glass-panel glow-hover" style={{
        width: '100%',
        maxWidth: flowState === 'signup' ? '540px' : '440px',
        padding: '2.5rem 2rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        borderTop: '4px solid hsl(var(--primary))',
        background: '#111827',
        animation: 'slideInLeft 0.5s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        
        {/* Title headers */}
        <div style={{ textAlign: 'center' }}>
          <h2 className="text-gradient" style={{ fontSize: '1.75rem', fontWeight: 800 }}>
            {flowState === 'login' && 'Log In to MockMate'}
            {flowState === 'signup' && 'Create Candidate Account'}
            {flowState === 'forgot-password' && 'Forgot Password'}
            {flowState === 'reset-password' && 'Reset Password'}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))', marginTop: '0.3rem' }}>
            {flowState === 'login' && 'Enter your email credentials to access your dashboard'}
            {flowState === 'signup' && 'Register your details to setup mock evaluations'}
            {flowState === 'forgot-password' && 'We will send a password reset link to your email'}
            {flowState === 'reset-password' && 'Define a new secure password for your account'}
          </p>
        </div>

        {successMsg && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            color: '#34d399',
            padding: '0.75rem',
            borderRadius: '6px',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <CheckCircle size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 1. LOGIN FORM */}
        {flowState === 'login' && (
          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ display: 'flex', position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
                <input
                  type="email"
                  className="input-text"
                  required
                  placeholder="rhea@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  style={{ width: '100%', paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label">Password</label>
                <button
                  type="button"
                  onClick={() => setFlowState('forgot-password')}
                  style={{ background: 'none', border: 'none', color: '#3b82f6', fontSize: '0.75rem', cursor: 'pointer', padding: 0 }}
                >
                  Forgot Password?
                </button>
              </div>
              <div style={{ display: 'flex', position: 'relative' }}>
                <KeyRound size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  className="input-text"
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  style={{ width: '100%', paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'hsl(var(--text-muted))', cursor: 'pointer' }}
                >
                  {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <p style={{ color: 'hsl(var(--error))', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem', lineHeight: 1.3 }}>
                <ShieldAlert size={14} style={{ flexShrink: 0 }} /> {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', fontWeight: 650 }} disabled={isLoading}>
              {isLoading ? 'Processing...' : <><LogIn size={16} /> Access Dashboard</>}
            </button>

            <div style={{ textAlign: 'center', marginTop: '0.5rem', fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => { setFlowState('signup'); setError(''); setSuccessMsg(''); }}
                style={{ background: 'none', border: 'none', color: '#a78bfa', cursor: 'pointer', padding: 0, fontWeight: 600 }}
              >
                Sign Up Here
              </button>
            </div>
          </form>
        )}

        {/* 2. SIGN UP FORM */}
        {flowState === 'signup' && (
          <form onSubmit={handleSignUpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div style={{ display: 'flex', position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Aditya Sharma"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    style={{ width: '100%', paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  value={signupStatus}
                  onChange={(e) => setSignupStatus(e.target.value as any)}
                  className="input-text"
                  style={{ width: '100%', background: '#030712' }}
                >
                  <option value="Student">Student</option>
                  <option value="Job Seeker">Job Seeker</option>
                  <option value="Employed">Currently Employed</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ display: 'flex', position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
                <input
                  type="email"
                  className="input-text"
                  placeholder="aditya@gmail.com"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  style={{ width: '100%', paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">College / University</label>
                <div style={{ display: 'flex', position: 'relative' }}>
                  <BookOpen size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Parul University"
                    value={signupCollege}
                    onChange={(e) => setSignupCollege(e.target.value)}
                    style={{ width: '100%', paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Grad Year</label>
                <input
                  type="text"
                  className="input-text"
                  maxLength={4}
                  placeholder="2026"
                  value={signupGradYear}
                  onChange={(e) => setSignupGradYear(e.target.value.replace(/\D/g, ''))}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Password</label>
                <div style={{ display: 'flex', position: 'relative' }}>
                  <KeyRound size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
                  <input
                    type={showSignupPassword ? 'text' : 'password'}
                    className="input-text"
                    placeholder="••••••••"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    style={{ width: '100%', paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword(!showSignupPassword)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'hsl(var(--text-muted))', cursor: 'pointer' }}
                  >
                    {showSignupPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input
                  type={showSignupPassword ? 'text' : 'password'}
                  className="input-text"
                  placeholder="••••••••"
                  value={signupConfirmPassword}
                  onChange={(e) => setSignupConfirmPassword(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            {/* Password validation indicators */}
            <div style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.05)',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              fontSize: '0.7rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              color: 'hsl(var(--text-muted))'
            }}>
              <span style={{ fontWeight: 650, color: 'white' }}>Security Password Rules:</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem' }}>
                <span style={{ color: signupPassword.length >= 8 ? '#10b981' : undefined }}>✓ Minimum 8 chars</span>
                <span style={{ color: /[A-Z]/.test(signupPassword) ? '#10b981' : undefined }}>✓ 1 Uppercase letter</span>
                <span style={{ color: /[a-z]/.test(signupPassword) ? '#10b981' : undefined }}>✓ 1 Lowercase letter</span>
                <span style={{ color: /[0-9]/.test(signupPassword) ? '#10b981' : undefined }}>✓ 1 Numeric digit</span>
              </div>
            </div>

            {error && (
              <p style={{ color: 'hsl(var(--error))', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem', lineHeight: 1.35 }}>
                <ShieldAlert size={14} style={{ flexShrink: 0 }} /> {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', fontWeight: 650 }} disabled={isLoading}>
              {isLoading ? 'Processing...' : <><UserPlus size={16} /> Complete Signup</>}
            </button>

            <div style={{ textAlign: 'center', marginTop: '0.25rem', fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => { setFlowState('login'); setError(''); setSuccessMsg(''); }}
                style={{ background: 'none', border: 'none', color: '#a78bfa', cursor: 'pointer', padding: 0, fontWeight: 600 }}
              >
                Log In Here
              </button>
            </div>
          </form>
        )}

        {/* 3. FORGOT PASSWORD */}
        {flowState === 'forgot-password' && (
          <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label">Enter Account Email</label>
              <div style={{ display: 'flex', position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
                <input
                  type="email"
                  className="input-text"
                  required
                  placeholder="aditya@gmail.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  style={{ width: '100%', paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            {error && (
              <p style={{ color: 'hsl(var(--error))', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <ShieldAlert size={14} /> {error}
              </p>
            )}

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flexGrow: 1 }}
                onClick={() => { setFlowState('login'); setError(''); }}
                disabled={isLoading}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flexGrow: 1.5, fontWeight: 650 }} disabled={isLoading}>
                {isLoading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </div>
          </form>
        )}

        {/* 4. RESET PASSWORD FORM */}
        {flowState === 'reset-password' && (
          <form onSubmit={handleResetPasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label">Define New Password</label>
              <div style={{ display: 'flex', position: 'relative' }}>
                <KeyRound size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
                <input
                  type={showResetPassword ? 'text' : 'password'}
                  className="input-text"
                  required
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={{ width: '100%', paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword(!showResetPassword)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'hsl(var(--text-muted))', cursor: 'pointer' }}
                >
                  {showResetPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type={showResetPassword ? 'text' : 'password'}
                className="input-text"
                required
                placeholder="••••••••"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.05)',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              fontSize: '0.7rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              color: 'hsl(var(--text-muted))'
            }}>
              <span style={{ fontWeight: 650, color: 'white' }}>Security Password Rules:</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem' }}>
                <span style={{ color: newPassword.length >= 8 ? '#10b981' : undefined }}>✓ Minimum 8 chars</span>
                <span style={{ color: /[A-Z]/.test(newPassword) ? '#10b981' : undefined }}>✓ 1 Uppercase letter</span>
                <span style={{ color: /[a-z]/.test(newPassword) ? '#10b981' : undefined }}>✓ 1 Lowercase letter</span>
                <span style={{ color: /[0-9]/.test(newPassword) ? '#10b981' : undefined }}>✓ 1 Numeric digit</span>
              </div>
            </div>

            {error && (
              <p style={{ color: 'hsl(var(--error))', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <ShieldAlert size={14} /> {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', fontWeight: 650 }} disabled={isLoading}>
              {isLoading ? 'Updating...' : 'Update Account Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default LoginOnboarding;
