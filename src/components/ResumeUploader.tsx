import React, { useState } from 'react';
import { UploadCloud, BookOpen, Settings, AlertCircle, Sparkles, Award } from 'lucide-react';
import { GeminiService } from '../services/gemini';
import type { ATSResult } from '../services/gemini';

interface ResumeUploaderProps {
  onUploadComplete: (resumeText: string, role: string, company: string, course: string) => void;
  isDemoMode: boolean;
  apiKey: string;
}

const PRESET_RESUMES: Record<string, { role: string; text: string }> = {
  software: {
    role: 'Software Developer',
    text: `JOHN DOE - SOFTWARE DEVELOPER
Skills: JavaScript, TypeScript, React.js, Redux, Node.js, Express, MongoDB, SQL, Python, DSA, Git.
Experience:
- Frontend Engineer Intern at Tech Corp (6 Months): Built responsive UI interfaces using React, reduced page load times by 25%.
- Academic Projects: E-commerce shopping cart API with Node and Express. Structured databases using PostgreSQL.
Education: B.Tech in Computer Science, State Tech University (Class of 2025).`
  },
  data: {
    role: 'Data Analyst',
    text: `JANE SMITH - DATA ANALYST
Skills: Python, SQL, PostgreSQL, Tableau, Power BI, Excel, Pandas, NumPy, Statistics, Data Modeling.
Experience:
- Data Analyst Trainee at FinTech Solutions: Created interactive dashboards for financial analytics, saving 15 hours of manual reporting per week.
- Project: Predictive modeling on housing prices using Python and scikit-learn.
Education: B.S. in Applied Statistics, National University.`
  }
};

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({
  onUploadComplete,
  isDemoMode,
  apiKey
}) => {
  const [resumeText, setResumeText] = useState('');
  const [role, setRole] = useState('Software Developer');
  const [company, setCompany] = useState('Generic');
  const [course, setCourse] = useState('B.Tech CSE');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');

  // ATS Scanner state
  const [atsResult, setAtsResult] = useState<ATSResult | null>(null);
  const [isAtsScanning, setIsAtsScanning] = useState(false);

  // Handle Drag Over
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      await processUploadedFile(file);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      await processUploadedFile(file);
    }
  };

  const processUploadedFile = async (file: File) => {
    setFileName(file.name);
    setError('');

    // If text file
    if (file.type === "text/plain" || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setResumeText(e.target.result as string);
        }
      };
      reader.readAsText(file);
    } else {
      const simulatedText = `Simulated Resume Data from ${file.name}.\n` +
        `Skills: React, Node, Web API, Database Engineering, Algorithms.\n` +
        `Target role is configured below.`;
      setResumeText(simulatedText);
    }
  };

  const handlePresetSelect = (presetKey: 'software' | 'data') => {
    const preset = PRESET_RESUMES[presetKey];
    setResumeText(preset.text);
    setRole(preset.role);
  };

  const handleATSCheck = async () => {
    if (!resumeText.trim()) {
      setError('Please upload a resume or paste your resume text to analyze ATS.');
      return;
    }
    setIsAtsScanning(true);
    setError('');
    try {
      const res = await GeminiService.analyzeATS(resumeText, role, apiKey, githubUrl, linkedinUrl, course);
      setAtsResult(res);
      
      // Auto-detect course when scanning ATS
      const parsedData = await GeminiService.parseResume(resumeText, apiKey);
      if (parsedData.detectedCourse) {
        setCourse(parsedData.detectedCourse);
      }
    } catch (err: any) {
      setError('Failed to analyze resume. Please verify your connection and try again.');
    } finally {
      setIsAtsScanning(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeText.trim()) {
      setError('Please upload a resume or paste your resume text to get started.');
      return;
    }
    onUploadComplete(resumeText, role, company, course);
  };

  return (
    <div className="setup-page">
      {/* Left Column: Intro text OR ATS Scorecard Dashboard overlay */}
      {atsResult ? (
        <div className="setup-intro glass-panel" style={{ padding: '2rem', borderTop: '4px solid hsl(var(--primary))', display: 'flex', flexDirection: 'column', gap: '1.25rem', height: 'fit-content' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award className="text-gradient" size={24} />
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>ATS Optimization Score</h2>
            </div>
            <button 
              type="button" 
              className="btn btn-secondary" 
              style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem' }} 
              onClick={() => setAtsResult(null)}
            >
              Reset Scan
            </button>
          </div>
          
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', margin: '0.5rem 0' }}>
            <div className="circle-score-wrapper" style={{ 
              width: '100px', 
              height: '100px', 
              border: '5px solid rgba(255,255,255,0.03)',
              background: atsResult.score >= 80 
                ? 'radial-gradient(circle, rgba(16, 185, 129, 0.15) 0%, transparent 80%)'
                : atsResult.score >= 60
                ? 'radial-gradient(circle, rgba(245, 158, 11, 0.15) 0%, transparent 80%)'
                : 'radial-gradient(circle, rgba(239, 68, 68, 0.15) 0%, transparent 80%)'
            }}>
              <span style={{ 
                fontSize: '2rem', 
                fontWeight: 800, 
                color: atsResult.score >= 80 ? '#34d399' : atsResult.score >= 60 ? '#fbbf24' : '#f87171' 
              }}>
                {atsResult.score}%
              </span>
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>ATS Compatibility Index</h3>
              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', marginTop: '0.25rem', lineHeight: 1.4 }}>
                {atsResult.score >= 80 
                  ? 'Highly compatible with recruiter search parameters! Excellent resume framing.' 
                  : atsResult.score >= 60
                  ? 'Moderate parsing compatibility. Add the missing key phrases below to improve shortlisting odds.'
                  : 'Critical warnings. Recruiter ATS systems may filter this layout out. Please revise.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h4 style={{ fontSize: '0.85rem', fontWeight: 700 }}>Missing Keywords:</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {atsResult.missingKeywords.map((kw, idx) => (
                <span key={idx} style={{
                  fontSize: '0.7rem',
                  padding: '0.2rem 0.5rem',
                  background: 'rgba(239, 68, 68, 0.1)',
                  color: '#f87171',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '4px',
                  fontWeight: 600
                }}>
                  +{kw}
                </span>
              ))}
            </div>

            <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: '0.5rem' }}>ATS Rewrite Recommendations:</h4>
            <ul style={{ paddingLeft: '1.2rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
              {atsResult.rewriteSuggestions.map((sug, idx) => (
                <li key={idx}>{sug}</li>
              ))}
            </ul>

            {atsResult.githubSuggestions && atsResult.githubSuggestions.length > 0 && (
              <>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: '0.75rem', color: '#a78bfa', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <span>🔗</span> GitHub Portfolio suggestions:
                </h4>
                <ul style={{ paddingLeft: '1.2rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
                  {atsResult.githubSuggestions.map((sug, idx) => (
                    <li key={idx}>{sug}</li>
                  ))}
                </ul>
              </>
            )}

            {atsResult.linkedinSuggestions && atsResult.linkedinSuggestions.length > 0 && (
              <>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: '0.75rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <span>💼</span> LinkedIn Profile suggestions:
                </h4>
                <ul style={{ paddingLeft: '1.2rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
                  {atsResult.linkedinSuggestions.map((sug, idx) => (
                    <li key={idx}>{sug}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="setup-intro">
          <h1 className="intro-title">
            Ace Your Next <br />
            <span className="text-gradient">AI Mock Interview</span>
          </h1>
          <p className="intro-desc">
            Upload your resume, select your target role and company. Our adaptive AI system 
            analyzes your background to design a highly personalized, custom-tailored interview 
            that reacts dynamically to your answers.
          </p>

          <div className="features-list">
            <div className="feature-item">
              <div className="feature-icon-wrapper">
                <Settings size={18} />
              </div>
              <div className="feature-text">
                <h4>Adaptive Question Engine</h4>
                <p>Questions scale up or down dynamically depending on the depth of your answers.</p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon-wrapper">
                <UploadCloud size={18} />
              </div>
              <div className="feature-text">
                <h4>Resume-Tailored Evaluation</h4>
                <p>No generic bots. Questions are contextualized around your projects, skills, and school/work.</p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon-wrapper">
                <BookOpen size={18} />
              </div>
              <div className="feature-text">
                <h4>Interactive Sandbox</h4>
                <p>Simulates real tech round interviews, including terminal responses and voice speech synthesis.</p>
              </div>
            </div>
          </div>

          {isDemoMode && (
            <div 
              style={{ 
                display: 'flex', 
                gap: '0.75rem', 
                padding: '1rem', 
                background: 'rgba(245, 158, 11, 0.1)', 
                border: '1px solid rgba(245, 158, 11, 0.2)', 
                borderRadius: '8px',
                fontSize: '0.85rem',
                color: '#fbbf24',
                alignItems: 'flex-start',
                marginTop: '1rem'
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Currently in Demo Mode:</strong> You haven't configured a Gemini API Key yet. The app will conduct the interview using dynamic, structured preset questions. Enter an API key in the navbar for a fully live AI interviewer!
              </div>
            </div>
          )}
        </div>
      )}

      {/* Right Column: Configurations and uploads */}
      <form className="upload-panel glass-panel glow-hover" onSubmit={handleSubmit}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem' }}>Configure Interview</h3>
        
        {/* Presets Bar */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <button 
            type="button" 
            className="btn btn-secondary" 
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', flexGrow: 1 }}
            onClick={() => handlePresetSelect('software')}
          >
            💻 Load Dev Resume Preset
          </button>
          <button 
            type="button" 
            className="btn btn-secondary" 
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', flexGrow: 1 }}
            onClick={() => handlePresetSelect('data')}
          >
            📊 Load Analyst Resume Preset
          </button>
        </div>

        {/* Drag Drop File Zone */}
        <div
          className={`dropzone ${dragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
        >
          <UploadCloud size={36} className="text-gradient" />
          <div>
            <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>
              {fileName ? `Loaded: ${fileName}` : 'Drag & Drop Resume (PDF or TXT)'}
            </p>
            <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem' }}>
              Or click to browse files locally
            </p>
          </div>
          <input
            type="file"
            onChange={handleFileChange}
            accept=".txt,.pdf"
            style={{ display: 'none' }}
            id="file-upload-input"
          />
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
            onClick={() => document.getElementById('file-upload-input')?.click()}
          >
            Browse Files
          </button>
        </div>

        {/* Text Copy Paste Fallback */}
        <div className="form-group">
          <label className="form-label">Or Paste Resume Content / Projects & Skills</label>
          <textarea
            className="textarea-custom"
            placeholder="Paste raw text from your resume here... E.g. Skills, Experience, Education."
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
          />
        </div>

        {/* GitHub & LinkedIn Profile Audit inputs */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.75rem', marginBottom: '0.75rem' }}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', gap: '0.25rem' }}>
              <span>🔗</span> GitHub Profile URL (Optional)
            </label>
            <input
              type="text"
              className="input-text"
              placeholder="e.g. github.com/username"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              style={{ width: '100%', height: '38px', padding: '0.5rem', background: '#0a0e17', border: '1px solid hsl(var(--border-color))', borderRadius: '4px', color: 'white' }}
            />
          </div>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', gap: '0.25rem' }}>
              <span>💼</span> LinkedIn Profile URL (Optional)
            </label>
            <input
              type="text"
              className="input-text"
              placeholder="e.g. linkedin.com/in/username"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              style={{ width: '100%', height: '38px', padding: '0.5rem', background: '#0a0e17', border: '1px solid hsl(var(--border-color))', borderRadius: '4px', color: 'white' }}
            />
          </div>
        </div>

        {/* Target role and company */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', width: '100%' }}>
          <div className="form-group">
            <label className="form-label">Target Role</label>
            <select className="select-custom" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="Software Developer">Software Developer</option>
              <option value="Frontend Engineer">Frontend Engineer</option>
              <option value="Backend Engineer">Backend Engineer</option>
              <option value="Data Analyst">Data Analyst</option>
              <option value="Product Manager">Product Manager</option>
              <option value="HR Recruiter Round">HR Recruiter Round</option>
              <option value="General Technical Candidate">General Candidate</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Target Course / Field</label>
            <select className="select-custom" value={course} onChange={(e) => setCourse(e.target.value)}>
              <optgroup label="💻 Engineering & Technology">
                <option value="B.Tech CSE">B.Tech CSE</option>
                <option value="B.Tech AI & Data Science">B.Tech AI & Data Science</option>
                <option value="B.Tech IT">B.Tech IT</option>
                <option value="B.Tech Cyber Security">B.Tech Cyber Security</option>
                <option value="B.Tech Mechanical">B.Tech Mechanical</option>
                <option value="B.Tech Civil">B.Tech Civil</option>
                <option value="B.Tech Electrical">B.Tech Electrical</option>
                <option value="M.Tech">M.Tech</option>
                <option value="Diploma Engineering Programs">Diploma Engineering Programs</option>
              </optgroup>
              <optgroup label="🖥 Computer & IT">
                <option value="BCA">BCA</option>
                <option value="MCA">MCA</option>
                <option value="Data Science">Data Science</option>
                <option value="AI & ML">AI & ML</option>
                <option value="Cyber Security Programs">Cyber Security Programs</option>
              </optgroup>
              <optgroup label="💼 Management & Commerce">
                <option value="BBA">BBA</option>
                <option value="MBA">MBA</option>
                <option value="B.Com">B.Com</option>
                <option value="Integrated BBA + MBA">Integrated BBA + MBA</option>
                <option value="Business Administration Programs">Business Administration Programs</option>
              </optgroup>
              <optgroup label="🏥 Medical & Health Sciences">
                <option value="MBBS">MBBS</option>
                <option value="BAMS">BAMS</option>
                <option value="BHMS">BHMS</option>
                <option value="BDS">BDS</option>
                <option value="Nursing">Nursing</option>
                <option value="Physiotherapy">Physiotherapy</option>
                <option value="Paramedical Courses">Paramedical Courses</option>
              </optgroup>
              <optgroup label="💊 Pharmacy">
                <option value="D.Pharm">D.Pharm</option>
                <option value="B.Pharm">B.Pharm</option>
                <option value="M.Pharm">M.Pharm</option>
                <option value="Pharm.D">Pharm.D</option>
              </optgroup>
              <optgroup label="⚖ Law">
                <option value="BA LLB">BA LLB</option>
                <option value="BBA LLB">BBA LLB</option>
                <option value="LLB">LLB</option>
                <option value="LLM">LLM</option>
              </optgroup>
              <optgroup label="🎨 Design & Creative Fields">
                <option value="Fashion Design">Fashion Design</option>
                <option value="Product Design">Product Design</option>
                <option value="Communication Design">Communication Design</option>
                <option value="Interior & Furniture Design">Interior & Furniture Design</option>
                <option value="UX/UI Design">UX/UI Design</option>
                <option value="M.Des">M.Des</option>
              </optgroup>
              <optgroup label="✈ Aviation & Hospitality">
                <option value="Aviation Management">Aviation Management</option>
                <option value="Hotel Management">Hotel Management</option>
                <option value="Catering Technology">Catering Technology</option>
                <option value="Tourism Programs">Tourism Programs</option>
              </optgroup>
              <optgroup label="🔬 Science & Research">
                <option value="B.Sc">B.Sc</option>
                <option value="M.Sc">M.Sc</option>
                <option value="Applied Mathematics">Applied Mathematics</option>
                <option value="Biotechnology">Biotechnology</option>
                <option value="Microbiology">Microbiology</option>
                <option value="PhD Programs">PhD Programs</option>
              </optgroup>
              <optgroup label="🎭 Arts, Humanities & Media">
                <option value="BA">BA</option>
                <option value="Journalism">Journalism</option>
                <option value="Mass Communication">Mass Communication</option>
                <option value="Performing Arts">Performing Arts</option>
                <option value="Social Sciences">Social Sciences</option>
              </optgroup>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Interview Mode / Company</label>
            <select className="select-custom" value={company} onChange={(e) => setCompany(e.target.value)}>
              <option value="Generic">Standard Technical Round</option>
              <option value="Google">Google Mode (DSA & Scale)</option>
              <option value="Amazon">Amazon Mode (Leadership & Behaviors)</option>
              <option value="TCS">TCS Mode (Aptitude & OOPs)</option>
              <option value="Infosys">Infosys Mode (OOPs & DBMS)</option>
              <option value="Wipro">Wipro Mode (API & Foundations)</option>
              <option value="Accenture">Accenture Mode (Design & Logic)</option>
            </select>
          </div>
        </div>

        {error && (
          <p style={{ color: 'hsl(var(--error))', fontSize: '0.8rem', display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
            <AlertCircle size={14} /> {error}
          </p>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', width: '100%', marginTop: '0.5rem' }}>
          <button 
            type="button" 
            className="btn btn-secondary" 
            style={{ flexGrow: 1 }}
            onClick={handleATSCheck}
            disabled={isAtsScanning || !resumeText.trim()}
          >
            {isAtsScanning ? (
              <>
                <Sparkles size={14} className="text-gradient" style={{ animation: 'spin 2s linear infinite', marginRight: '4px' }} />
                Scanning...
              </>
            ) : (
              '📊 Scan ATS Score'
            )}
          </button>
          <button type="submit" className="btn btn-primary" style={{ flexGrow: 1.5 }}>
            🚀 Launch Interview
          </button>
        </div>
      </form>
    </div>
  );
};
export default ResumeUploader;
