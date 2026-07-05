import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import ResumeUploader from './components/ResumeUploader';
import InterviewPanel from './components/InterviewPanel';
import ReportDashboard from './components/ReportDashboard';
import LoginOnboarding from './components/LoginOnboarding';
import CandidateDashboard from './components/CandidateDashboard';
import type { CompletedInterview } from './components/CandidateDashboard';
import SystemCalibration from './components/SystemCalibration';
import LandingPage from './components/LandingPage';
import { GeminiService } from './services/gemini';
import type { ResumeData } from './services/gemini';
import type { UserSession } from './components/LoginOnboarding';
import { ShieldAlert } from 'lucide-react';
import { supabase } from './services/supabase';

type AppStep = 'setup' | 'calibration' | 'interviewing' | 'results';

export interface ProctoringLogItem {
  time: string;
  event: string;
}

export const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>('setup');
  const [apiKey, setApiKey] = useState('');
  
  // Login / Onboarding Session state
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [showResumeUploader, setShowResumeUploader] = useState(false);
  const [view, setView] = useState<'landing' | 'login'>('landing');

  // Proctoring Lockout states
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockedTimeLeft, setBlockedTimeLeft] = useState(0);
  const [isSessionCheated, setIsSessionCheated] = useState(false);

  // Interview configuration
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [course, setCourse] = useState('');
  const [resumeData, setResumeData] = useState<ResumeData>({
    skills: [],
    projects: [],
    experience: [],
    education: []
  });

  // Transcript history
  const [history, setHistory] = useState<{ question: string; answer: string; score: number; feedback: string }[]>([]);
  
  // Advanced features logs passed to Report Dashboard
  const [proctoringLogs, setProctoringLogs] = useState<ProctoringLogItem[]>([]);
  const [fillerWords, setFillerWords] = useState<Record<string, number>>({});

  // Load API Key and User Session on mount
  useEffect(() => {
    const savedKey = localStorage.getItem('mockmate_gemini_key') || '';
    setApiKey(savedKey);

    const isSupabaseConfigured = () => {
      const url = import.meta.env.VITE_SUPABASE_URL;
      return !!url && !url.includes('your-project-id');
    };

    if (isSupabaseConfigured()) {
      // Check active session on mount
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session && session.user) {
          const user = session.user;
          setUserSession({
            email: user.email || '',
            name: user.user_metadata?.name || '',
            college: user.user_metadata?.college || '',
            gradYear: user.user_metadata?.gradYear || '',
            status: user.user_metadata?.status || 'Student',
            isLoggedIn: true
          });
        } else {
          setUserSession(null);
        }
      });

      // Listen for auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session && session.user) {
          const user = session.user;
          setUserSession({
            email: user.email || '',
            name: user.user_metadata?.name || '',
            college: user.user_metadata?.college || '',
            gradYear: user.user_metadata?.gradYear || '',
            status: user.user_metadata?.status || 'Student',
            isLoggedIn: true
          });
        } else {
          setUserSession(null);
        }
      });

      return () => subscription.unsubscribe();
    } else {
      const savedSession = localStorage.getItem('mockmate_user_session');
      if (savedSession) {
        try {
          const activeSession = JSON.parse(savedSession);
          setUserSession(activeSession);
        } catch (e) {
          console.error('Failed to parse user session', e);
        }
      }
    }
  }, []);

  // Monitor user session changes to check and enforce block status
  useEffect(() => {
    if (userSession) {
      const savedBlocks = localStorage.getItem('mockmate_blocked_users');
      if (savedBlocks) {
        try {
          const blocks = JSON.parse(savedBlocks) as Record<string, number>;
          const userBlockedUntil = blocks[userSession.email];
          if (userBlockedUntil && userBlockedUntil > Date.now()) {
            setIsBlocked(true);
            setBlockedTimeLeft(Math.round((userBlockedUntil - Date.now()) / 1000));
            return;
          }
        } catch (e) {
          console.error('Failed to parse blocked users list', e);
        }
      }
    }
    // If there is no active session or the user is not blocked, clear block states
    setIsBlocked(false);
    setBlockedTimeLeft(0);
  }, [userSession]);

  // Handle Lockout countdown timer
  useEffect(() => {
    if (!isBlocked || blockedTimeLeft <= 0) {
      if (isBlocked && blockedTimeLeft <= 0) {
        setIsBlocked(false);
        // Clear email block from database map
        if (userSession) {
          try {
            const savedBlocks = localStorage.getItem('mockmate_blocked_users');
            const blocks = savedBlocks ? JSON.parse(savedBlocks) : {};
            delete blocks[userSession.email];
            localStorage.setItem('mockmate_blocked_users', JSON.stringify(blocks));
          } catch (e) {
            console.error(e);
          }
        }
      }
      return;
    }

    const timer = setInterval(() => {
      setBlockedTimeLeft((prev) => {
        if (prev <= 1) {
          setIsBlocked(false);
          if (userSession) {
            try {
              const savedBlocks = localStorage.getItem('mockmate_blocked_users');
              const blocks = savedBlocks ? JSON.parse(savedBlocks) : {};
              delete blocks[userSession.email];
              localStorage.setItem('mockmate_blocked_users', JSON.stringify(blocks));
            } catch (e) {
              console.error(e);
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isBlocked, blockedTimeLeft, userSession]);

  const handleApiKeyChange = (newKey: string) => {
    setApiKey(newKey);
    localStorage.setItem('mockmate_gemini_key', newKey);
  };

  const handleUploadComplete = async (text: string, selectedRole: string, selectedCompany: string, selectedCourse: string) => {
    setRole(selectedRole);
    setCompany(selectedCompany);
    
    // Parse resume (AI or fallback)
    const parsedData = await GeminiService.parseResume(text, apiKey);
    setResumeData(parsedData);
    
    // Auto-detect course from resume text
    if (parsedData.detectedCourse) {
      setCourse(parsedData.detectedCourse);
    } else {
      setCourse(selectedCourse);
    }
    
    // Move to calibration screen
    setStep('calibration');
  };

  const handleInterviewComplete = (
    interviewHistory: { question: string; answer: string; score: number; feedback: string }[],
    logs: ProctoringLogItem[],
    fillers: Record<string, number>,
    isCheated = false
  ) => {
    setHistory(interviewHistory);
    setProctoringLogs(logs);
    setFillerWords(fillers);
    setIsSessionCheated(isCheated);
    
    // Save session to interview history
    const finalScore = isCheated 
      ? 0 
      : interviewHistory.length > 0 
      ? Math.round((interviewHistory.reduce((sum, item) => sum + item.score, 0) / interviewHistory.length) * 10) 
      : 70;

    const newInterview: CompletedInterview = {
      id: `int-${Date.now()}`,
      timestamp: Date.now(),
      role,
      company,
      course,
      score: finalScore,
      isCheated,
      history: interviewHistory,
      proctoringLogs: logs,
      fillerWords: fillers
    };

    try {
      const savedHistory = localStorage.getItem('mockmate_interview_history');
      const historyList = savedHistory ? JSON.parse(savedHistory) : [];
      historyList.unshift(newInterview);
      localStorage.setItem('mockmate_interview_history', JSON.stringify(historyList));
    } catch (e) {
      console.error('Failed to save interview session to local storage history list', e);
    }
    
    if (isCheated && userSession) {
      const blockDuration = 72 * 60 * 60 * 1000; // 72 hours
      const blockedUntil = Date.now() + blockDuration;
      
      try {
        const savedBlocks = localStorage.getItem('mockmate_blocked_users');
        const blocks = savedBlocks ? JSON.parse(savedBlocks) : {};
        blocks[userSession.email] = blockedUntil;
        localStorage.setItem('mockmate_blocked_users', JSON.stringify(blocks));
      } catch (e) {
        console.error(e);
      }

      setIsBlocked(true);
      setBlockedTimeLeft(Math.round(blockDuration / 1000));
    }
    
    setStep('results');
  };

  const handleReset = () => {
    // If current user is blocked in the database, block them
    if (userSession) {
      const savedBlocks = localStorage.getItem('mockmate_blocked_users');
      if (savedBlocks) {
        try {
          const blocks = JSON.parse(savedBlocks);
          const userBlockedUntil = blocks[userSession.email];
          if (userBlockedUntil && userBlockedUntil > Date.now()) {
            setIsBlocked(true);
            setBlockedTimeLeft(Math.round((userBlockedUntil - Date.now()) / 1000));
            setStep('setup');
            setShowResumeUploader(false);
            return;
          }
        } catch (e) {
          console.error(e);
        }
      }
    }

    setRole('');
    setCompany('');
    setCourse('');
    setHistory([]);
    setProctoringLogs([]);
    setFillerWords({});
    setIsSessionCheated(false);
    setShowResumeUploader(false);
    setStep('setup');
  };

  const handleLogout = async () => {
    const isSupabaseConfigured = () => {
      const url = import.meta.env.VITE_SUPABASE_URL;
      return !!url && !url.includes('your-project-id');
    };

    if (isSupabaseConfigured()) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.error('Failed to sign out from Supabase', e);
      }
    }

    localStorage.removeItem('mockmate_user_session');
    setUserSession(null);
    setIsBlocked(false);
    setBlockedTimeLeft(0);
    
    setRole('');
    setCompany('');
    setCourse('');
    setHistory([]);
    setProctoringLogs([]);
    setFillerWords({});
    setIsSessionCheated(false);
    setShowResumeUploader(false);
    setStep('setup');
    setView('landing');
  };

  const handleDevUnblock = () => {
    setIsBlocked(false);
    setBlockedTimeLeft(0);
    setIsSessionCheated(false);
    if (userSession) {
      try {
        const savedBlocks = localStorage.getItem('mockmate_blocked_users');
        const blocks = savedBlocks ? JSON.parse(savedBlocks) : {};
        delete blocks[userSession.email];
        localStorage.setItem('mockmate_blocked_users', JSON.stringify(blocks));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const formatCountdown = (totalSeconds: number) => {
    const days = Math.floor(totalSeconds / (3600 * 24));
    const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
  };

  const isUserLoggedIn = userSession ? userSession.isLoggedIn : false;

  // Render Lockout Screen if user is blocked (unless they are viewing results of the cheating session)
  const shouldShowLockout = isBlocked && step !== 'results';

  return (
    <div className="app-container">
      <Navbar
        apiKey={apiKey}
        onApiKeyChange={handleApiKeyChange}
        isLoggedIn={isUserLoggedIn}
        onNavigateHome={() => {
          if (isUserLoggedIn) {
            setStep('setup');
            setShowResumeUploader(false);
          } else {
            setView('landing');
          }
        }}
        onNavigateLogin={() => {
          setView('login');
        }}
        onNavigateDashboard={() => {
          if (isUserLoggedIn) {
            setStep('setup');
            setShowResumeUploader(false);
          }
        }}
        onLogout={handleLogout}
      />

      <main style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {shouldShowLockout ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '80vh',
            width: '100%',
            padding: '2rem 1rem',
            textAlign: 'center'
          }}>
            <div className="glass-panel" style={{
              width: '100%',
              maxWidth: '500px',
              padding: '3rem 2rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1.5rem',
              borderTop: '4px solid #ef4444',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
            }}>
              <ShieldAlert size={48} style={{ color: '#ef4444' }} />
              
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'white' }}>MockMate Account Suspended</h2>
                <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem' }}>
                  Proctoring Violation: Cheating Detected
                </p>
              </div>

              <div style={{
                background: 'rgba(239, 68, 68, 0.05)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                padding: '1.25rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                color: 'hsl(var(--text-secondary))',
                lineHeight: 1.5,
                textAlign: 'left'
              }}>
                Hello <strong>{userSession ? userSession.name : 'Candidate'}</strong>,<br /><br />
                Your access has been suspended because you switched browser windows multiple times during the active interview. 
                Code integrity is strictly monitored on MockMate.<br /><br />
                Your account will be unblocked automatically once the lockout countdown timer expires.
              </div>

              <div style={{ margin: '1rem 0' }}>
                <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Unlocks In</span>
                <h1 className="text-gradient" style={{
                  fontSize: '2rem',
                  fontWeight: 800,
                  marginTop: '0.25rem',
                  backgroundImage: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)'
                }}>
                  {formatCountdown(blockedTimeLeft)}
                </h1>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%', borderTop: '1px solid hsl(var(--border-color))', paddingTop: '1.25rem' }}>
                <button className="btn btn-secondary" onClick={handleLogout} style={{ width: '100%' }}>
                  Log Out Profile
                </button>
                
                {/* Dev Unblock shortcut trigger for testing convenience */}
                <button 
                  type="button" 
                  onClick={handleDevUnblock} 
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'rgba(255,255,255,0.05)',
                    fontSize: '0.65rem',
                    cursor: 'pointer',
                    marginTop: '0.5rem',
                    width: 'fit-content',
                    alignSelf: 'center'
                  }}
                  title="Testing Shortcut: Skip 72 Hours Lockout"
                >
                  [Dev Tool: Click to Bypass Lockout]
                </button>
              </div>
            </div>
          </div>
        ) : !isUserLoggedIn ? (
          view === 'landing' ? (
            <LandingPage
              onStartInterview={() => setView('login')}
            />
          ) : (
            <LoginOnboarding
              onComplete={(session) => {
                setUserSession(session);
                setView('landing');
              }}
            />
          )
        ) : (
          <>
            {step === 'setup' && (
              !showResumeUploader ? (
                <CandidateDashboard
                  userSession={userSession!}
                  onStartNewInterview={() => setShowResumeUploader(true)}
                  onReopenReport={(selectedInterview) => {
                    setRole(selectedInterview.role);
                    setCompany(selectedInterview.company);
                    setCourse(selectedInterview.course || 'B.Tech CSE');
                    setHistory(selectedInterview.history);
                    setProctoringLogs(selectedInterview.proctoringLogs);
                    setFillerWords(selectedInterview.fillerWords);
                    setIsSessionCheated(selectedInterview.isCheated);
                    setStep('results');
                  }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                  <div style={{ padding: '0 2rem', marginTop: '1rem', maxWidth: '1280px', margin: '1rem auto 0 auto', width: '100%' }}>
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => setShowResumeUploader(false)}
                      style={{ fontSize: '0.8rem', padding: '0.4rem 1rem' }}
                    >
                      ← Back to Dashboard
                    </button>
                  </div>
                  <ResumeUploader
                    onUploadComplete={handleUploadComplete}
                    isDemoMode={!apiKey}
                    apiKey={apiKey}
                  />
                </div>
              )
            )}

            {step === 'calibration' && (
              <SystemCalibration
                role={role}
                company={company}
                onComplete={() => setStep('interviewing')}
              />
            )}

            {step === 'interviewing' && (
              <InterviewPanel
                apiKey={apiKey}
                role={role}
                company={company}
                course={course}
                resumeData={resumeData}
                userEmail={userSession?.email}
                onInterviewComplete={handleInterviewComplete}
              />
            )}

            {step === 'results' && (
              <ReportDashboard
                apiKey={apiKey}
                role={role}
                company={company}
                course={course}
                resumeData={resumeData}
                history={history}
                proctoringLogs={proctoringLogs}
                fillerWords={fillerWords}
                onRestart={handleReset}
                userEmail={userSession ? userSession.email : ''}
                isCheated={isSessionCheated}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
