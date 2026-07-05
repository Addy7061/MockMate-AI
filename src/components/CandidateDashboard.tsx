import React, { useState, useEffect } from 'react';
import { Calendar, Award, User, BookOpen, ChevronRight, BarChart2, Sparkles, Trash2, ArrowRight } from 'lucide-react';
import type { UserSession } from './LoginOnboarding';
import type { ProctoringLogItem } from '../App';

export interface CompletedInterview {
  id: string;
  timestamp: number;
  role: string;
  company: string;
  course?: string;
  score: number; // 0 - 100
  isCheated: boolean;
  history: { question: string; answer: string; score: number; feedback: string }[];
  proctoringLogs: ProctoringLogItem[];
  fillerWords: Record<string, number>;
}

interface CandidateDashboardProps {
  userSession: UserSession;
  onStartNewInterview: () => void;
  onReopenReport: (interview: CompletedInterview) => void;
}

export const CandidateDashboard: React.FC<CandidateDashboardProps> = ({
  userSession,
  onStartNewInterview,
  onReopenReport
}) => {
  const [interviews, setInterviews] = useState<CompletedInterview[]>([]);
  const [showRefresher, setShowRefresher] = useState(false);
  const [askedQuestionsCount, setAskedQuestionsCount] = useState(0);




  // Load asked questions count
  useEffect(() => {
    if (userSession?.email) {
      const key = `mockmate_asked_questions_${userSession.email}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          const list = JSON.parse(saved);
          if (Array.isArray(list)) {
            setAskedQuestionsCount(list.length);
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [userSession]);

  const handleClearQuestionMemory = () => {
    if (window.confirm('Are you sure you want to clear your asked questions history memory? This will reset the repetition prevention engine logs for your profile.')) {
      const key = `mockmate_asked_questions_${userSession.email}`;
      localStorage.removeItem(key);
      setAskedQuestionsCount(0);
      alert('Asked question memory log cleared successfully!');
    }
  };

  // Load past interviews from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('mockmate_interview_history');
    if (saved) {
      try {
        setInterviews(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse interview history', e);
      }
    }
  }, []);

  // Compute statistics
  const totalInterviews = interviews.length;
  const nonCheated = interviews.filter((i) => !i.isCheated);
  const cheatedCount = interviews.filter((i) => i.isCheated).length;
  
  const avgScore = nonCheated.length > 0 
    ? Math.round(nonCheated.reduce((sum, item) => sum + item.score, 0) / nonCheated.length)
    : 0;

  // Proctoring Integrity Index: percentage of sessions that were completed without cheating/disqualification
  const integrityScore = totalInterviews > 0
    ? Math.round(((totalInterviews - cheatedCount) / totalInterviews) * 100)
    : 100;

  // Calculate average filler words per interview session
  const totalFillerCount = interviews.reduce((sum, item) => {
    return sum + Object.values(item.fillerWords).reduce((a, b) => a + b, 0);
  }, 0);
  const avgFillers = totalInterviews > 0
    ? (totalFillerCount / totalInterviews).toFixed(1)
    : '0.0';

  // Overall Preparation Index / Readiness Level
  // A weighted combination of avgScore and proctoring compliance
  const readinessIndex = totalInterviews > 0
    ? Math.round((avgScore * 0.75) + (integrityScore * 0.25))
    : 0;



  // Clear history
  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all your past mock interview history? This action cannot be undone.')) {
      localStorage.removeItem('mockmate_interview_history');
      setInterviews([]);
    }
  };

  return (
    <div style={{
      maxWidth: '1280px',
      margin: '0 auto',
      padding: '2rem 1.5rem',
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      gap: '2rem'
    }}>
      {/* Welcome Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        borderBottom: '1px solid hsl(var(--border-color))',
        paddingBottom: '1.5rem'
      }}>
        <div>
          <h1 className="text-gradient" style={{ fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Candidate Dashboard
          </h1>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Welcome back, <strong>{userSession.name}</strong>! Ready to excel in your next technical evaluation?
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button 
            type="button" 
            className="btn btn-secondary" 
            onClick={() => setShowRefresher(!showRefresher)}
            style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}
          >
            <BookOpen size={14} /> {showRefresher ? 'Hide Prep Tips' : 'Quick Refresher'}
          </button>
          <button 
            type="button" 
            className="btn btn-primary" 
            onClick={onStartNewInterview}
            style={{ fontSize: '0.8rem', padding: '0.5rem 1.2rem', gap: '0.4rem' }}
          >
            <Sparkles size={14} /> Start New Mock Prep
          </button>
        </div>
      </div>

      {/* Quick Refresher Accordion Pane */}
      {showRefresher && (
        <div className="glass-panel" style={{
          padding: '1.5rem',
          borderLeft: '4px solid hsl(var(--primary))',
          animation: 'slideDown 0.3s ease-out',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={18} style={{ color: 'hsl(var(--primary))' }} />
            MockMate Success Checklist
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1rem',
            fontSize: '0.8rem',
            lineHeight: 1.45,
            color: 'hsl(var(--text-secondary))'
          }}>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '6px' }}>
              <strong style={{ color: 'white', display: 'block', marginBottom: '0.25rem' }}>🔒 Strict Proctoring Rules</strong>
              Ensure your browser remains active. Switching tabs or browser focus more than 2 times automatically submits your session and suspends your profile for 72 hours.
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '6px' }}>
              <strong style={{ color: 'white', display: 'block', marginBottom: '0.25rem' }}>🗣️ Speech & Filler Mitigation</strong>
              Try to speak at a steady pace (around 120-140 words per minute). Avoid filler words like "like", "basically", "um", "uh", "yaani". MockMate tracks filler frequency.
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '6px' }}>
              <strong style={{ color: 'white', display: 'block', marginBottom: '0.25rem' }}>💻 Code Optimization</strong>
              If you have a coding prompt, write structured code. Run test cases in the sandbox terminal. Focus on time ($O(N)$) and space ($O(1)$) complexity constraints.
            </div>
          </div>
        </div>
      )}

      {/* Analytics Statistics Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* SVG Readiness Gauge */}
        <div className="glass-panel" style={{
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: '1rem',
          minHeight: '220px'
        }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 650, color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Readiness Index
          </h3>
          <div style={{ position: 'relative', width: '120px', height: '120px' }}>
            <svg width="100%" height="100%" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="16" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="3" />
              <circle 
                cx="20" 
                cy="20" 
                r="16" 
                fill="transparent" 
                stroke="url(#purpleGradient)" 
                strokeWidth="3.5" 
                strokeDasharray={`${readinessIndex * 1.005} 100`}
                strokeDashoffset="0"
                strokeLinecap="round"
                transform="rotate(-90 20 20)"
              />
              <defs>
                <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" />
                  <stop offset="100%" stopColor="hsl(var(--accent))" />
                </linearGradient>
              </defs>
            </svg>
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center'
            }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{readinessIndex}%</h2>
              <span style={{ fontSize: '0.65rem', color: 'hsl(var(--text-muted))', fontWeight: 550 }}>Mock Ready</span>
            </div>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', lineHeight: 1.35, maxWidth: '240px' }}>
            {totalInterviews === 0 
              ? 'Complete your first mock interview to calculate your tech readiness.'
              : readinessIndex >= 80
              ? 'Excellent performance! You are highly competitive for technical hiring rounds.'
              : readinessIndex >= 60
              ? 'Good base. Build up consistency and reduce proctoring warnings to score higher.'
              : 'Requires focus. Practice coding sandbox problems and review detailed reports.'}
          </p>
        </div>

        {/* Technical Stats Card */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 650, color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <BarChart2 size={16} style={{ color: 'hsl(var(--primary))' }} />
            Performance Analytics
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flexGrow: 1, justifyContent: 'center' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                <span style={{ color: 'hsl(var(--text-muted))' }}>Completed Mock Interviews</span>
                <span style={{ fontWeight: 700, color: 'white' }}>{totalInterviews} sessions</span>
              </div>
              <div style={{ height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ height: '100%', background: 'hsl(var(--primary))', width: `${Math.min(100, totalInterviews * 10)}%` }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                <span style={{ color: 'hsl(var(--text-muted))' }}>Avg Technical Score</span>
                <span style={{ fontWeight: 700, color: avgScore >= 80 ? '#34d399' : avgScore >= 60 ? '#fbbf24' : 'white' }}>
                  {avgScore}% ({totalInterviews > 0 ? (avgScore / 10).toFixed(1) : '0.0'}/10)
                </span>
              </div>
              <div style={{ height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ height: '100%', background: avgScore >= 80 ? '#10b981' : avgScore >= 60 ? '#fbbf24' : '#ef4444', width: `${avgScore}%` }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                <span style={{ color: 'hsl(var(--text-muted))' }}>Proctoring Integrity Index</span>
                <span style={{ fontWeight: 700, color: integrityScore >= 80 ? '#34d399' : '#f87171' }}>
                  {integrityScore}% Compliance
                </span>
              </div>
              <div style={{ height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ height: '100%', background: integrityScore >= 80 ? '#10b981' : '#ef4444', width: `${integrityScore}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Details summary card */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 650, color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <User size={16} style={{ color: '#10b981' }} />
            Candidate Credentials
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', flexGrow: 1, justifyContent: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.4rem' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Professional Status:</span>
              <span style={{ fontWeight: 600, color: 'white' }}>{userSession.status}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.4rem' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>College:</span>
              <span style={{ fontWeight: 600, color: 'white' }}>{userSession.college} (YOP: {userSession.gradYear})</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.4rem' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Registered Email:</span>
              <span style={{ fontWeight: 600, color: 'white' }}>{userSession.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.4rem' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Avg Fillers per session:</span>
              <span style={{ fontWeight: 600, color: 'white' }}>{avgFillers} words</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.4rem' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>AI Question Memory:</span>
              <span style={{ fontWeight: 600, color: 'white' }}>{askedQuestionsCount} questions</span>
            </div>

          </div>
        </div>
      </div>



      {/* Grid: Actions and History */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: totalInterviews > 0 ? '1.5fr 1fr' : '1fr',
        gap: '1.5rem'
      }}>
        {/* Mock Interview History table */}
        {totalInterviews > 0 ? (
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Active Prep History</h3>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={handleClearQuestionMemory}
                  style={{
                    padding: '0.25rem 0.5rem',
                    fontSize: '0.7rem',
                    borderColor: 'rgba(139, 92, 246, 0.2)',
                    color: '#a78bfa'
                  }}
                >
                  <Sparkles size={12} style={{ display: 'inline', marginRight: '3.3px' }} />
                  Reset Question Memory
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={handleClearHistory}
                  style={{
                    padding: '0.25rem 0.5rem',
                    fontSize: '0.7rem',
                    borderColor: 'rgba(239, 68, 68, 0.2)',
                    color: '#f87171'
                  }}
                >
                  <Trash2 size={12} style={{ display: 'inline', marginRight: '3px' }} />
                  Reset History
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '350px', overflowY: 'auto' }}>
              {interviews.map((item) => (
                <div 
                  key={item.id}
                  className="glow-hover"
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid hsl(var(--border-color))',
                    borderRadius: '8px',
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'white' }}>
                      {item.role} 
                      <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'hsl(var(--text-muted))', marginLeft: '0.5rem' }}>
                        at {item.company} Mode
                      </span>
                    </h4>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>
                      <Calendar size={10} />
                      <span>{new Date(item.timestamp).toLocaleString()}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {item.isCheated ? (
                      <span style={{
                        fontSize: '0.7rem',
                        padding: '0.2rem 0.5rem',
                        background: 'rgba(239, 68, 68, 0.1)',
                        color: '#f87171',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '4px',
                        fontWeight: 700
                      }}>
                        CHEATED 🚨
                      </span>
                    ) : (
                      <span style={{
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.5rem',
                        background: item.score >= 80 ? 'rgba(16, 185, 129, 0.1)' : item.score >= 60 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        color: item.score >= 80 ? '#34d399' : item.score >= 60 ? '#fbbf24' : '#f87171',
                        border: `1px solid ${item.score >= 80 ? 'rgba(16, 185, 129, 0.3)' : item.score >= 60 ? 'rgba(245, 158, 11, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                        borderRadius: '4px',
                        fontWeight: 700
                      }}>
                        Score: {item.score}%
                      </span>
                    )}

                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => onReopenReport(item)}
                      style={{
                        padding: '0.3rem 0.60rem',
                        fontSize: '0.7rem',
                        gap: '0.25rem'
                      }}
                    >
                      Scorecard <ChevronRight size={10} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Empty State Dashboard */
          <div className="glass-panel" style={{
            padding: '3rem 2rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1.25rem',
            background: 'radial-gradient(circle, rgba(139, 92, 246, 0.03) 0%, transparent 80%)'
          }}>
            <Award size={48} className="text-gradient" style={{ opacity: 0.6 }} />
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'white' }}>Launch Your First Evaluation Session</h3>
              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem', maxWidth: '380px', lineHeight: 1.45 }}>
                You haven't completed any mock interviews yet. Set up your target parameters, upload your resume, and get instant detailed AI reports!
              </p>
            </div>
            <button 
              type="button" 
              className="btn btn-primary" 
              onClick={onStartNewInterview}
              style={{ padding: '0.7rem 1.5rem', gap: '0.5rem', fontSize: '0.85rem' }}
            >
              🚀 Launch Setup & ATS Scan <ArrowRight size={14} />
            </button>
          </div>
        )}

        {/* Small Option Info panel if history is visible */}
        {totalInterviews > 0 && (
          <div className="glass-panel" style={{
            padding: '1.5rem',
            background: 'linear-gradient(to bottom, rgba(139, 92, 246, 0.05), transparent)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            justifyContent: 'center'
          }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white' }}>MockMate Intelligence</h4>
            <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.45 }}>
              Your MockMate reports are stored locally. Reopening your scorecards lets you view:
            </p>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.75rem', paddingLeft: '1.1rem', color: 'hsl(var(--text-muted))' }}>
              <li><strong>Question by Question evaluation</strong> and custom scores.</li>
              <li>Detailed feedback on technical knowledge depth.</li>
              <li><strong>Proctoring logs</strong> audit timelines.</li>
              <li>Customized study roadmaps and action items generated by Gemini.</li>
            </ul>
            <button 
              type="button" 
              className="btn btn-primary" 
              onClick={onStartNewInterview}
              style={{ width: '100%', padding: '0.6rem', fontSize: '0.8rem', marginTop: '0.5rem' }}
            >
              Start New Mock Interview
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CandidateDashboard;
