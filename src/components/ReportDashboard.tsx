import React, { useEffect, useState } from 'react';
import { Award, CheckCircle, Calendar, Printer, RotateCcw, AlertTriangle, Sparkles, BookOpen } from 'lucide-react';
import { GeminiService } from '../services/gemini';
import type { ResumeData, FinalReport } from '../services/gemini';
import type { ProctoringLogItem } from '../App';

interface ReportDashboardProps {
  apiKey: string;
  role: string;
  company: string;
  resumeData: ResumeData;
  history: { question: string; answer: string; score: number; feedback: string }[];
  proctoringLogs: ProctoringLogItem[];
  fillerWords: Record<string, number>;
  onRestart: () => void;
  userEmail?: string;
  isCheated?: boolean;
  course: string;
}

export const ReportDashboard: React.FC<ReportDashboardProps> = ({
  apiKey,
  role,
  company,
  resumeData,
  history,
  proctoringLogs,
  fillerWords,
  onRestart,
  userEmail,
  isCheated = false,
  course
}) => {
  const [report, setReport] = useState<FinalReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Platform rating states
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  useEffect(() => {
    const fetchReport = async () => {
      setIsLoading(true);
      
      if (isCheated) {
        // Mock a 0-score report immediately without API delays
        setReport({
          overallScore: 0,
          technicalScore: 0,
          communicationScore: 0,
          confidenceScore: 0,
          grammarScore: 0,
          strengths: ['None (Session terminated due to violation)'],
          weakTopics: ['Proctoring focus compliance'],
          roadmap: []
        });
        setIsLoading(false);
        return;
      }

      const generatedReport = await GeminiService.generateReport(
        history,
        resumeData,
        role,
        apiKey
      );
      setReport(generatedReport);
      
      // Save weak topics to localStorage for targeted question drilling in next interview
      if (userEmail && generatedReport.weakTopics && generatedReport.weakTopics.length > 0) {
        try {
          const key = `mockmate_weak_areas_${userEmail}`;
          localStorage.setItem(key, JSON.stringify(generatedReport.weakTopics));
        } catch (e) {
          console.error('Failed to save weak areas to local storage', e);
        }
      }

      setIsLoading(false);
    };

    fetchReport();
  }, [history, resumeData, role, apiKey, isCheated]);

  // Handle browser printer
  const handlePrint = () => {
    window.print();
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      alert('Please select a star rating first.');
      return;
    }
    setFeedbackSubmitted(true);
  };

  const totalFillerWords = Object.values(fillerWords).reduce((sum, count) => sum + count, 0);

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '70vh',
        gap: '1rem'
      }}>
        <Sparkles size={40} className="text-gradient" style={{ animation: 'pulse 1.5s infinite alternate' }} />
        <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Analyzing transcript & scoring performance...</h3>
        <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>Generative AI is organizing your custom study roadmap.</p>
      </div>
    );
  }

  if (!report) return null;

  return (
    <div className="results-page">
      {/* Email Dispatched Alert Banner */}
      {userEmail && (
        <div style={{
          background: isCheated ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)',
          border: isCheated ? '1px solid rgba(239, 68, 68, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)',
          padding: '1rem 1.25rem',
          borderRadius: '8px',
          fontSize: '0.85rem',
          color: isCheated ? '#f87171' : '#34d399',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '0.5rem',
          lineHeight: 1.45
        }}>
          {isCheated ? (
            <AlertTriangle size={18} style={{ color: '#ef4444', flexShrink: 0 }} />
          ) : (
            <CheckCircle size={18} style={{ color: '#10b981', flexShrink: 0 }} />
          )}
          <div>
            {isCheated ? (
              <>
                <strong>Violation Report Dispatched!</strong> An automated proctoring alert detailing safety violations has been sent to <strong>{userEmail}</strong>. Your account is restricted for 72 hours.
              </>
            ) : (
              <>
                <strong>Evaluation Dispatched!</strong> A complete PDF report, transcript scorecard, and study roadmaps have been successfully sent to <strong>{userEmail}</strong>.
              </>
            )}
          </div>
        </div>
      )}

      {/* Top Header Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Interview Assessment Report</h2>
          <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>Course: {course} • Role: {role} • Mode: {company}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={handlePrint} disabled={isCheated}>
            <Printer size={16} />
            Print / PDF Report
          </button>
          <button className="btn btn-primary" onClick={onRestart}>
            <RotateCcw size={16} />
            New Interview
          </button>
        </div>
      </div>

      {/* Hero Overview */}
      <div className="summary-grid">
        {/* Overall Score Glass Card */}
        <div className="score-hero-card glass-panel" style={{ borderColor: isCheated ? 'rgba(239, 68, 68, 0.3)' : 'hsl(var(--border-color))' }}>
          <Award size={36} className="text-gradient" />
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'hsl(var(--text-secondary))' }}>Overall Rating</h4>
          </div>
          
          <div className="circle-score-wrapper">
            <span className="overall-score-txt text-gradient" style={{ 
              backgroundImage: isCheated ? 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)' : undefined 
            }}>{report.overallScore}</span>
            <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem' }}>out of 100</span>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
            {isCheated 
              ? 'Cheating detected. Better luck next time.'
              : report.overallScore >= 80 
              ? 'Excellent performance! You demonstrate solid technical competency and confident communication skills.' 
              : report.overallScore >= 60 
              ? 'Good foundation. Focus on structuring technical details and polishing missing implementation concepts.' 
              : 'Requires improvement. Check the customized learning timeline and study recommendations below.'}
          </p>
        </div>

        {/* Scoring breakdown bars */}
        <div className="metrics-card glass-panel">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Performance Breakdown</h3>
          
          <div className="metric-row">
            <div className="metric-header">
              <span>Technical Knowledge</span>
              <span>{report.technicalScore}/100</span>
            </div>
            <div className="metric-bar-outer">
              <div className="metric-bar-inner" style={{ 
                width: `${report.technicalScore}%`, 
                background: isCheated ? '#ef4444' : 'linear-gradient(90deg, #8b5cf6, #ec4899)' 
              }}></div>
            </div>
          </div>

          <div className="metric-row">
            <div className="metric-header">
              <span>Communication Clarity</span>
              <span>{report.communicationScore}/100</span>
            </div>
            <div className="metric-bar-outer">
              <div className="metric-bar-inner" style={{ 
                width: `${report.communicationScore}%`, 
                background: isCheated ? '#ef4444' : 'linear-gradient(90deg, #10b981, #06b6d4)' 
              }}></div>
            </div>
          </div>

          <div className="metric-row">
            <div className="metric-header">
              <span>Confidence & Vocal Stability</span>
              <span>{report.confidenceScore}/100</span>
            </div>
            <div className="metric-bar-outer">
              <div className="metric-bar-inner" style={{ 
                width: `${report.confidenceScore}%`, 
                background: isCheated ? '#ef4444' : 'linear-gradient(90deg, #f59e0b, #ec4899)' 
              }}></div>
            </div>
          </div>

          <div className="metric-row">
            <div className="metric-header">
              <span>Grammar & Vocabulary</span>
              <span>{report.grammarScore}/100</span>
            </div>
            <div className="metric-bar-outer">
              <div className="metric-bar-inner" style={{ 
                width: `${report.grammarScore}%`, 
                background: isCheated ? '#ef4444' : 'linear-gradient(90deg, #3b82f6, #8b5cf6)' 
              }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Conditional rendering based on proctoring failure status */}
      {isCheated ? (
        <div className="widget-card glass-panel" style={{ borderLeft: '4px solid #ef4444', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#ef4444' }}>
            <AlertTriangle size={32} />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>PROCTORING FAILURE LOCKOUT</h3>
          </div>
          <p style={{ fontSize: '0.95rem', lineHeight: 1.5, color: 'hsl(var(--text-secondary))' }}>
            This session was terminated early due to multiple browser tab switches (3 focus warnings recorded). 
            As a result:
          </p>
          <ul style={{ paddingLeft: '1.2rem', fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.5rem', lineHeight: 1.4 }}>
            <li>Your overall score has been set to <strong>0/100</strong>.</li>
            <li>A detailed violation notice has been dispatched to <strong>{userEmail}</strong>.</li>
            <li>Access to mock interviews on this device has been suspended for <strong>72 hours</strong>.</li>
          </ul>
          <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))', marginTop: '0.5rem' }}>
            You will be automatically unblocked after 72 hours. Better luck next time!
          </p>
        </div>
      ) : (
        <>
          {/* Strengths & Weaknesses checklists */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className="widget-card glass-panel" style={{ borderTop: '4px solid hsl(var(--secondary))' }}>
              <h4 className="report-section-title" style={{ borderColor: 'hsl(var(--secondary))' }}>Strengths Demonstrated</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
                {report.strengths.map((str, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.85rem', alignItems: 'flex-start' }}>
                    <CheckCircle size={16} style={{ color: 'hsl(var(--secondary))', flexShrink: 0, marginTop: '2px' }} />
                    <span>{str}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="widget-card glass-panel" style={{ borderTop: '4px solid hsl(var(--error))' }}>
              <h4 className="report-section-title" style={{ borderColor: 'hsl(var(--error))' }}>Topics to Polish</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
                {report.weakTopics.map((wt, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.85rem', alignItems: 'flex-start' }}>
                    <AlertTriangle size={16} style={{ color: 'hsl(var(--error))', flexShrink: 0, marginTop: '2px' }} />
                    <span>{wt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Structured Roadmap */}
          <div className="widget-card glass-panel">
            <h4 className="report-section-title">Personalized Study Roadmap</h4>
            <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '0.25rem 0 1rem 0' }}>
              Recommended roadmap based on the gaps identified in your answers.
            </p>

            <div className="roadmap-container">
              {report.roadmap.map((step, idx) => (
                <div key={idx} className="roadmap-card glass-panel">
                  <div className="roadmap-icon-box">
                    <BookOpen size={20} />
                  </div>
                  <div style={{ flexGrow: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <h5 style={{ fontWeight: 650, fontSize: '0.95rem' }}>{step.topic}</h5>
                      <span className="roadmap-duration">
                        <Calendar size={10} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                        {step.duration}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>{step.action}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Advanced Features: Communication Analytics & Proctoring Security log */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
        {/* Communication Analytics Panel */}
        <div className="widget-card glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h4 className="report-section-title">Communication & Speech Analytics</h4>
          <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '0.25rem 0 0.5rem 0' }}>
            Analyzing speech fillers and structural clarity from your transcript outputs.
          </p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {Object.entries(fillerWords).map(([word, count]) => (
                <div key={word} style={{
                  fontSize: '0.7rem',
                  padding: '0.25rem 0.55rem',
                  background: count > 0 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(255,255,255,0.02)',
                  color: count > 0 ? '#fbbf24' : 'hsl(var(--text-muted))',
                  border: count > 0 ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid hsl(var(--border-color))',
                  borderRadius: '6px'
                }}>
                  <span style={{ fontWeight: 700 }}>"{word}"</span>: {count} times
                </div>
              ))}
            </div>
            
            <div style={{
              marginTop: '0.5rem',
              padding: '0.75rem 1rem',
              background: totalFillerWords > 4 ? 'rgba(245, 158, 11, 0.05)' : 'rgba(16, 185, 129, 0.05)',
              border: totalFillerWords > 4 ? '1px solid rgba(245, 158, 11, 0.15)' : '1px solid rgba(16, 185, 129, 0.15)',
              borderRadius: '8px',
              fontSize: '0.8rem',
              color: totalFillerWords > 4 ? '#fbbf24' : '#34d399',
              lineHeight: 1.4
            }}>
              {totalFillerWords > 4 
                ? `⚠️ Warning: Frequent filler words detected (${totalFillerWords} occurrences). Try slowing down your speaking pace and using brief pauses to organize technical details.`
                : `✓ Excellent speech structure! Very clean delivery with negligible filler word usage.`}
            </div>
          </div>
        </div>

        {/* Proctoring Log Panel */}
        <div className="widget-card glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h4 className="report-section-title">Proctoring Security Audit Log</h4>
          <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '0.25rem 0 0.5rem 0' }}>
            Timeline of browser focus shifts, copy-pastes, and webcam security tracks.
          </p>

          <div style={{
            maxHeight: '150px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            paddingRight: '0.25rem'
          }}>
            {proctoringLogs.length === 0 ? (
              <div style={{
                textAlign: 'center',
                color: '#34d399',
                fontSize: '0.8rem',
                padding: '1rem',
                background: 'rgba(16, 185, 129, 0.05)',
                border: '1px solid rgba(16, 185, 129, 0.15)',
                borderRadius: '8px'
              }}>
                🛡️ No security flags triggered. Clean session verified.
              </div>
            ) : (
              proctoringLogs.map((log, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.75rem',
                  padding: '0.4rem 0.6rem',
                  background: log.event.toLowerCase().includes('violation') || log.event.toLowerCase().includes('tab') || log.event.toLowerCase().includes('denied') 
                    ? 'rgba(239, 68, 68, 0.05)' 
                    : 'rgba(255,255,255,0.02)',
                  borderLeft: log.event.toLowerCase().includes('violation') || log.event.toLowerCase().includes('tab') || log.event.toLowerCase().includes('denied')
                    ? '3px solid #f87171' 
                    : '3px solid hsl(var(--border-color))',
                  borderRadius: '4px'
                }}>
                  <span style={{ 
                    color: log.event.toLowerCase().includes('violation') || log.event.toLowerCase().includes('tab') || log.event.toLowerCase().includes('denied')
                      ? '#f87171' 
                      : 'hsl(var(--text-secondary))' 
                  }}>
                    {log.event}
                  </span>
                  <span style={{ color: 'hsl(var(--text-muted))' }}>{log.time}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Transcript Analysis */}
      <div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Transcript & Detailed Critique</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {history.map((qa, idx) => (
            <div key={idx} className="qa-card glass-panel">
              <div className="qa-question">
                {isCheated ? 'Proctoring alert:' : `Q${idx + 1}:`} {qa.question}
              </div>
              
              <div className="qa-answer-block">
                <h5>{isCheated ? 'Activity status' : 'Your Answer'}</h5>
                <p style={{ fontSize: '0.9rem', marginTop: '0.25rem', whiteSpace: 'pre-line' }}>{qa.answer}</p>
              </div>

              <div className="qa-feedback-block">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: isCheated ? '#f87171' : '#10b981' }}>Assessment</span>
                  <span className={`eval-tag ${qa.score >= 8 ? 'high' : qa.score >= 6 ? 'medium' : 'low'}`}>
                    Score: {qa.score}/10
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>{qa.feedback}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dynamic Job Recommendations Engine */}
      {!isCheated && (
        <div className="widget-card glass-panel" style={{ marginTop: '2rem', borderTop: '4px solid #10b981', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h4 className="report-section-title" style={{ borderColor: '#10b981', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span>💼</span> AI Placement Job Recommendations
          </h4>
          <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '0.25rem 0 0.5rem 0' }}>
            Based on your skills ({resumeData.skills.slice(0, 5).join(', ')}) and technical interview score ({report.technicalScore}/100), we recommend applying to these suitable job openings:
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            {[
              { role: `${role} (Associate)`, company: 'Accenture', location: 'Bengaluru / Hybrid', match: Math.min(100, Math.round(report.technicalScore * 0.95 + 5)), salary: '₹6.5 - 8.5 LPA' },
              { role: `Junior Software Developer`, company: 'Wipro', location: 'Hyderabad / Remote', match: Math.min(100, Math.round(report.technicalScore * 0.90 + 3)), salary: '₹5.0 - 7.0 LPA' },
              { role: `Graduate Engineering Trainee`, company: 'TCS', location: 'Pune / Office', match: Math.min(100, Math.round(report.technicalScore * 0.85 + 2)), salary: '₹4.5 - 6.2 LPA' }
            ].map((job, idx) => (
              <div key={idx} className="glass-panel glow-hover" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(255,255,255,0.01)', border: '1px solid hsl(var(--border-color))', borderRadius: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h5 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'white' }}>{job.role}</h5>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{job.company} • {job.location}</span>
                  </div>
                  <span style={{
                    fontSize: '0.7rem',
                    padding: '0.15rem 0.4rem',
                    background: job.match >= 80 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                    color: job.match >= 80 ? '#34d399' : '#fbbf24',
                    border: `1px solid ${job.match >= 80 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
                    borderRadius: '4px',
                    fontWeight: 700
                  }}>
                    {job.match}% Match
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', marginTop: '0.25rem', borderTop: '1px solid rgba(255,255,255,0.02)', paddingTop: '0.4rem' }}>
                  <span style={{ fontWeight: 650, color: '#34d399' }}>{job.salary}</span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => alert(`Redirecting to ${job.company} recruitment gateway... Application credentials synced!`)}
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.65rem', borderRadius: '4px' }}
                  >
                    Quick Apply
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MockMate Site Platform Review Feedback Sheet */}
      <div className="widget-card glass-panel" style={{ marginTop: '2rem', borderTop: '4px solid hsl(var(--primary))' }}>
        <h4 className="report-section-title">Help Us Improve MockMate</h4>
        <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '0.25rem 0 1rem 0' }}>
          Please take a moment to rate your overall experience with our AI Interview Platform!
        </p>

        {feedbackSubmitted ? (
          <div style={{
            textAlign: 'center',
            padding: '2rem',
            background: 'rgba(16, 185, 129, 0.05)',
            border: '1px solid rgba(16, 185, 129, 0.15)',
            borderRadius: '8px',
            color: '#34d399',
            fontSize: '0.9rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <CheckCircle size={32} />
            <h4 style={{ fontWeight: 700 }}>Thank you for your valuable feedback!</h4>
            <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
              Your rating of {rating}/5 stars has been saved. We will use this to improve our interviewer prompts and IDE runtime simulators.
            </p>
          </div>
        ) : (
          <form onSubmit={handleFeedbackSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Rate your experience:</span>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    style={{
                      cursor: 'pointer',
                      fontSize: '1.75rem',
                      color: (hoverRating || rating) >= star ? '#fbbf24' : '#1f2937',
                      transition: 'color 0.15s ease-in-out',
                      userSelect: 'none'
                    }}
                  >
                    ★
                  </span>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Review Comments / Bug Reports / Feature Requests</label>
              <textarea
                className="textarea-custom"
                placeholder="What did you like? What can we improve? (e.g. custom coding languages, more granular grammar metrics, actual email dispatchers)..."
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                style={{ minHeight: '80px' }}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: 'fit-content', padding: '0.6rem 1.5rem' }}>
              Submit Platform Review
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
export default ReportDashboard;
