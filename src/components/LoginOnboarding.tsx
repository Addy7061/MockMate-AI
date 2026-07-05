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

type FlowState = 'login' | 'signup' | 'forgot-password' | 'verify-otp' | 'reset-password';
type OtpMode = 'signup' | 'forgot-password';

interface StoredUser {
  email: string;
  name: string;
  passwordHash: string;
  college: string;
  gradYear: string;
  status: 'Student' | 'Employed' | 'Job Seeker';
  isVerified: boolean;
}

interface SimulatedEmail {
  id: string;
  from: string;
  subject: string;
  timestamp: string;
  bodyHtml: string;
  otp: string;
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
  const [otpMode, setOtpMode] = useState<OtpMode>('signup');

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

  // OTP Verification inputs
  const [otpInputs, setOtpInputs] = useState<string[]>(['', '', '', '', '', '']);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpExpiresAt, setOtpExpiresAt] = useState<number>(0);
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [otpTargetEmail, setOtpTargetEmail] = useState('');

  // Reset Password inputs
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  // UI state logs
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [usersDb, setUsersDb] = useState<Record<string, StoredUser>>(SEED_USERS);
  const [isLoading, setIsLoading] = useState(false);

  // Simulated Email Inbox states
  const [emails, setEmails] = useState<SimulatedEmail[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<SimulatedEmail | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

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

  // Generate a random 6-digit OTP
  const triggerOtpGeneration = (targetEmail: string, mode: OtpMode) => {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes validity
    
    setGeneratedOtp(otp);
    setOtpExpiresAt(expiry);
    setOtpAttempts(0);
    setOtpTargetEmail(targetEmail);
    setOtpMode(mode);
    setOtpInputs(['', '', '', '', '', '']);

    // Send Simulated Email
    const newMail: SimulatedEmail = {
      id: `mail-${Date.now()}`,
      from: 'verify@interviewai.com',
      subject: mode === 'signup' ? 'InterviewAI Verification Code' : 'InterviewAI Reset Password Code',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      otp: otp,
      bodyHtml: `
        <div style="font-family: 'Inter', sans-serif; padding: 1.5rem; background: #ffffff; color: #1f2937; border-radius: 8px; max-width: 500px; border: 1px solid #e5e7eb;">
          <h2 style="color: #3b82f6; margin: 0 0 1rem 0; font-size: 1.35rem; font-weight: 800;">InterviewAI Verification</h2>
          <p style="font-size: 0.9rem; color: #4b5563; line-height: 1.5;">Your OTP verification code is:</p>
          <div style="font-size: 2.25rem; font-weight: 800; color: #1e1b4b; background: #f3f4f6; padding: 0.75rem 1.5rem; border-radius: 6px; letter-spacing: 0.3rem; text-align: center; margin: 1.25rem 0; width: fit-content; margin-left: auto; margin-right: auto;">
            ${otp}
          </div>
          <p style="font-size: 0.8rem; color: #6b7280; line-height: 1.4; margin-top: 1rem;">This code is valid for exactly 5 minutes. Do not share this OTP with anyone.</p>
        </div>
      `
    };

    setEmails((prev) => [newMail, ...prev]);
    setUnreadCount((prev) => prev + 1);
    setSelectedEmail(newMail); // Auto-open the mail for demo convenience
  };

  // Form Submissions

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
          // If auto-logged in (email verification disabled)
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
          // Verify OTP or check email
          setOtpTargetEmail(signupEmail.toLowerCase());
          setOtpMode('signup');
          setFlowState('verify-otp');
          setSuccessMsg('Sign up successful! Please check your email for the verification code.');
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

      // Save temporary details in DB (unverified)
      const updatedDb = {
        ...usersDb,
        [signupEmail.toLowerCase()]: {
          email: signupEmail.toLowerCase(),
          name: signupName,
          passwordHash: hashPassword(signupPassword),
          college: signupCollege,
          gradYear: signupGradYear,
          status: signupStatus,
          isVerified: false
        }
      };
      setUsersDb(updatedDb);
      localStorage.setItem('mockmate_users_db_v2', JSON.stringify(updatedDb));

      // Send OTP
      triggerOtpGeneration(signupEmail.toLowerCase(), 'signup');
      setFlowState('verify-otp');
    }
  };

  // 2. VERIFY OTP
  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const inputCode = otpInputs.join('');
    if (inputCode.length < 6) {
      return setError('Please enter the complete 6-digit code.');
    }

    if (isSupabaseConfigured()) {
      setIsLoading(true);
      try {
        const { data, error } = await supabase.auth.verifyOtp({
          email: otpTargetEmail,
          type: otpMode === 'signup' ? 'signup' : 'recovery',
          token: inputCode
        });

        if (error) {
          setError(error.message);
          return;
        }

        if (otpMode === 'signup') {
          const user = data.user;
          if (user) {
            const session: UserSession = {
              email: user.email || '',
              name: user.user_metadata?.name || '',
              college: user.user_metadata?.college || '',
              gradYear: user.user_metadata?.gradYear || '',
              status: user.user_metadata?.status || 'Student',
              isLoggedIn: true
            };
            onComplete(session);
          } else {
            setError('Verification succeeded but session details could not be retrieved.');
          }
        } else {
          // Forgot password verification successful -> proceed to reset
          setFlowState('reset-password');
        }
      } catch (err: any) {
        setError(err.message || 'An error occurred during verification.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock Fallback
      // Check attempts limit
      if (otpAttempts >= 2) {
        setError('Too many incorrect attempts. Verification code has been voided.');
        setGeneratedOtp('');
        return;
      }

      // Check expiry
      if (Date.now() > otpExpiresAt) {
        return setError('Verification code has expired. Click resend code to request a new one.');
      }

      // Validate code
      if (inputCode !== generatedOtp) {
        setOtpAttempts((prev) => prev + 1);
        return setError(`Invalid verification code. ${2 - otpAttempts} attempts remaining.`);
      }

      // Success!
      if (otpMode === 'signup') {
        const user = usersDb[otpTargetEmail];
        if (user) {
          user.isVerified = true;
          const updatedDb = { ...usersDb, [otpTargetEmail]: user };
          setUsersDb(updatedDb);
          localStorage.setItem('mockmate_users_db_v2', JSON.stringify(updatedDb));

          // Start session
          const session: UserSession = {
            email: user.email,
            name: user.name,
            college: user.college,
            gradYear: user.gradYear,
            status: user.status,
            isLoggedIn: true
          };
          localStorage.setItem('mockmate_user_session', JSON.stringify(session));
          
          // Save mock JWT token
          localStorage.setItem('mockmate_jwt_token', `mock_jwt_token_${Date.now()}`);
          onComplete(session);
        }
      } else {
        // Forgot password verification successful -> proceed to reset
        setFlowState('reset-password');
      }
    }
  };

  // 3. LOGIN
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

      // Check if verified
      if (!user.isVerified) {
        triggerOtpGeneration(targetEmail, 'signup');
        setFlowState('verify-otp');
        setError('Please verify your email address first. A verification code has been dispatched.');
        return;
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

  // 4. FORGOT PASSWORD REQUEST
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

        setOtpTargetEmail(forgotEmail.toLowerCase());
        setOtpMode('forgot-password');
        setFlowState('verify-otp');
        setSuccessMsg('A password reset code has been sent to your email.');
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

      // Send OTP
      triggerOtpGeneration(targetEmail, 'forgot-password');
      setFlowState('verify-otp');
    }
  };

  // 5. RESET PASSWORD COMPLETE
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
        setLoginEmail(otpTargetEmail);
        setLoginPassword('');
      } catch (err: any) {
        setError(err.message || 'An error occurred updating your password.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock Fallback
      const user = usersDb[otpTargetEmail];
      if (user) {
        user.passwordHash = hashPassword(newPassword);
        const updatedDb = { ...usersDb, [otpTargetEmail]: user };
        setUsersDb(updatedDb);
        localStorage.setItem('mockmate_users_db_v2', JSON.stringify(updatedDb));

        setSuccessMsg('Password reset successfully. You can now login with your new password.');
        setFlowState('login');
        setLoginEmail(otpTargetEmail);
        setLoginPassword('');
      }
    }
  };

  // Code input box handlers for OTP boxes
  const handleOtpBoxChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) return;

    const copy = [...otpInputs];
    copy[idx] = clean.slice(-1);
    setOtpInputs(copy);

    // Auto-focus next input
    if (idx < 5) {
      const nextBox = document.getElementById(`otp-box-${idx + 1}`);
      nextBox?.focus();
    }
  };

  const handleOtpBoxKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      const copy = [...otpInputs];
      copy[idx] = '';
      setOtpInputs(copy);

      // Auto-focus previous input
      if (idx > 0) {
        const prevBox = document.getElementById(`otp-box-${idx - 1}`);
        prevBox?.focus();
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
      gap: '3rem',
      flexWrap: 'wrap'
    }}>
      {/* Onboarding form card wrapper */}
      <div className="glass-panel glow-hover" style={{
        flexGrow: 1,
        flexShrink: 0,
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
            {flowState === 'verify-otp' && 'Email Verification'}
            {flowState === 'reset-password' && 'Reset Password'}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))', marginTop: '0.3rem' }}>
            {flowState === 'login' && 'Enter your email credentials to access your dashboard'}
            {flowState === 'signup' && 'Register your details to setup mock evaluations'}
            {flowState === 'forgot-password' && 'We will send a 6-digit verification code to your email'}
            {flowState === 'verify-otp' && `Enter the 6-digit code sent to ${otpTargetEmail}`}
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
                {isLoading ? 'Sending...' : 'Send Code'}
              </button>
            </div>
          </form>
        )}

        {/* 4. VERIFY OTP CODE */}
        {flowState === 'verify-otp' && (
          <form onSubmit={handleVerifyOtpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="form-group" style={{ alignItems: 'center' }}>
              <label className="form-label" style={{ marginBottom: '0.5rem' }}>Enter 6-Digit Email Verification Code</label>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                {otpInputs.map((val, idx) => (
                  <input
                    key={idx}
                    id={`otp-box-${idx}`}
                    type="text"
                    maxLength={1}
                    value={val}
                    onChange={(e) => handleOtpBoxChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpBoxKeyDown(idx, e)}
                    style={{
                      width: '45px',
                      height: '50px',
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '8px',
                      textAlign: 'center',
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      color: 'white',
                      outline: 'none'
                    }}
                  />
                ))}
              </div>
            </div>

            {error && (
              <p style={{ color: 'hsl(var(--error))', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center', textAlign: 'center', lineHeight: 1.3 }}>
                <ShieldAlert size={14} style={{ flexShrink: 0 }} /> {error}
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', fontWeight: 650 }} disabled={isLoading}>
                {isLoading ? 'Verifying...' : 'Confirm Verification Code'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'hsl(var(--text-muted))', padding: '0 0.25rem' }}>
                <span>Attempts: {otpAttempts}/3</span>
                <button
                  type="button"
                  onClick={() => {
                    triggerOtpGeneration(otpTargetEmail, otpMode);
                    setError('');
                    setSuccessMsg('A fresh verification code has been generated and emailed.');
                    setTimeout(() => setSuccessMsg(''), 3000);
                  }}
                  style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', padding: 0 }}
                >
                  Resend Verification Email
                </button>
              </div>
            </div>
          </form>
        )}

        {/* 5. RESET PASSWORD FORM */}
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

      {/* Simulated RESEND Email Client Sidebar Simulator */}
      <div className="glass-panel glow-hover" style={{
        width: '380px',
        height: '520px',
        background: '#0b0f19',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '16px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        animation: 'slideInRight 0.5s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        {/* Email Client Header */}
        <div style={{
          background: '#030712',
          padding: '0.85rem 1.25rem',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h4 style={{ fontSize: '0.85rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              ✉️ InterviewAI Mailbox
            </h4>
            <p style={{ fontSize: '0.65rem', color: '#9ca3af', margin: '0.1rem 0 0 0' }}>Simulated Resend API Outbox</p>
          </div>
          {unreadCount > 0 && (
            <span style={{
              background: '#ef4444',
              color: 'white',
              fontSize: '0.65rem',
              fontWeight: 700,
              padding: '0.15rem 0.45rem',
              borderRadius: '10px'
            }}>
              {unreadCount} New
            </span>
          )}
        </div>

        {/* Email client workspace */}
        {selectedEmail ? (
          /* Email Detail view */
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Detail headers */}
            <div style={{
              padding: '1rem',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              background: '#111827',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  onClick={() => {
                    setSelectedEmail(null);
                    setUnreadCount(0);
                  }}
                  style={{ background: 'none', border: 'none', color: '#3b82f6', fontSize: '0.75rem', cursor: 'pointer', padding: 0 }}
                >
                  ← Back to Inbox
                </button>
                <span style={{ fontSize: '0.65rem', color: 'hsl(var(--text-muted))' }}>{selectedEmail.timestamp}</span>
              </div>
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, margin: 0 }}>{selectedEmail.subject}</h4>
                <p style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', margin: '0.15rem 0 0 0' }}>
                  From: <strong style={{ color: 'white' }}>{selectedEmail.from}</strong>
                </p>
              </div>
            </div>

            {/* Email Body Content */}
            <div style={{
              flexGrow: 1,
              padding: '1.25rem',
              background: '#ffffff',
              overflowY: 'auto',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center'
            }}
            dangerouslySetInnerHTML={{ __html: selectedEmail.bodyHtml }}
            />
          </div>
        ) : (
          /* Emails List view */
          <div style={{ flexGrow: 1, overflowY: 'auto' }}>
            {emails.length === 0 ? (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                padding: '2rem',
                textAlign: 'center',
                color: 'hsl(var(--text-muted))',
                gap: '0.5rem'
              }}>
                <Mail size={36} style={{ opacity: 0.3 }} />
                <div>
                  <h5 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'white' }}>No Messages Received</h5>
                  <p style={{ fontSize: '0.7rem', marginTop: '0.2rem' }}>
                    Trigger sign up or request password recovery. Automated OTP notification templates sent via simulated Resend API will list here.
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {emails.map((mail) => (
                  <div
                    key={mail.id}
                    onClick={() => {
                      setSelectedEmail(mail);
                      setUnreadCount(0);
                    }}
                    style={{
                      padding: '1rem',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      background: 'rgba(255,255,255,0.01)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.01)')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.7rem', color: '#a78bfa', fontWeight: 700 }}>{mail.from}</span>
                      <span style={{ fontSize: '0.65rem', color: 'hsl(var(--text-muted))' }}>{mail.timestamp}</span>
                    </div>
                    <h4 style={{ fontSize: '0.8rem', fontWeight: 750, color: 'white', margin: 0 }}>{mail.subject}</h4>
                    <p style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      Your OTP is {mail.otp}. Expiring in 5 minutes.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Client Footer */}
        <div style={{
          background: '#030712',
          padding: '0.5rem 1rem',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          fontSize: '0.65rem',
          color: 'hsl(var(--text-muted))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>Server Status: <strong style={{ color: '#10b981' }}>● Online</strong></span>
          <span>Resend SDK v2.0</span>
        </div>
      </div>
    </div>
  );
};

export default LoginOnboarding;
