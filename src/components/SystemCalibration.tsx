import React, { useState, useEffect, useRef } from 'react';
import { Camera, Mic, ShieldCheck, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';

interface SystemCalibrationProps {
  role: string;
  company: string;
  onComplete: () => void;
}

export const SystemCalibration: React.FC<SystemCalibrationProps> = ({
  role,
  company,
  onComplete
}) => {
  const [cameraStatus, setCameraStatus] = useState<'checking' | 'ready' | 'failed'>('checking');
  const [micStatus, setMicStatus] = useState<'checking' | 'ready' | 'failed'>('checking');
  const [gazeStatus, setGazeStatus] = useState<'pending' | 'calibrating' | 'calibrated'>('pending');
  const [calibrationCountdown, setCalibrationCountdown] = useState(3);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Initialize webcam and check micro-phone
  useEffect(() => {
    const initHardware = async () => {
      try {
        // Request both audio and video
        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 320, height: 240 },
          audio: true 
        });
        setStream(mediaStream);
        
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setCameraStatus('ready');
        setMicStatus('ready');
      } catch (err) {
        console.error('Failed to get camera/mic stream', err);
        setCameraStatus('failed');
        setMicStatus('failed');
      }
    };

    initHardware();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Face mesh outline drawing loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrameId: number;
    let angle = 0;

    const drawCalibrationOverlay = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      angle += 0.05;

      // Draw webcam feed if available
      if (cameraStatus === 'ready' && videoRef.current && videoRef.current.readyState >= 2) {
        ctx.save();
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      } else {
        // Fallback placeholder
        ctx.fillStyle = '#06070a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Draw face boundary outline ellipse
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const rx = 65;
      const ry = 85;

      ctx.strokeStyle = gazeStatus === 'calibrated' 
        ? '#10b981' 
        : gazeStatus === 'calibrating' 
        ? 'hsl(var(--primary))' 
        : 'rgba(255, 255, 255, 0.2)';
      
      ctx.lineWidth = 3;
      ctx.setLineDash(gazeStatus === 'calibrating' ? [5, 5] : []);
      
      // Ellipse path
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw scanner line running vertically inside ellipse if calibrating
      if (gazeStatus === 'calibrating') {
        const scanY = cy + Math.sin(angle * 2) * ry;
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        // Calculate chord length for ellipse at scanY
        const dy = scanY - cy;
        const chordX = rx * Math.sqrt(1 - (dy * dy) / (ry * ry));
        ctx.moveTo(cx - chordX, scanY);
        ctx.lineTo(cx + chordX, scanY);
        ctx.stroke();

        // Pulsing glow text
        ctx.fillStyle = '#c084fc';
        ctx.font = '10px var(--font-sans)';
        ctx.textAlign = 'center';
        ctx.fillText('KEEP EYES ALIGNED', cx, cy + ry + 20);
      } else if (gazeStatus === 'calibrated') {
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 11px var(--font-sans)';
        ctx.textAlign = 'center';
        ctx.fillText('CALIBRATION ALIGNED', cx, cy + ry + 20);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '10px var(--font-sans)';
        ctx.textAlign = 'center';
        ctx.fillText('POSITION FACE INSIDE ELLIPSE', cx, cy + ry + 20);
      }

      animFrameId = requestAnimationFrame(drawCalibrationOverlay);
    };

    drawCalibrationOverlay();

    return () => {
      cancelAnimationFrame(animFrameId);
    };
  }, [cameraStatus, gazeStatus]);

  // Handle calibration trigger countdown
  const startCalibration = () => {
    if (cameraStatus !== 'ready' || micStatus !== 'ready') return;
    setGazeStatus('calibrating');
    setCalibrationCountdown(3);
  };

  useEffect(() => {
    if (gazeStatus !== 'calibrating') return;

    const timer = setInterval(() => {
      setCalibrationCountdown((prev) => {
        if (prev <= 1) {
          setGazeStatus('calibrated');
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gazeStatus]);

  const handleStartInterview = () => {
    // Stop camera track in calibration before launching panel
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    onComplete();
  };

  return (
    <div style={{
      maxWidth: '850px',
      margin: '2rem auto',
      padding: '2.5rem 2rem',
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      gap: '2rem'
    }}>
      {/* Title */}
      <div style={{ textAlign: 'center' }}>
        <span style={{
          fontSize: '0.75rem',
          padding: '0.2rem 0.6rem',
          background: 'rgba(139, 92, 246, 0.1)',
          color: '#a78bfa',
          border: '1px solid rgba(139, 92, 246, 0.3)',
          borderRadius: '4px',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          Proctoring System Setup
        </span>
        <h2 className="text-gradient" style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.5rem' }}>
          Integrity & Hardware Calibration
        </h2>
        <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginTop: '0.25rem' }}>
          Calibrating hardware sensors for your <strong>{role}</strong> mock interview in <strong>{company} Mode</strong>.
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1.2fr',
        gap: '2rem',
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        {/* Left Column: Live camera view */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
          <div className="glass-panel" style={{
            position: 'relative',
            width: '320px',
            height: '240px',
            borderRadius: '12px',
            border: '2px solid hsl(var(--border-color))',
            overflow: 'hidden',
            boxShadow: '0 15px 30px rgba(0,0,0,0.4)'
          }}>
            <video ref={videoRef} style={{ display: 'none' }} playsInline muted />
            <canvas ref={canvasRef} width={320} height={240} style={{ width: '100%', height: '100%' }} />
          </div>
          
          {gazeStatus === 'calibrating' && (
            <div style={{
              fontSize: '2rem',
              fontWeight: 800,
              color: 'hsl(var(--primary))',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <span className="text-gradient" style={{ fontSize: '2.5rem' }}>{calibrationCountdown}</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'hsl(var(--text-muted))' }}>aligning sensors...</span>
            </div>
          )}
        </div>

        {/* Right Column: Hardware checklist and Calibration triggers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>System Integrity Checklist</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Camera Connection */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Camera size={16} style={{ color: cameraStatus === 'ready' ? '#10b981' : 'hsl(var(--text-muted))' }} />
                  <span>Webcam Capture Stream</span>
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 650,
                  color: cameraStatus === 'ready' ? '#34d399' : cameraStatus === 'failed' ? '#f87171' : '#fbbf24'
                }}>
                  {cameraStatus === 'ready' ? 'Connected' : cameraStatus === 'failed' ? 'Failed' : 'Detecting...'}
                </span>
              </div>

              {/* Mic Connection */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Mic size={16} style={{ color: micStatus === 'ready' ? '#10b981' : 'hsl(var(--text-muted))' }} />
                  <span>Audio Speech Feedback</span>
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 650,
                  color: micStatus === 'ready' ? '#34d399' : micStatus === 'failed' ? '#f87171' : '#fbbf24'
                }}>
                  {micStatus === 'ready' ? 'Connected' : micStatus === 'failed' ? 'Failed' : 'Detecting...'}
                </span>
              </div>

              {/* Gaze calibration */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ShieldCheck size={16} style={{ color: gazeStatus === 'calibrated' ? '#10b981' : 'hsl(var(--text-muted))' }} />
                  <span>Eye Gaze Mesh Calibration</span>
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 650,
                  color: gazeStatus === 'calibrated' ? '#34d399' : gazeStatus === 'calibrating' ? '#a78bfa' : '#f87171'
                }}>
                  {gazeStatus === 'calibrated' ? 'Calibrated' : gazeStatus === 'calibrating' ? 'Calibrating...' : 'Pending'}
                </span>
              </div>
            </div>
          </div>

          {/* Action box */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {gazeStatus !== 'calibrated' ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={startCalibration}
                disabled={cameraStatus !== 'ready' || gazeStatus === 'calibrating'}
                style={{ padding: '0.85rem', width: '100%', gap: '0.5rem' }}
              >
                <Sparkles size={16} /> {gazeStatus === 'calibrating' ? 'Sensor Alignment In Progress...' : 'Start Calibration Check'}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-success"
                onClick={handleStartInterview}
                style={{ padding: '0.85rem', width: '100%', gap: '0.5rem', animation: 'pulse 2s infinite' }}
              >
                Enter Interview Arena <ArrowRight size={16} />
              </button>
            )}

            {cameraStatus === 'failed' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  color: '#f87171',
                  display: 'flex',
                  gap: '0.5rem',
                  alignItems: 'flex-start'
                }}>
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <div>
                    <strong>Hardware Access Required:</strong> MockMate requires camera and microphone permissions to simulate eye-tracking mesh and process speech analysis. Please enable browser hardware permissions and reload.
                  </div>
                </div>
                
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setCameraStatus('ready');
                    setMicStatus('ready');
                    alert('⚠️ Demo Mode Activated: Camera and Mic checks bypassed! Virtual mesh tracking and text speech analytics will be simulated.');
                  }}
                  style={{ width: '100%', padding: '0.6rem', fontSize: '0.8rem', borderColor: 'rgba(245, 158, 11, 0.3)', color: '#fbbf24', background: 'rgba(245, 158, 11, 0.05)', fontWeight: 600 }}
                >
                  ⚡ Skip & Simulate Hardware Connection (Demo Mode)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemCalibration;
