import React, { useState } from 'react';
import { Key, Video, Eye, EyeOff } from 'lucide-react';

interface NavbarProps {
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  isLoggedIn: boolean;
  onNavigateHome: () => void;
  onNavigateLogin: () => void;
  onNavigateDashboard: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  apiKey,
  onApiKeyChange,
  isLoggedIn,
  onNavigateHome,
  onNavigateLogin,
  onNavigateDashboard,
  onLogout
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inputKey, setInputKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);

  const handleSave = () => {
    onApiKeyChange(inputKey);
    setIsModalOpen(false);
  };

  return (
    <>
      <nav className="navbar" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 2rem',
        background: 'rgba(3, 7, 18, 0.9)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        {/* Left Side: Logo & Main Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
          <div className="nav-logo" onClick={onNavigateHome} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <Video className="text-gradient" size={24} />
            <span style={{ fontWeight: 800, fontSize: '1.25rem' }}>Mock<span className="text-gradient">Mate</span></span>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <button
              onClick={onNavigateHome}
              style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: '0.85rem', fontWeight: 555, cursor: 'pointer', transition: 'color 0.2s' }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Home
            </button>
            <button
              onClick={() => {
                onNavigateHome();
                setTimeout(() => {
                  window.scrollTo({ top: 500, behavior: 'smooth' });
                }, 100);
              }}
              style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: '0.85rem', fontWeight: 555, cursor: 'pointer', transition: 'color 0.2s' }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Features
            </button>
            {isLoggedIn && (
              <button
                onClick={onNavigateDashboard}
                style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: '0.85rem', fontWeight: 555, cursor: 'pointer', transition: 'color 0.2s' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#9ca3af')}
              >
                Dashboard
              </button>
            )}
          </div>
        </div>

        {/* Right Side: API Key & Authentication Actions */}
        <div className="nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            className={`btn ${apiKey ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => {
              setInputKey(apiKey);
              setIsModalOpen(true);
            }}
            style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}
          >
            <Key size={14} />
            {apiKey ? 'API Key Configured' : 'Enter Gemini Key'}
          </button>

          {isLoggedIn ? (
            <button
              onClick={onLogout}
              className="btn btn-secondary"
              style={{
                fontSize: '0.8rem',
                padding: '0.5rem 1rem',
                borderColor: 'rgba(239, 68, 68, 0.2)',
                color: '#f87171'
              }}
            >
              Logout
            </button>
          ) : (
            <button
              onClick={onNavigateLogin}
              className="btn btn-primary"
              style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}
            >
              Login / Signup
            </button>
          )}
        </div>
      </nav>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Gemini API Configuration</h3>
            <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
              Provide your Google Gemini API Key to enable live, fully dynamic AI-driven interviews. 
              The key is saved locally in your browser's local storage and is never uploaded elsewhere.
            </p>

            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Gemini API Key</label>
              <div style={{ display: 'flex', width: '100%', position: 'relative' }}>
                <input
                  type={showKey ? 'text' : 'password'}
                  className="input-text"
                  placeholder="AIzaSy..."
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  style={{ width: '100%', paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'hsl(var(--text-muted))',
                    cursor: 'pointer'
                  }}
                >
                  {showKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSave}>
                Save Key
              </button>
            </div>
            
            <div style={{ borderTop: '1px solid hsl(var(--border-color))', paddingTop: '1rem', fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
              <strong>Don't have a key?</strong> No worries! Close this modal and proceed directly. The application will automatically enter **Demo/Mock Mode** using realistic presets!
            </div>
          </div>
        </div>
      )}
    </>
  );
};
export default Navbar;
