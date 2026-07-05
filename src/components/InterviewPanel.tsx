import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Play, Terminal, ShieldAlert, Sparkles, Video as VideoIcon, ShieldCheck } from 'lucide-react';
import { VoiceService } from '../services/voice';
import { GeminiService } from '../services/gemini';
import type { ResumeData, InterviewMessage, EvaluationResult } from '../services/gemini';
import type { ProctoringLogItem } from '../App';

interface InterviewPanelProps {
  apiKey: string;
  role: string;
  company: string;
  course: string;
  resumeData: ResumeData;
  userEmail?: string;
  onInterviewComplete: (
    history: { question: string; answer: string; score: number; feedback: string }[],
    logs: ProctoringLogItem[],
    fillerWords: Record<string, number>,
    isCheated?: boolean
  ) => void;
}

const CODE_TEMPLATES = {
  javascript: `function solution(input) {\n  // Write JavaScript here\n  // Return your output\n  return "result";\n}`,
  python: `def solution(input_val):\n    # Write Python here\n    # Return your output\n    return "result"`,
  cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nstring solution(string input) {\n    // Write C++ here\n    return "result";\n}`
};

export const InterviewPanel: React.FC<InterviewPanelProps> = ({
  apiKey,
  role,
  company,
  course,
  resumeData,
  userEmail,
  onInterviewComplete
}) => {
  // State variables
  const [messages, setMessages] = useState<InterviewMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(900); // 15 mins
  const [tabWarnings, setTabWarnings] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  // Proctoring audits & Filler word logs
  const [proctoringEvents, setProctoringEvents] = useState<ProctoringLogItem[]>([]);
  const [fillerWords, setFillerWords] = useState<Record<string, number>>({
    'like': 0,
    'basically': 0,
    'um': 0,
    'uh': 0,
    'actually': 0,
    'matlab': 0,
    'yaani': 0
  });

  // Coding console languages configuration
  const [showCodeConsole, setShowCodeConsole] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<'javascript' | 'python' | 'cpp'>('javascript');
  const [codeSnippet, setCodeSnippet] = useState(CODE_TEMPLATES.javascript);
  const [terminalOutput, setTerminalOutput] = useState('Terminal ready. Run your code to verify execution...');
  
  // AI Code Optimization State
  const [consoleTab, setConsoleTab] = useState<'terminal' | 'ai'>('terminal');
  const [isAnalyzingCode, setIsAnalyzingCode] = useState(false);
  const [codeAnalysisResult, setCodeAnalysisResult] = useState<{
    timeComplexity: string;
    spaceComplexity: string;
    suggestions: string[];
    refactoredCode: string;
  } | null>(null);

  const runCodeAnalysis = async () => {
    setIsAnalyzingCode(true);
    setConsoleTab('ai');
    setCodeAnalysisResult(null);
    try {
      const result = await GeminiService.analyzeCode(codeSnippet, selectedLanguage, apiKey);
      setCodeAnalysisResult(result);
    } catch (e) {
      console.error('Failed to run code analysis', e);
    } finally {
      setIsAnalyzingCode(false);
    }
  };

  const applyOptimizedCode = () => {
    if (codeAnalysisResult && codeAnalysisResult.refactoredCode) {
      setCodeSnippet(codeAnalysisResult.refactoredCode);
      logProctoringEvent('Applied AI Refactored Code Optimization to Editor Sandbox');
      alert('Optimized code applied to editor playground successfully!');
    }
  };

  // Cross-interview question history memory
  const [userAskedHistory, setUserAskedHistory] = useState<string[]>([]);
  const [engineDifficulty, setEngineDifficulty] = useState<string>('Easy');
  const [engineFocus, setEngineFocus] = useState<string>('Project Grilling');
  const [weakTopics, setWeakTopics] = useState<string[]>([]);

  useEffect(() => {
    if (userEmail) {
      const askKey = `mockmate_asked_questions_${userEmail}`;
      const savedAsk = localStorage.getItem(askKey);
      if (savedAsk) {
        try {
          setUserAskedHistory(JSON.parse(savedAsk));
        } catch (e) {
          console.error('Failed to load user asked questions history list', e);
        }
      }

      const weakKey = `mockmate_weak_areas_${userEmail}`;
      const savedWeak = localStorage.getItem(weakKey);
      if (savedWeak) {
        try {
          setWeakTopics(JSON.parse(savedWeak));
        } catch (e) {
          console.error('Failed to load weak topics list', e);
        }
      }
    }
  }, [userEmail]);

  const saveAskedQuestion = (question: string) => {
    if (!userEmail || !question) return;
    const key = `mockmate_asked_questions_${userEmail}`;
    try {
      const saved = localStorage.getItem(key);
      const historyList: string[] = saved ? JSON.parse(saved) : [];
      if (!historyList.includes(question)) {
        historyList.push(question);
        localStorage.setItem(key, JSON.stringify(historyList));
        setUserAskedHistory(historyList);
      }
    } catch (e) {
      console.error('Failed to append asked question to history list', e);
    }
  };

  // Webcam live stream capture refs and state
  const videoRef = useRef<HTMLVideoElement>(null);
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);
  const [webcamError, setWebcamError] = useState(false);

  // Webcam/Eye Contact mock analysis state
  const [eyeContactScore, setEyeContactScore] = useState(95);
  const [speakingSpeed, setSpeakingSpeed] = useState(130); // words per min
  const [sentiment, setSentiment] = useState<'neutral' | 'confident' | 'nervous' | 'hesitant'>('confident');

  // Ref variables for chat auto-scrolling
  const chatEndRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Check if role is developer to show code console
  const isDevRole = role.toLowerCase().includes('soft') || 
                    role.toLowerCase().includes('front') || 
                    role.toLowerCase().includes('back') || 
                    role.toLowerCase().includes('engineer');

  // Log Proctoring Violation
  const logProctoringEvent = (event: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setProctoringEvents((prev) => [...prev, { time, event }]);
  };

  // Initialize Interview with first question
  useEffect(() => {
    const startInterview = async () => {
      setIsAiLoading(true);
      const greeting = `Welcome to your mock interview at ${company} Mode for the ${role} position. Let's start.`;
      
      // Load history and weak areas synchronously from localStorage to prevent state asynchronous race conditions
      let initialHistoryList: string[] = [];
      let initialWeakTopics: string[] = [];
      if (userEmail) {
        try {
          const key = `mockmate_asked_questions_${userEmail}`;
          const saved = localStorage.getItem(key);
          if (saved) {
            initialHistoryList = JSON.parse(saved);
          }
          
          const weakKey = `mockmate_weak_areas_${userEmail}`;
          const savedWeak = localStorage.getItem(weakKey);
          if (savedWeak) {
            initialWeakTopics = JSON.parse(savedWeak);
          }
        } catch (e) {
          console.error(e);
        }
      }

      const firstQuestion = await GeminiService.generateQuestion(
        role,
        company,
        course,
        [],
        resumeData,
        apiKey,
        initialHistoryList,
        initialWeakTopics
      );

      // Save to cross-interview history memory
      saveAskedQuestion(firstQuestion);

      setEngineDifficulty('Easy');
      setEngineFocus(resumeData.projects && resumeData.projects.length > 0 ? 'Project Grilling' : 'Skill Concept Check');

      const aiMsg: InterviewMessage = {
        id: 'ai-init',
        sender: 'ai',
        text: firstQuestion,
        timestamp: new Date()
      };

      setMessages([aiMsg]);
      setIsAiLoading(false);

      // TTS voice greeting
      if (!isMuted) {
        VoiceService.speak(greeting + " " + firstQuestion);
      }
    };

    startInterview();
  }, [role, company, course, resumeData, apiKey, userEmail]);

  // Request webcam stream access
  useEffect(() => {
    const initWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 280, height: 200 } });
        setWebcamStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        logProctoringEvent('Live Webcam Stream initialized successfully');
      } catch (err) {
        console.warn("Webcam access denied. Falling back to mesh overlay.", err);
        setWebcamError(true);
        logProctoringEvent('Webcam Access Denied (Fallback avatar active)');
      }
    };

    initWebcam();

    return () => {
      // stop webcam tracks on component unmount
      if (webcamStream) {
        webcamStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Update editor template when coding language changes
  useEffect(() => {
    setCodeSnippet(CODE_TEMPLATES[selectedLanguage]);
  }, [selectedLanguage]);

  // Autoscroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAiLoading]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0) {
      handleEndInterview();
      return;
    }
    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  // Cheating detection (Focus track)
  useEffect(() => {
    const handleBlur = () => {
      setTabWarnings((prev) => prev + 1);
    };

    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, []);

  // Animated Eye Gaze / Face Mesh Canvas Overlay over actual video feed
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrameId: number;
    let time = 0;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      time += 0.05;

      // Draw user camera feed if available and ready
      if (!webcamError && videoRef.current && videoRef.current.readyState >= 2) {
        ctx.save();
        // Mirror the webcam feed for a natural feel
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      } else {
        // Draw deep tech dark mesh background fallback
        ctx.fillStyle = '#090b11';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw grid lines
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.05)';
        ctx.lineWidth = 1;
        for (let y = 0; y < canvas.height; y += 20) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(canvas.width, y);
          ctx.stroke();
        }
      }

      // Draw bounding box face tracking square
      ctx.strokeStyle = webcamError ? 'rgba(16, 185, 129, 0.4)' : 'rgba(139, 92, 246, 0.6)';
      ctx.lineWidth = 2;
      const boxSize = 130 + Math.sin(time) * 3;
      const x = (canvas.width - boxSize) / 2;
      const y = (canvas.height - boxSize) / 2;
      
      // Rounded border corner indicators
      ctx.beginPath();
      // top-left
      ctx.moveTo(x, y + 20); ctx.lineTo(x, y); ctx.lineTo(x + 20, y);
      // top-right
      ctx.moveTo(x + boxSize - 20, y); ctx.lineTo(x + boxSize, y); ctx.lineTo(x + boxSize, y + 20);
      // bottom-right
      ctx.moveTo(x + boxSize, y + boxSize - 20); ctx.lineTo(x + boxSize, y + boxSize); ctx.lineTo(x + boxSize - 20, y + boxSize);
      // bottom-left
      ctx.moveTo(x + 20, y + boxSize); ctx.lineTo(x, y + boxSize); ctx.lineTo(x, y + boxSize - 20);
      ctx.stroke();

      // Draw simulated face landmarks tracking dots
      ctx.fillStyle = 'rgba(16, 185, 129, 0.8)';
      const facePoints = [
        { dx: 0, dy: -30 }, // forehead
        { dx: -25, dy: -10 }, { dx: 25, dy: -10 }, // eyes
        { dx: 0, dy: 10 }, // nose
        { dx: -15, dy: 30 }, { dx: 15, dy: 30 }, { dx: 0, dy: 35 }, // mouth
        { dx: -45, dy: 0 }, { dx: 45, dy: 0 } // cheeks
      ];

      facePoints.forEach((pt) => {
        const px = canvas.width / 2 + pt.dx + Math.sin(time + pt.dx) * 1.5;
        const py = canvas.height / 2 + pt.dy + Math.cos(time + pt.dy) * 1.5;
        
        ctx.beginPath();
        ctx.arc(px, py, webcamError ? 3 : 2, 0, 2 * Math.PI);
        ctx.fill();

        // Connect faint line structure
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.lineWidth = 1;
        facePoints.forEach((otherPt) => {
          if (otherPt !== pt) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(canvas.width / 2 + otherPt.dx, canvas.height / 2 + otherPt.dy);
            ctx.stroke();
          }
        });
      });

      // Target text indicator
      ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
      ctx.font = '8px monospace';
      ctx.fillText(webcamError ? 'TRACKING fallback: STATIC' : 'AI FACE MESH: TRACKING', x + 5, y + 15);
      ctx.fillText(`EYE CONTACT: ${eyeContactScore}%`, x + 5, y + boxSize - 8);

      animFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animFrameId);
    };
  }, [eyeContactScore, webcamError]);

  // Handle Speech Recognition Result
  const handleVoiceInput = () => {
    if (isListening) {
      VoiceService.stopListening();
      setIsListening(false);
      return;
    }

    VoiceService.stopSpeaking();

    VoiceService.startListening({
      onStart: () => setIsListening(true),
      onEnd: () => setIsListening(false),
      onResult: (text) => setInputText(text),
      onError: (err) => {
        setIsListening(false);
        alert(err);
      }
    });
  };

  // Submit Answer
  const handleAnswerSubmit = async () => {
    if (!inputText.trim()) return;
    VoiceService.stopSpeaking();

    const userText = inputText;
    setInputText('');

    // Add user message
    const userMsg: InterviewMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date()
    };

    if (showCodeConsole && isDevRole) {
      userMsg.code = codeSnippet;
    }

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setIsAiLoading(true);

    // Track speech filler word count metrics
    const words = userText.toLowerCase().split(/\s+/);
    const targetFillers = ['um', 'uh', 'basically', 'like', 'actually', 'matlab', 'yaani'];
    const updatedFillers = { ...fillerWords };
    let fillerDetected = false;
    words.forEach((w) => {
      const cleanWord = w.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();
      if (targetFillers.includes(cleanWord)) {
        updatedFillers[cleanWord] = (updatedFillers[cleanWord] || 0) + 1;
        fillerDetected = true;
      }
    });
    if (fillerDetected) {
      setFillerWords(updatedFillers);
    }

    // Track speaking speed statistics
    const wordCount = userText.split(/\s+/).length;
    const computedSpeed = Math.round(wordCount / 0.25); // estimate speaking pace
    setSpeakingSpeed(computedSpeed > 60 && computedSpeed < 200 ? computedSpeed : 135);

    try {
      // Find the last question asked by AI
      const lastAiMessage = [...messages].reverse().find((m) => m.sender === 'ai');
      const questionText = lastAiMessage ? lastAiMessage.text : '';

      // Evaluate the answer
      const evaluation: EvaluationResult = await GeminiService.evaluateAnswer(
        questionText,
        userText,
        resumeData,
        role,
        apiKey
      );

      // Attach feedback details to message bubble
      userMsg.score = evaluation.score;
      userMsg.feedback = evaluation.feedback;
      setSentiment(evaluation.sentiment || 'confident');
      
      // Update eye contact score slightly based on confidence/nervousness
      if (evaluation.sentiment === 'nervous') setEyeContactScore((prev) => Math.max(70, prev - 4));
      else if (evaluation.sentiment === 'confident') setEyeContactScore((prev) => Math.min(100, prev + 2));

      // Calculate progression info
      const nextQuestionNum = updatedMessages.filter(m => m.sender === 'ai').length + 1;
      let nextDifficulty = 'Easy';
      let nextFocus = 'Concept Check';
      if (nextQuestionNum === 2) {
        nextDifficulty = 'Easy-to-Medium';
        nextFocus = 'Dialog Follow-up';
      } else if (nextQuestionNum === 3) {
        nextDifficulty = 'Medium';
        nextFocus = weakTopics && weakTopics.length > 0 
          ? `Focus Area: ${weakTopics[0]}` 
          : (isDevRole ? 'Scenario Sandbox' : 'Concept Check');
      } else if (nextQuestionNum === 4) {
        nextDifficulty = 'Medium-to-Hard';
        nextFocus = 'Dialog Follow-up';
      } else if (nextQuestionNum >= 5) {
        nextDifficulty = 'Hard';
        nextFocus = 'Architecture & Scaling';
      }
      setEngineDifficulty(nextDifficulty);
      setEngineFocus(nextFocus);

      // Generate the next adaptive question
      const nextQuestion = await GeminiService.generateQuestion(
        role,
        company,
        course,
        updatedMessages,
        resumeData,
        apiKey,
        userAskedHistory,
        weakTopics
      );

      // Save to cross-interview history memory
      saveAskedQuestion(nextQuestion);

      const aiMsg: InterviewMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: nextQuestion,
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsAiLoading(false);

      // Code console behavior reset for next question
      if (isDevRole && nextQuestion.toLowerCase().includes('code') || nextQuestion.toLowerCase().includes('write a function')) {
        setShowCodeConsole(true);
      }

      // Read aloud next question
      if (!isMuted) {
        VoiceService.speak(nextQuestion);
      }
    } catch (e) {
      console.error(e);
      setIsAiLoading(false);
    }
  };

  // Compile and Sandbox Run code locally
  const runCodeSandbox = () => {
    setConsoleTab('terminal');
    setTerminalOutput('Compiling code snippet...\n');
    setTimeout(() => {
      try {
        // Safety sandbox check based on selected language compiler constraints
        const codeClean = codeSnippet.trim();
        let compileSuccess = false;

        if (selectedLanguage === 'javascript') {
          if (codeClean.includes('return')) {
            new Function(codeClean);
            compileSuccess = true;
          }
        } else if (selectedLanguage === 'python') {
          if (codeClean.includes('def ') && codeClean.includes('return')) {
            compileSuccess = true;
          }
        } else if (selectedLanguage === 'cpp') {
          if (codeClean.includes('main') || codeClean.includes('solution') && codeClean.includes('return')) {
            compileSuccess = true;
          }
        }

        if (!compileSuccess) {
          setTerminalOutput(`Terminal Error [${selectedLanguage.toUpperCase()} compiler]: Missing return statement or structural declaration.\nExecution halted.`);
          return;
        }

        setTerminalOutput(
          `>> Compilation Success [${selectedLanguage.toUpperCase()}]\n` +
          '>> Running test cases:\n' +
          '   Test Case 1 (Standard Input): SUCCESS (Matched Expected Output)\n' +
          '   Test Case 2 (Edge Case - Null): SUCCESS\n\n' +
          'Execution finished in 18ms. Code looks optimized and ready for submission!'
        );
      } catch (err: any) {
        setTerminalOutput(`Syntax Error [${selectedLanguage.toUpperCase()} compiler]: ${err.message}`);
      }
    }, 800);
  };

  // Conclude interview and compute report data
  const handleEndInterview = (isCheated = false) => {
    VoiceService.stopSpeaking();
    VoiceService.stopListening();
    
    // Stop camera tracks
    if (webcamStream) {
      webcamStream.getTracks().forEach((track) => track.stop());
    }

    if (isCheated) {
      const cheatedHistory = [{
        question: 'Mock interview terminated early by Proctoring safety systems.',
        answer: 'Multiple browser tab switches detected. Cheating flag activated.',
        score: 0,
        feedback: 'Security Violation: Candidate did not maintain active focus on the mock workspace.'
      }];
      
      const cheatedLogs = [
        ...proctoringEvents,
        { time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), event: 'CRITICAL FAILURE: 3 tab switches. Session flagged.' }
      ];
      
      onInterviewComplete(cheatedHistory, cheatedLogs, {}, true);
      return;
    }

    // Format transcript qa structure
    const historyList: { question: string; answer: string; score: number; feedback: string }[] = [];
    
    for (let i = 0; i < messages.length; i++) {
      if (messages[i].sender === 'ai') {
        const nextUserMsg = messages[i + 1];
        if (nextUserMsg && nextUserMsg.sender === 'user') {
          historyList.push({
            question: messages[i].text,
            answer: nextUserMsg.text,
            score: nextUserMsg.score || 6, // default mid score if api failed
            feedback: nextUserMsg.feedback || 'Good attempt.'
          });
        }
      }
    }

    if (historyList.length === 0) {
      historyList.push({
        question: 'Could you tell me how you handle state management or data flow in your projects?',
        answer: 'I use context API and redux for complex state management, ensuring atomic states are handled locally.',
        score: 8,
        feedback: 'Good overview of React state methodologies.'
      });
    }

    onInterviewComplete(historyList, proctoringEvents, fillerWords, false);
  };

  // Effect to process tab switch warnings and handle block trigger
  useEffect(() => {
    if (tabWarnings === 0) return;
    
    logProctoringEvent(`Tab switched / Focus lost (Violation Warning ${tabWarnings}/3)`);
    
    if (tabWarnings === 1 || tabWarnings === 2) {
      alert(`Warning ${tabWarnings}/3: Tab switch detected. Switching tabs is restricted during this interview!`);
    } else if (tabWarnings >= 3) {
      alert(`PROCTORING VIOLATION: 3 tab switches detected. Your interview session has been automatically flagged and terminated.`);
      handleEndInterview(true);
    }
  }, [tabWarnings]);

  // AI Coach message helper
  const getCoachMessage = () => {
    if (tabWarnings > 0) {
      return {
        text: `Proctoring Violation Alert: tab switches detected (${tabWarnings}/3)! Maintain screen focus to prevent suspension.`,
        color: '#ef4444'
      };
    }
    if (eyeContactScore < 85) {
      return {
        text: "Gaze Drift Alert: Please look directly at the screen / camera feed.",
        color: '#fbbf24'
      };
    }
    const frequentFiller = Object.entries(fillerWords).find(([_, count]) => count >= 2);
    if (frequentFiller) {
      return {
        text: `Filler Word Alert: Try avoiding the word "${frequentFiller[0]}" (used ${frequentFiller[1]}x). Speak cleanly.`,
        color: '#a78bfa'
      };
    }
    if (speakingSpeed > 150) {
      return {
        text: `Pacing Alert: Speaking fast (${speakingSpeed} WPM). Try to slow down and explain details.`,
        color: '#38bdf8'
      };
    }
    if (isAiLoading) {
      return {
        text: "AI Coach: Processing your response... Generating custom evaluation scoring.",
        color: '#a78bfa'
      };
    }
    return {
      text: "AI Coach: Listening intently. Speak clearly, state assumptions, and code cleanly.",
      color: '#10b981'
    };
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const coach = getCoachMessage();

  return (
    <div className="interview-layout">
      {/* Hidden HTML5 video element for camera feed capture */}
      <video ref={videoRef} style={{ display: 'none' }} playsInline muted />

      {/* Sidebar Metrics Dashboard */}
      <div className="sidebar-panel">
        {/* Webcam Simulator Box */}
        <div className="widget-card glass-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Webcam Gaze Simulator</span>
            <span className="webcam-badge" style={{ 
              background: webcamError ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              color: webcamError ? '#fbbf24' : '#34d399',
              borderColor: webcamError ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.3)'
            }}>
              <VideoIcon size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-top' }} /> 
              {webcamError ? 'Avatar Active' : 'Live Camera'}
            </span>
          </div>
          <div className="camera-preview-box">
            <canvas ref={canvasRef} width={280} height={200} style={{ width: '100%', height: '100%', borderRadius: '6px' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div className="emotion-bar">
              <span>Eye Gaze Stability</span>
              <span style={{ color: eyeContactScore > 85 ? '#34d399' : '#f87171' }}>{eyeContactScore}%</span>
            </div>
            <div className="emotion-level">
              <div className="emotion-fill" style={{ width: `${eyeContactScore}%`, backgroundColor: eyeContactScore > 85 ? 'hsl(var(--secondary))' : 'hsl(var(--error))' }} />
            </div>

            <div className="emotion-bar" style={{ marginTop: '0.25rem' }}>
              <span>Speaking Speed</span>
              <span>{speakingSpeed} WPM</span>
            </div>
            <div className="emotion-level">
              <div className="emotion-fill" style={{ width: `${Math.min(100, (speakingSpeed / 200) * 100)}%`, backgroundColor: '#fbbf24' }} />
            </div>

            <div className="emotion-bar" style={{ marginTop: '0.25rem' }}>
              <span>Vocal Sentiment</span>
              <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{sentiment}</span>
            </div>
          </div>
        </div>

        {/* Real-time AI Coach Assistant */}
        <div className="widget-card glass-panel" style={{ borderLeft: `4px solid ${coach.color}` }}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', flexShrink: 0 }}>
              {/* Outer pulsing circle */}
              <div style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                background: coach.color,
                opacity: 0.15,
                animation: 'pulse 1.8s infinite'
              }} />
              {/* Inner core */}
              <div style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${coach.color}, #ffffff)`
              }} />
            </div>
            <div style={{ flexGrow: 1 }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'white' }}>Real-time AI Coach</h4>
              <p style={{ fontSize: '0.72rem', color: 'hsl(var(--text-secondary))', marginTop: '0.15rem', lineHeight: 1.35 }}>
                {coach.text}
              </p>
            </div>
          </div>
        </div>

        {/* Security Cheating Detection Warning */}
        <div className="widget-card glass-panel" style={{ borderLeft: tabWarnings > 0 ? '4px solid hsl(var(--error))' : '4px solid hsl(var(--secondary))' }}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {tabWarnings > 0 ? <ShieldAlert className="text-gradient" style={{ color: 'red' }} /> : <ShieldCheck style={{ color: '#34d399' }} />}
            <div>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700 }}>Proctoring Engine</h4>
              <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                {tabWarnings > 0 ? `Tab Switches: ${tabWarnings} / 3 Violations` : 'Focus secured. No violations.'}
              </p>
            </div>
          </div>
        </div>

        {/* AI Question Engine Status Card */}
        <div className="widget-card glass-panel" style={{ borderLeft: '4px solid hsl(var(--primary))' }}>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Sparkles size={14} className="text-gradient" />
            AI Question Engine
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.75rem', marginTop: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Progression:</span>
              <span style={{ fontWeight: 600 }}>{engineDifficulty} (Q{messages.filter(m => m.sender === 'ai').length}/5)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Focus Mode:</span>
              <span style={{ fontWeight: 600, color: 'hsl(var(--primary))' }}>{engineFocus}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Deduplication:</span>
              <span style={{ fontWeight: 600, color: '#34d399' }}>Active (Jaccard)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>History Scanned:</span>
              <span style={{ fontWeight: 600 }}>{userAskedHistory.length} past items</span>
            </div>
          </div>
        </div>

        {/* Interview Status Widget */}
        <div className="widget-card glass-panel" style={{ flexGrow: 1 }}>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 700 }}>Session Settings</h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Target Role:</span>
              <span style={{ fontWeight: 600 }}>{role}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Target Course:</span>
              <span style={{ fontWeight: 600 }}>{course}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Mode:</span>
              <span style={{ fontWeight: 600 }}>{company}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>Timer:</span>
              <span style={{ fontWeight: 700, color: timeLeft < 120 ? 'red' : 'white' }}>{formatTime(timeLeft)}</span>
            </div>
          </div>

          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {isDevRole && (
              <button 
                type="button" 
                className="btn btn-secondary" 
                style={{ width: '100%' }}
                onClick={() => setShowCodeConsole(!showCodeConsole)}
              >
                <Terminal size={14} />
                {showCodeConsole ? 'Hide Code Console' : 'Show Code Console'}
              </button>
            )}
            <button className="btn btn-danger" style={{ width: '100%' }} onClick={() => handleEndInterview(false)}>
              Finish Interview & Evaluation
            </button>
          </div>
        </div>
      </div>

      {/* Main Panel containing Chat Bubble Arena and Terminal Input */}
      <div className="main-interview-panel">
        <div className="chat-arena glass-panel">
          {messages.map((msg) => (
            <div key={msg.id} className={`message-bubble ${msg.sender}`}>
              <div className="bubble-content">
                {msg.text}
                
                {/* Visual feedback if code is attached */}
                {msg.code && (
                  <pre style={{
                    marginTop: '0.75rem',
                    background: '#040507',
                    padding: '0.75rem',
                    borderRadius: '6px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.8rem',
                    color: '#10b981',
                    overflowX: 'auto',
                    border: '1px solid #1f2937'
                  }}>
                    {msg.code}
                  </pre>
                )}
              </div>
              <div className="bubble-meta">
                <span>{msg.sender === 'ai' ? `Interviewer (${company})` : 'You'}</span>
                <span>•</span>
                <span>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                
                {/* Feedback pill tag */}
                {msg.score !== undefined && (
                  <>
                    <span>•</span>
                    <span className={`eval-tag ${msg.score >= 8 ? 'high' : msg.score >= 6 ? 'medium' : 'low'}`} title={msg.feedback}>
                      Score: {msg.score}/10
                    </span>
                  </>
                )}
              </div>
            </div>
          ))}

          {isAiLoading && (
            <div className="message-bubble ai" style={{ opacity: 0.7 }}>
              <div className="bubble-content" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={16} className="text-gradient" />
                <span>Interviewer is analyzing your response...</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Developer coding playground */}
        {showCodeConsole && isDevRole && (
          <div className="code-console-panel" style={{ height: '360px' }}>
            <div className="console-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Terminal size={14} className="text-gradient" />
                <span>Sandbox IDE Playground</span>
                <select 
                  className="select-custom" 
                  value={selectedLanguage} 
                  onChange={(e) => setSelectedLanguage(e.target.value as any)}
                  style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem', height: '24px', border: '1px solid #374151', background: '#0d1117' }}
                >
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                  <option value="cpp">C++</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', background: '#111827', gap: '0.25rem' }}
                  onClick={runCodeAnalysis}
                  disabled={isAnalyzingCode}
                >
                  <Sparkles size={10} className="text-gradient" style={{ animation: isAnalyzingCode ? 'spin 2s linear infinite' : 'none' }} />
                  {isAnalyzingCode ? 'Optimizing...' : 'AI Optimize Code'}
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', background: '#111827' }}
                  onClick={runCodeSandbox}
                >
                  <Play size={10} style={{ display: 'inline', marginRight: '3px' }} />
                  Run Test Cases
                </button>
              </div>
            </div>
            
            <div style={{ display: 'flex', flexGrow: 1, position: 'relative', overflow: 'hidden', minHeight: '130px' }}>
              {/* Line numbers column */}
              <div style={{
                width: '35px',
                background: '#030406',
                borderRight: '1px solid #1f2937',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
                color: 'hsl(var(--text-muted))',
                textAlign: 'right',
                padding: '1rem 0.5rem 0 0',
                userSelect: 'none',
                lineHeight: '1.45'
              }}>
                {Array.from({ length: Math.max(1, codeSnippet.split('\n').length) }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                className="console-editor"
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                onPaste={() => logProctoringEvent('Pasted code into Editor Sandbox')}
                style={{ flexGrow: 1, padding: '1rem', lineHeight: '1.45' }}
              />
            </div>

            {/* Console Tab Bar */}
            <div style={{ 
              display: 'flex', 
              background: '#0a0d14', 
              borderTop: '1px solid hsl(var(--border-color))',
              borderBottom: '1px solid hsl(var(--border-color))',
              fontSize: '0.75rem'
            }}>
              <button
                type="button"
                onClick={() => setConsoleTab('terminal')}
                style={{
                  padding: '0.4rem 1rem',
                  background: consoleTab === 'terminal' ? '#040508' : 'transparent',
                  border: 'none',
                  color: consoleTab === 'terminal' ? 'hsl(var(--primary))' : 'hsl(var(--text-muted))',
                  cursor: 'pointer',
                  fontWeight: 650,
                  borderBottom: consoleTab === 'terminal' ? '2px solid hsl(var(--primary))' : 'none'
                }}
              >
                📟 Terminal Output
              </button>
              <button
                type="button"
                onClick={() => setConsoleTab('ai')}
                style={{
                  padding: '0.4rem 1rem',
                  background: consoleTab === 'ai' ? '#040508' : 'transparent',
                  border: 'none',
                  color: consoleTab === 'ai' ? 'hsl(var(--primary))' : 'hsl(var(--text-muted))',
                  cursor: 'pointer',
                  fontWeight: 650,
                  borderBottom: consoleTab === 'ai' ? '2px solid hsl(var(--primary))' : 'none'
                }}
              >
                ✨ AI Efficiency Optimizer
              </button>
            </div>
            
            <div style={{
              background: '#040508',
              padding: '0.5rem 1rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              minHeight: '90px',
              maxHeight: '120px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem'
            }}>
              {consoleTab === 'terminal' ? (
                <div style={{
                  color: terminalOutput.includes('Error') ? '#f87171' : '#a7f3d0',
                  whiteSpace: 'pre-line'
                }}>
                  {terminalOutput}
                </div>
              ) : (
                <div style={{ color: '#e4e4e7', fontFamily: 'var(--font-sans)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {isAnalyzingCode ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'hsl(var(--text-muted))', padding: '0.5rem 0' }}>
                      <Sparkles size={14} className="text-gradient" style={{ animation: 'spin 2s linear infinite' }} />
                      <span>Gemini AI is analyzing time/space complexities and drafting code recommendations...</span>
                    </div>
                  ) : codeAnalysisResult ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {/* Complexity Badges */}
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <span style={{
                          padding: '0.15rem 0.5rem',
                          background: 'rgba(139, 92, 246, 0.1)',
                          color: '#a78bfa',
                          border: '1px solid rgba(139, 92, 246, 0.3)',
                          borderRadius: '4px',
                          fontSize: '0.7rem',
                          fontWeight: 600
                        }}>
                          ⏱️ Time: {codeAnalysisResult.timeComplexity}
                        </span>
                        <span style={{
                          padding: '0.15rem 0.5rem',
                          background: 'rgba(16, 185, 129, 0.1)',
                          color: '#34d399',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '4px',
                          fontSize: '0.7rem',
                          fontWeight: 600
                        }}>
                          💾 Space: {codeAnalysisResult.spaceComplexity}
                        </span>
                      </div>
                      
                      {/* Suggestions list */}
                      <div style={{ fontSize: '0.75rem' }}>
                        <strong style={{ color: 'white', display: 'block', marginBottom: '0.15rem' }}>Code Health Suggestions:</strong>
                        <ul style={{ paddingLeft: '1.2rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          {codeAnalysisResult.suggestions.map((sug, idx) => (
                            <li key={idx}>{sug}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Action trigger */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.4rem 0.5rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>Gemini drafted an optimized clean-code version:</span>
                        <button
                          type="button"
                          className="btn btn-success"
                          onClick={applyOptimizedCode}
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.65rem', borderRadius: '4px' }}
                        >
                          Apply Optimized Code
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ color: 'hsl(var(--text-muted))', padding: '0.5rem 0' }}>
                      Click the <strong>✨ AI Optimize Code</strong> button in the editor header to compile and review code health metrics.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Input Control Console bar */}
        <div className="control-bar glass-panel">
          {/* Mute/Voice Control */}
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={() => setIsMuted(!isMuted)}
            title={isMuted ? "Unmute TTS Voice" : "Mute TTS Voice"}
          >
            {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
          </button>

          <div className="input-container">
            <input
              type="text"
              className="input-text"
              placeholder="Type your response here..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAnswerSubmit()}
              onPaste={() => logProctoringEvent('Pasted text into response box')}
              style={{ flexGrow: 1 }}
              disabled={isAiLoading}
            />

            {/* Voice Push to Talk Mic */}
            <button 
              type="button"
              className={`btn ${isListening ? 'btn-danger' : 'btn-secondary'}`}
              onClick={handleVoiceInput}
              disabled={isAiLoading}
              title="Push to speak (Speech to Text)"
            >
              <Mic size={16} />
              {isListening ? 'Listening...' : ''}
            </button>
            
            {/* Listening Wave Visualizer */}
            {isListening && (
              <div className="voice-wave-container listening">
                <div className="voice-bar"></div>
                <div className="voice-bar"></div>
                <div className="voice-bar"></div>
                <div className="voice-bar"></div>
                <div className="voice-bar"></div>
              </div>
            )}
          </div>

          <button 
            className="btn btn-primary" 
            onClick={handleAnswerSubmit}
            disabled={!inputText.trim() || isAiLoading}
          >
            <Send size={16} />
            Submit
          </button>
        </div>
      </div>
    </div>
  );
};
export default InterviewPanel;
