import React, { useState } from 'react';
import { Sparkles, Play, Terminal, Video, Brain, ChevronRight, X, Volume2 } from 'lucide-react';

interface LandingPageProps {
  onStartInterview: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartInterview
}) => {
  const [showDemoModal, setShowDemoModal] = useState(false);

  // Features description
  const features = [
    {
      icon: <Brain size={24} style={{ color: '#8b5cf6' }} />,
      title: 'Adaptive ATS Resume Scanner',
      description: 'Upload your resume to automatically parse skills, projects, and calculate your target course ATS compatibility score (e.g. 92%).'
    },
    {
      icon: <Video size={24} style={{ color: '#3b82f6' }} />,
      title: 'Nova AI Interview Room',
      description: 'Engage with our senior technical avatar interviewer. Dynamically adjusts question difficulty based on resume context.'
    },
    {
      icon: <Volume2 size={24} style={{ color: '#10b981' }} />,
      title: 'Live Voice & Coach HUD',
      description: 'Real-time analysis of eye contact gaze, speaking pace, filler words frequency, and technical communication depth.'
    },
    {
      icon: <Terminal size={24} style={{ color: '#ec4899' }} />,
      title: 'LeetCode Code Playground',
      description: 'Write, compile, and run code. Gemini automatically reviews time/space complexities and suggests optimized applications.'
    }
  ];

  return (
    <div style={{
      width: '100%',
      minHeight: '100vh',
      background: '#030712',
      color: '#ffffff',
      fontFamily: "'Inter', sans-serif",
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background Gradient Orbs */}
      <div style={{
        position: 'absolute',
        top: '-10%',
        left: '-10%',
        width: '40%',
        height: '40%',
        background: 'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
        filter: 'blur(80px)',
        pointerEvents: 'none',
        zIndex: 0
      }}></div>
      <div style={{
        position: 'absolute',
        bottom: '10%',
        right: '-10%',
        width: '50%',
        height: '50%',
        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, transparent 70%)',
        filter: 'blur(100px)',
        pointerEvents: 'none',
        zIndex: 0
      }}></div>

      {/* Hero Section Container */}
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '5rem 2rem 3rem 2rem',
        display: 'grid',
        gridTemplateColumns: '1.2fr 0.8fr',
        gap: '4rem',
        alignItems: 'center',
        position: 'relative',
        zIndex: 1
      }}>
        {/* Left Side: CTAs and Title */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{
            background: 'rgba(139, 92, 246, 0.1)',
            border: '1px solid rgba(139, 92, 246, 0.25)',
            color: '#a78bfa',
            padding: '0.4rem 1rem',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: 600,
            width: 'fit-content',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            animation: 'pulse 3s infinite'
          }}>
            <Sparkles size={14} /> Next-Gen AI Technical Evaluator
          </div>

          <h1 style={{
            fontSize: '3.75rem',
            fontWeight: 900,
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
            margin: 0
          }}>
            Crack Your Next <br />
            <span className="text-gradient">Technical Interview</span> <br />
            with Nova AI
          </h1>

          <p style={{
            fontSize: '1.1rem',
            color: '#9ca3af',
            lineHeight: 1.6,
            maxWidth: '540px',
            margin: 0
          }}>
            MockMate is a startup-grade mock interviewer that scans your resume, detects your course specialization, maps targeted weak areas, and coaches you live.
          </p>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button
              onClick={onStartInterview}
              className="btn btn-primary"
              style={{
                padding: '0.85rem 1.75rem',
                fontSize: '0.95rem',
                borderRadius: '8px',
                fontWeight: 650,
                boxShadow: '0 0 20px rgba(139, 92, 246, 0.3)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              Start Interview <ChevronRight size={18} />
            </button>
            <button
              onClick={() => setShowDemoModal(true)}
              className="btn btn-secondary"
              style={{
                padding: '0.85rem 1.75rem',
                fontSize: '0.95rem',
                borderRadius: '8px',
                fontWeight: 650,
                background: 'rgba(255, 255, 255, 0.02)',
                borderColor: 'rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <Play size={16} fill="white" /> Watch Live Demo
            </button>
          </div>
        </div>

        {/* Right Side: Breathing Avatar Illustration */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          position: 'relative'
        }}>
          {/* Outer glowing ring */}
          <div style={{
            position: 'absolute',
            width: '320px',
            height: '320px',
            borderRadius: '50%',
            border: '2px dashed rgba(139, 92, 246, 0.2)',
            animation: 'spin 40s linear infinite'
          }}></div>

          {/* AI Avatar Glass Card */}
          <div className="glass-panel" style={{
            width: '280px',
            height: '280px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(17, 24, 39, 0.8) 0%, rgba(3, 7, 18, 0.9) 100%)',
            border: '2px solid rgba(139, 92, 246, 0.3)',
            boxShadow: '0 0 40px rgba(139, 92, 246, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '1rem',
            animation: 'float 6s ease-in-out infinite'
          }}>
            {/* Robot Head Emoji Graphic */}
            <div style={{
              fontSize: '5rem',
              filter: 'drop-shadow(0 0 15px rgba(59, 130, 246, 0.5))',
              animation: 'pulse 4s infinite'
            }}>
              🤖
            </div>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse 1.5s infinite' }}></span>
                NOVA AI ONLINE
              </span>
              <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0.25rem 0 0 0' }}>Senior Technical Lead</h4>
            </div>
          </div>
        </div>
      </div>

      {/* Features Cards Grid */}
      <div style={{
        maxWidth: '1280px',
        margin: '3rem auto 5rem auto',
        padding: '0 2rem',
        position: 'relative',
        zIndex: 1
      }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, textAlign: 'center', marginBottom: '3rem' }}>
          Platform Power Capabilities
        </h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1.5rem'
        }}>
          {features.map((item, idx) => (
            <div
              key={idx}
              className="glass-panel glow-hover"
              style={{
                padding: '2rem 1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                background: '#111827',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                transition: 'all 0.3s ease'
              }}
            >
              <div style={{
                background: 'rgba(255, 255, 255, 0.02)',
                padding: '0.75rem',
                borderRadius: '8px',
                width: 'fit-content'
              }}>
                {item.icon}
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{item.title}</h3>
              <p style={{ fontSize: '0.85rem', color: '#9ca3af', lineHeight: 1.5, margin: 0 }}>{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Simulated WATCH LIVE DEMO Modal */}
      {showDemoModal && (
        <div className="modal-overlay" style={{ background: 'rgba(3, 7, 18, 0.95)' }}>
          <div className="modal-content glass-panel" style={{
            maxWidth: '1000px',
            width: '90%',
            padding: 0,
            border: '1px solid rgba(139, 92, 246, 0.4)',
            boxShadow: '0 0 50px rgba(139, 92, 246, 0.25)',
            borderRadius: '16px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.5rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#0b0f19'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: '#ef4444'
                }}></div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  🤖 Nova AI Interview Room — <span style={{ color: '#a78bfa' }}>Live Simulation Demo</span>
                </h3>
              </div>
              <button
                onClick={() => setShowDemoModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#9ca3af',
                  cursor: 'pointer'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Workspace Simulation */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1.2fr 0.8fr',
              height: '500px',
              background: '#030712'
            }}>
              {/* Left Side: Mock Interviewer & Question Area */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                borderRight: '1px solid rgba(255, 255, 255, 0.08)'
              }}>
                {/* Nova Avatar feed container */}
                <div style={{
                  height: '240px',
                  background: 'radial-gradient(circle, #1e1b4b 0%, #030712 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  position: 'relative',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
                }}>
                  <div style={{ fontSize: '4.5rem', animation: 'float 4s ease-in-out infinite' }}>🤖</div>
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '15px',
                    fontSize: '0.75rem',
                    background: 'rgba(0, 0, 0, 0.6)',
                    padding: '0.2rem 0.5rem',
                    borderRadius: '4px',
                    border: '1px solid rgba(255, 255, 255, 0.1)'
                  }}>
                    🎤 Nova AI (Senior Lead)
                  </div>
                  <div style={{
                    position: 'absolute',
                    top: '15px',
                    right: '15px',
                    fontSize: '0.75rem',
                    color: '#ef4444',
                    fontWeight: 700,
                    background: 'rgba(239, 68, 68, 0.1)',
                    padding: '0.25rem 0.6rem',
                    borderRadius: '4px'
                  }}>
                    Time Left: 42s
                  </div>
                </div>

                {/* Question and Waveforms */}
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', flexGrow: 1 }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: '#8b5cf6', fontWeight: 700 }}>QUESTION 3 OF 10</span>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0.25rem 0 0 0' }}>
                      Explain the primary structural differences between a Process and a Thread in modern OS architecture.
                    </h4>
                  </div>

                  <div style={{
                    marginTop: 'auto',
                    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                    paddingTop: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse 1.5s infinite' }}></span>
                        Listening Answer Stream...
                      </span>
                    </div>

                    {/* Live Waveform Indicator bars */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      height: '32px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      padding: '0 0.75rem',
                      borderRadius: '6px'
                    }}>
                      {[15, 24, 18, 28, 12, 22, 16, 26, 20, 14, 25, 17, 23, 19, 15, 22, 12, 28].map((val, idx) => (
                        <div
                          key={idx}
                          style={{
                            width: '4px',
                            height: `${val}px`,
                            background: '#10b981',
                            borderRadius: '2px',
                            animation: `pulse 1.5s infinite ${idx * 0.08}s`
                          }}
                        ></div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side: Coach Real-time HUD */}
              <div style={{
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
                background: '#0b0f19'
              }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', color: '#9ca3af', letterSpacing: '0.05em', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
                  Coach Real-Time HUD
                </h3>

                {/* Progress bars */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: '#9ca3af' }}>Technical Depth</span>
                      <span style={{ fontWeight: 700, color: '#3b82f6' }}>89%</span>
                    </div>
                    <div style={{ height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px' }}>
                      <div style={{ height: '100%', background: '#3b82f6', width: '89%' }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: '#9ca3af' }}>Communication Score</span>
                      <span style={{ fontWeight: 700, color: '#8b5cf6' }}>78%</span>
                    </div>
                    <div style={{ height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px' }}>
                      <div style={{ height: '100%', background: '#8b5cf6', width: '78%' }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: '#9ca3af' }}>Eye Contact Compliance</span>
                      <span style={{ fontWeight: 700, color: '#10b981' }}>82%</span>
                    </div>
                    <div style={{ height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px' }}>
                      <div style={{ height: '100%', background: '#10b981', width: '82%' }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: '#9ca3af' }}>Confidence Indicator</span>
                      <span style={{ fontWeight: 700, color: '#fbbf24' }}>85%</span>
                    </div>
                    <div style={{ height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px' }}>
                      <div style={{ height: '100%', background: '#fbbf24', width: '85%' }}></div>
                    </div>
                  </div>
                </div>

                <div style={{
                  marginTop: 'auto',
                  background: 'rgba(139, 92, 246, 0.05)',
                  border: '1px solid rgba(139, 92, 246, 0.15)',
                  padding: '0.85rem',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  color: '#a78bfa',
                  lineHeight: 1.4
                }}>
                  💡 <strong>Coach Advice:</strong> Gaze is stable. Good speed of response. Explain the difference between shared memory spaces vs virtual addressing pointers.
                </div>
              </div>
            </div>

            {/* Modal Footer Controls */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem',
              padding: '1rem 1.5rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#0b0f19'
            }}>
              <button
                className="btn btn-secondary"
                onClick={() => setShowDemoModal(false)}
              >
                Close Demo Preview
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setShowDemoModal(false);
                  onStartInterview();
                }}
              >
                Start Technical Interview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
