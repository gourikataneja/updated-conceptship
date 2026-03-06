import React, { useState, useEffect, useRef } from 'react';
import { 
  Zap, Flame, Trophy, Map as MapIcon, 
  Users, User, Settings, Brain, 
  Gamepad2, Camera, Mic, Volume2, 
  FileText, Share2, MessageSquare, 
  ChevronRight, Lock, Play, Pause,
  RefreshCw, Ghost, Sparkles, BarChart3,
  Languages, Eye, AlertCircle, Home, Timer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import Markdown from 'react-markdown';
import { convertNotes, generateWeeklyReport, generatePodcastAudio } from './services/gemini';

import { GoogleGenAI } from "@google/genai";
import { io } from 'socket.io-client';

// --- Types ---
type Mode = 'roadmap' | 'lecture' | 'converter' | 'clan' | 'profile' | 'minigame' | 'report' | 'timetable' | 'pomodoro';
type LearningSpeed = 'slow' | 'medium' | 'fast';

interface AutismSettings {
  enabled: boolean;
  soundLevel: number;
  bgAudio: boolean;
  colorIntensity: 'soft' | 'neutral' | 'high';
  animationLevel: 'off' | 'minimal' | 'normal';
  theme: 'calm' | 'standard' | 'high-contrast';
  predictableUI: boolean;
  stepByStep: boolean;
  visualStructure: boolean;
  focusLock: boolean;
  repetitionMode: boolean;
  lowSocialPressure: boolean;
  gameElements: boolean;
}

interface Level {
  id: number;
  title: string;
  type: 'lecture' | 'quiz' | 'boss';
  completed: boolean;
  locked: boolean;
}

// --- Components ---

const EnergyBar = ({ energy, autism }: { energy: number, autism?: AutismSettings }) => (
  <div className={`w-full h-4 rounded-full overflow-hidden border ${autism?.enabled ? 'bg-gray-200 border-gray-400' : 'bg-black/20 border-white/10'}`}>
    <motion.div 
      initial={{ width: 0 }}
      animate={{ width: `${energy}%` }}
      className={`h-full ${autism?.enabled ? 'bg-blue-500' : (energy > 60 ? 'bg-emerald-500' : energy > 30 ? 'bg-amber-500' : 'bg-red-500')} ${!autism?.enabled && 'shadow-[0_0_10px_rgba(16,185,129,0.5)]'}`}
    />
  </div>
);

const Starfield = () => (
  <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
    {[...Array(100)].map((_, i) => (
      <motion.div
        key={i}
        initial={{ opacity: Math.random(), scale: Math.random() }}
        animate={{ 
          opacity: [0.2, 0.8, 0.2],
          scale: [1, 1.2, 1]
        }}
        transition={{ 
          duration: 2 + Math.random() * 3, 
          repeat: Infinity,
          delay: Math.random() * 5
        }}
        className="absolute bg-white rounded-full"
        style={{
          width: Math.random() * 3 + 'px',
          height: Math.random() * 3 + 'px',
          left: Math.random() * 100 + '%',
          top: Math.random() * 100 + '%',
          boxShadow: '0 0 10px rgba(255,255,255,0.5)'
        }}
      />
    ))}
  </div>
);

const Spaceship = () => (
  <motion.div 
    animate={{ 
      y: [0, -10, 0],
      rotate: [0, 1, -1, 0]
    }}
    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
    className="fixed bottom-12 right-12 z-40 pointer-events-none opacity-40 grayscale hover:grayscale-0 transition-all"
  >
    <div className="relative w-32 h-16 bg-indigo-600 rounded-full shadow-[0_0_50px_rgba(99,102,241,0.3)]">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-6 bg-indigo-400 rounded-t-full border-b border-indigo-300" />
      <div className="absolute -bottom-2 left-4 w-4 h-4 bg-orange-500 rounded-full animate-pulse" />
      <div className="absolute -bottom-2 right-4 w-4 h-4 bg-orange-500 rounded-full animate-pulse" />
    </div>
  </motion.div>
);

const BlackHole = ({ onSwallow }: { onSwallow: () => void }) => (
  <div className="relative w-64 h-64 flex items-center justify-center">
    <motion.div 
      animate={{ rotate: 360 }}
      transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
      className="absolute inset-0 rounded-full border-4 border-dashed border-purple-500/30 blur-sm"
    />
    <motion.div 
      animate={{ scale: [1, 1.1, 1] }}
      transition={{ duration: 2, repeat: Infinity }}
      className="w-32 h-32 bg-black rounded-full shadow-[0_0_60px_rgba(168,85,247,0.6)] border-2 border-purple-500/50 flex items-center justify-center overflow-hidden"
    >
      <div className="w-full h-full bg-[radial-gradient(circle,rgba(168,85,247,0.2)_0%,transparent_70%)]" />
    </motion.div>
  </div>
);

const SensoryControlPanel = ({ settings, onChange }: { settings: AutismSettings, onChange: (s: AutismSettings) => void }) => (
  <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 space-y-6">
    <h3 className="text-xl font-bold flex items-center gap-2">
      <Settings className="w-5 h-5 text-indigo-400" />
      SENSORY CONTROL PANEL
    </h3>
    
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span className="text-sm">Sound Level</span>
        <input 
          type="range" 
          value={settings.soundLevel} 
          onChange={(e) => onChange({ ...settings, soundLevel: parseInt(e.target.value) })}
          className="w-32"
        />
      </div>
      
      <div className="flex justify-between items-center">
        <span className="text-sm">Background Audio</span>
        <button 
          onClick={() => onChange({ ...settings, bgAudio: !settings.bgAudio })}
          className={`px-3 py-1 rounded-lg text-xs ${settings.bgAudio ? 'bg-indigo-500' : 'bg-white/5'}`}
        >
          {settings.bgAudio ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="space-y-2">
        <span className="text-sm block">Color Intensity</span>
        <div className="flex gap-2">
          {['soft', 'neutral', 'high'].map(v => (
            <button 
              key={v}
              onClick={() => onChange({ ...settings, colorIntensity: v as any })}
              className={`flex-1 py-1 rounded-lg text-[10px] uppercase font-bold ${settings.colorIntensity === v ? 'bg-indigo-500' : 'bg-white/5'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-sm block">Animation Level</span>
        <div className="flex gap-2">
          {['off', 'minimal', 'normal'].map(v => (
            <button 
              key={v}
              onClick={() => onChange({ ...settings, animationLevel: v as any })}
              className={`flex-1 py-1 rounded-lg text-[10px] uppercase font-bold ${settings.animationLevel === v ? 'bg-indigo-500' : 'bg-white/5'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-sm block">Theme</span>
        <div className="flex gap-2">
          {['calm', 'standard', 'high-contrast'].map(v => (
            <button 
              key={v}
              onClick={() => onChange({ ...settings, theme: v as any })}
              className={`flex-1 py-1 rounded-lg text-[10px] uppercase font-bold ${settings.theme === v ? 'bg-indigo-500' : 'bg-white/5'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const Cuboid3D = () => (
  <div className="w-full h-48 flex items-center justify-center perspective-1000">
    <motion.div 
      animate={{ rotateY: 360, rotateX: 20 }}
      transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
      className="w-24 h-24 relative preserve-3d"
    >
      {/* Front */}
      <div className="absolute inset-0 bg-indigo-500/80 border border-white/20 translate-z-12" />
      {/* Back */}
      <div className="absolute inset-0 bg-indigo-700/80 border border-white/20 -translate-z-12 rotate-y-180" />
      {/* Right */}
      <div className="absolute inset-0 bg-indigo-600/80 border border-white/20 translate-x-12 rotate-y-90" />
      {/* Left */}
      <div className="absolute inset-0 bg-indigo-600/80 border border-white/20 -translate-x-12 -rotate-y-90" />
      {/* Top */}
      <div className="absolute inset-0 bg-indigo-400/80 border border-white/20 -translate-y-12 rotate-x-90" />
      {/* Bottom */}
      <div className="absolute inset-0 bg-indigo-800/80 border border-white/20 translate-y-12 -rotate-x-90" />
    </motion.div>
  </div>
);

const CursorAnimation = () => {
  const [trail, setTrail] = useState<{ x: number, y: number, id: number }[]>([]);
  
  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      setTrail(prev => [...prev.slice(-10), { x: e.clientX, y: e.clientY, id: Date.now() }]);
    };
    window.addEventListener('mousemove', handleMove);
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {trail.map((p, i) => (
        <motion.div
          key={p.id}
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{ scale: 0, opacity: 0 }}
          style={{ left: p.x, top: p.y }}
          className="absolute w-2 h-2 bg-indigo-400 rounded-full"
        />
      ))}
    </div>
  );
};

const PomodoroTimer = ({ setXp, setEnergy, autism }: { setXp: React.Dispatch<React.SetStateAction<number>>, setEnergy: React.Dispatch<React.SetStateAction<number>>, autism: AutismSettings }) => {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<'work' | 'shortBreak' | 'longBreak'>('work');
  const [sessionsCompleted, setSessionsCompleted] = useState(0);

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      if (mode === 'work') {
        setSessionsCompleted(prev => prev + 1);
        setXp(prev => prev + 100);
        setEnergy(prev => Math.max(0, prev - 10));
        if ((sessionsCompleted + 1) % 4 === 0) {
          setMode('longBreak');
          setTimeLeft(15 * 60);
        } else {
          setMode('shortBreak');
          setTimeLeft(5 * 60);
        }
      } else {
        setMode('work');
        setTimeLeft(25 * 60);
        setEnergy(prev => Math.min(100, prev + 20));
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, mode, sessionsCompleted, setXp, setEnergy]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    if (mode === 'work') setTimeLeft(25 * 60);
    else if (mode === 'shortBreak') setTimeLeft(5 * 60);
    else setTimeLeft(15 * 60);
  };

  return (
    <div className="p-12 max-w-4xl mx-auto space-y-12 relative z-10 flex flex-col items-center">
      <h2 className={`text-6xl font-black tracking-tighter italic ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>FOCUS ENGINE</h2>
      
      <div className={`p-16 rounded-[4rem] border-4 flex flex-col items-center gap-8 transition-all duration-500 ${
        mode === 'work' ? 'bg-indigo-600/10 border-indigo-500/50 shadow-[0_0_50px_rgba(99,102,241,0.2)]' : 
        mode === 'shortBreak' ? 'bg-emerald-500/10 border-emerald-500/50 shadow-[0_0_50px_rgba(16,185,129,0.2)]' : 
        'bg-amber-500/10 border-amber-500/50 shadow-[0_0_50px_rgba(245,158,11,0.2)]'
      }`}>
        <div className="flex gap-4 mb-4">
          {[
            { id: 'work', label: 'WORK', time: 25 },
            { id: 'shortBreak', label: 'SHORT BREAK', time: 5 },
            { id: 'longBreak', label: 'LONG BREAK', time: 15 }
          ].map(m => (
            <button 
              key={m.id}
              onClick={() => {
                setMode(m.id as any);
                setTimeLeft(m.time * 60);
                setIsActive(false);
              }}
              className={`px-6 py-2 rounded-full text-[10px] font-black tracking-widest transition-all ${mode === m.id ? 'bg-white text-black' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <motion.div 
          key={timeLeft}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-[10rem] font-black leading-none tracking-tighter tabular-nums"
        >
          {formatTime(timeLeft)}
        </motion.div>

        <div className="flex gap-6">
          <button 
            onClick={toggleTimer}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 ${
              isActive ? 'bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.5)]' : 'bg-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.5)]'
            }`}
          >
            {isActive ? <Pause className="w-10 h-10 fill-white" /> : <Play className="w-10 h-10 fill-white translate-x-1" />}
          </button>
          <button 
            onClick={resetTimer}
            className="w-24 h-24 rounded-full bg-white/10 border border-white/20 flex items-center justify-center hover:bg-white/20 transition-all"
          >
            <RefreshCw className="w-8 h-8" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-8 w-full">
        <div className={`p-8 rounded-[2.5rem] border text-center ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
          <p className="text-3xl font-black text-indigo-400">{sessionsCompleted}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Sessions</p>
        </div>
        <div className={`p-8 rounded-[2.5rem] border text-center ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
          <p className="text-3xl font-black text-emerald-400">{sessionsCompleted * 25}m</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Focus Time</p>
        </div>
        <div className={`p-8 rounded-[2.5rem] border text-center ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
          <p className="text-3xl font-black text-amber-400">{sessionsCompleted * 100}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">XP Gained</p>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  // --- State ---
  const [activeMode, setActiveMode] = useState<Mode | 'home'>('home');
  const [xp, setXp] = useState(1250);
  const [streak, setStreak] = useState(7);
  const [energy, setEnergy] = useState(85);
  const [fatigue, setFatigue] = useState(15);
  const [level, setLevel] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [language, setLanguage] = useState('English');
  const [learningSpeed, setLearningSpeed] = useState<LearningSpeed>('medium');
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isCameraAllowed, setIsCameraAllowed] = useState(true);
  const [isMicOn, setIsMicOn] = useState(false);
  const [avatar, setAvatar] = useState({ color: '#6366f1', accessory: 'none' });
  const [showBreakAlert, setShowBreakAlert] = useState(false);
  const [notes, setNotes] = useState('');
  const [imageData, setImageData] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [convertedContent, setConvertedContent] = useState<{ type: string, data: string, originalData?: string } | null>(null);
  const [podcastAudio, setPodcastAudio] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [targetLang, setTargetLang] = useState('English');
  const [isTestMode, setIsTestMode] = useState(false);
  const [testStartTime, setTestStartTime] = useState<number | null>(null);
  const [aiWarning, setAiWarning] = useState(false);
  const [isLectureMode, setIsLectureMode] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [voiceSample, setVoiceSample] = useState<File | null>(null);
  const [wrongQuestions, setWrongQuestions] = useState<string[]>([]);
  const [chaptersCompleted, setChaptersCompleted] = useState(4);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [autism, setAutism] = useState<AutismSettings>({
    enabled: false,
    soundLevel: 50,
    bgAudio: true,
    colorIntensity: 'neutral',
    animationLevel: 'normal',
    theme: 'standard',
    predictableUI: false,
    stepByStep: false,
    visualStructure: false,
    focusLock: false,
    repetitionMode: false,
    lowSocialPressure: false,
    gameElements: true,
  });
  const [currentStep, setCurrentStep] = useState(0);
  const [lectureContent, setLectureContent] = useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [quizActive, setQuizActive] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [socket, setSocket] = useState<any>(null);
  const [activeSquads, setActiveSquads] = useState<any[]>([]);
  const [activeUsers, setActiveUsers] = useState<any[]>([]);
  const [attentionLevel, setAttentionLevel] = useState(92);
  const [detectedState, setDetectedState] = useState('NORMAL');
  const [focusHistory, setFocusHistory] = useState<{ time: string, level: number }[]>([
    { time: '08:00', level: 85 },
    { time: '10:00', level: 95 },
    { time: '12:00', level: 70 },
    { time: '14:00', level: 88 },
  ]);

  // --- Refs ---
  const videoRef = useRef<HTMLVideoElement>(null);

  // --- Effects ---
  useEffect(() => {
    if (isCameraOn && isCameraAllowed && videoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => { if (videoRef.current) videoRef.current.srcObject = stream; })
        .catch(err => console.error("Camera error:", err));
    } else if ((!isCameraOn || !isCameraAllowed) && videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  }, [isCameraOn, isCameraAllowed]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && (isTestMode || isLectureMode)) {
        setTabSwitchCount(prev => prev + 1);
        alert("⚠️ SECURITY ALERT: Tab switching is prohibited during active sessions!");
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isTestMode, isLectureMode]);

  const startLecture = async () => {
    setIsConverting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a short, engaging lecture about the following topic. Keep it under 300 words. Topic: ${notes || "Space Exploration"}`,
      });
      setLectureContent(response.text || "No lecture content generated.");
      
      // Generate Quiz
      const quizResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate 3 multiple choice questions based on this lecture: ${response.text}. Output as a JSON array of objects with { question, options: [4 strings], correctIndex }.`,
        config: { responseMimeType: "application/json" }
      });
      try {
        setQuizQuestions(JSON.parse(quizResponse.text || "[]"));
      } catch (e) {
        console.error("Quiz parse error", e);
      }
    } catch (e) {
      console.error("Lecture generation error", e);
    }
    setIsConverting(false);
  };

  const handleQuizSubmit = (answers: number[]) => {
    let score = 0;
    answers.forEach((ans, i) => {
      if (ans === quizQuestions[i].correctIndex) score++;
    });
    setQuizScore(score);
    setQuizActive(false);
    setXp(prev => prev + score * 50);
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  // Socket.io connection
  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('join_lobby', { name: 'Neo Learner', avatar: avatar.color });
    });

    newSocket.on('active_squads', (squads) => setActiveSquads(squads));
    newSocket.on('active_users', (users) => setActiveUsers(users));

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Attention Level Simulation/Analysis
  useEffect(() => {
    if (isCameraOn && isCameraAllowed) {
      const interval = setInterval(() => {
        // Simulate AI analysis of facial expressions
        const states = ['FOCUSED', 'TIRED', 'DISTRACTED', 'SLEEPY'];
        const newState = states[Math.floor(Math.random() * states.length)];
        setDetectedState(newState);
        
        let level = 90;
        if (newState === 'TIRED') level = 65;
        if (newState === 'DISTRACTED') level = 40;
        if (newState === 'SLEEPY') level = 20;
        if (newState === 'FOCUSED') level = 95;
        
        setAttentionLevel(prev => {
          const target = level;
          return prev + (target - prev) * 0.2;
        });

        if (level < 30) setShowBreakAlert(true);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isCameraOn, isCameraAllowed]);

  // Voice Commands
  useEffect(() => {
    if (isMicOn) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        console.error("Speech Recognition not supported");
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const command = event.results[event.results.length - 1][0].transcript.toLowerCase();
        console.log("Voice Command Received:", command);
        
        if (command.includes("launch") || command.includes("start") || command.includes("roadmap")) setActiveMode('roadmap');
        if (command.includes("converter")) setActiveMode('converter');
        if (command.includes("report")) setActiveMode('report');
        if (command.includes("home")) setActiveMode('home');
        if (command.includes("break")) setActiveMode('minigame');
        if (command.includes("timetable")) setActiveMode('timetable');
        if (command.includes("test")) {
          setActiveMode('lecture');
          setIsTestMode(true);
          setIsCameraOn(true);
          setTestStartTime(Date.now());
          setAiWarning(false);
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event.error);
        if (event.error === 'no-speech') {
          // Restart if it timed out
          try { recognition.start(); } catch(e) {}
        }
      };
      
      try {
        recognition.start();
      } catch (e) {
        console.error("Failed to start recognition:", e);
      }
      return () => {
        try { recognition.stop(); } catch(e) {}
      };
    }
  }, [isMicOn]);

  // --- Handlers ---
  const handleVoiceSampleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setVoiceSample(file);
  };
  const handleLevelComplete = (id: number) => {
    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
    setXp(prev => prev + 500);
    setLevel(prev => prev + 1);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    if (file.type.startsWith('image/')) {
      reader.onload = (e) => {
        setImageData(e.target?.result as string);
        setMimeType(file.type);
        setNotes(''); // Clear text notes if image is uploaded
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = (e) => {
        setNotes(e.target?.result as string);
        setImageData(null);
        setMimeType(null);
      };
      reader.readAsText(file);
    }
  };

  const translateContent = async (lang: string) => {
    if (!convertedContent) return;
    setIsConverting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Translate the following content to ${lang}. Keep the formatting (Markdown/JSON) exactly the same.\n\nContent:\n${convertedContent.originalData || convertedContent.data}`,
      });
      setConvertedContent({ 
        ...convertedContent, 
        data: response.text || '', 
        originalData: convertedContent.originalData || convertedContent.data 
      });
      setTargetLang(lang);
    } catch (e) {
      console.error("Translation error", e);
    }
    setIsConverting(false);
  };

  const startConversion = async (mode: 'meme' | 'story' | 'podcast' | '3d' | 'timetable') => {
    setIsConverting(true);
    setPodcastAudio(null);
    try {
      const res = await convertNotes(imageData ? "(Image Content)" : notes, mode, imageData || undefined, mimeType || undefined);
      setConvertedContent({ type: mode, data: res, originalData: res });

      if (mode === 'podcast') {
        console.log("Generating podcast audio for script:", res);
        const audioBase64 = await generatePodcastAudio(res);
        if (audioBase64) {
          console.log("Audio generated successfully");
          setPodcastAudio(`data:audio/mp3;base64,${audioBase64}`);
        } else {
          console.error("No audio data returned from Gemini");
        }
      }
    } catch (err) {
      console.error("Conversion error:", err);
    } finally {
      setIsConverting(false);
    }
  };

  const renderTimetable = () => (
    <div className="p-8 max-w-4xl mx-auto space-y-8 relative z-10">
      <h2 className="text-4xl font-black flex items-center gap-4">
        <BarChart3 className="w-10 h-10 text-indigo-400" />
        STUDY TIMETABLE
      </h2>
      
      {timetable.length === 0 ? (
        <div className="bg-white/5 p-12 rounded-[3rem] border border-white/10 text-center space-y-6">
          <p className="text-white/40">No timetable generated yet. Upload notes to create one!</p>
          <button 
            onClick={() => setActiveMode('converter')}
            className="px-8 py-4 bg-indigo-600 rounded-2xl font-bold"
          >
            Go to Converter
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {timetable.map((item, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`p-6 rounded-2xl border flex items-center justify-between ${
                item.type === 'study' ? 'bg-indigo-500/10 border-indigo-500/30' : 
                item.type === 'break' ? 'bg-emerald-500/10 border-emerald-500/30' : 
                'bg-amber-500/10 border-amber-500/30'
              }`}
            >
              <div className="flex items-center gap-6">
                <span className="font-mono text-indigo-400">{item.time}</span>
                <div>
                  <h4 className="font-bold">{item.activity}</h4>
                  <p className="text-xs text-white/40">{item.duration} mins • {item.type.toUpperCase()}</p>
                </div>
              </div>
              <div className={`w-3 h-3 rounded-full ${
                item.type === 'study' ? 'bg-indigo-500' : 
                item.type === 'break' ? 'bg-emerald-500' : 
                'bg-amber-500'
              }`} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );

  const renderHome = () => (
    <div className="p-12 max-w-6xl mx-auto flex flex-col items-center justify-center min-h-[80vh] text-center space-y-12 relative z-10">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="space-y-4"
      >
        <h1 className="text-8xl font-black tracking-tighter italic bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent">
          CONCEPTSHIP
        </h1>
        <p className="text-2xl text-white/40 font-light tracking-widest uppercase">Navigate the Nebula of Knowledge</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl">
        {[
          { id: 'roadmap', title: 'Mission Control', icon: MapIcon, desc: 'Your learning journey across the stars' },
          { id: 'converter', title: 'Matter Transmuter', icon: RefreshCw, desc: 'Convert notes into cosmic insights' },
          { id: 'clan', title: 'Star Fleet', icon: Users, desc: 'Collaborate with fellow space travelers' },
        ].map(item => (
          <motion.button
            key={item.id}
            whileHover={{ y: -10, scale: 1.02 }}
            onClick={() => setActiveMode(item.id as Mode)}
            className="bg-white/5 border border-white/10 p-8 rounded-[3rem] text-left group hover:border-indigo-500/50 transition-all"
          >
            <div className="w-16 h-16 bg-indigo-600/20 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-indigo-600 transition-all">
              <item.icon className="w-8 h-8 text-indigo-400 group-hover:text-white" />
            </div>
            <h3 className="text-2xl font-bold mb-2">{item.title}</h3>
            <p className="text-sm text-white/40">{item.desc}</p>
          </motion.button>
        ))}
      </div>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setActiveMode('roadmap')}
        className="px-12 py-6 bg-indigo-600 rounded-full font-black text-xl shadow-[0_0_50px_rgba(99,102,241,0.5)] hover:shadow-[0_0_80px_rgba(99,102,241,0.8)] transition-all"
      >
        INITIATE LAUNCH
      </motion.button>

      <div className="flex gap-4">
        <button 
          onClick={() => setIsMicOn(!isMicOn)}
          className={`px-6 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all ${isMicOn ? 'bg-emerald-500 text-white animate-pulse' : 'bg-white/10 text-white/60 hover:bg-white/20'}`}
        >
          <Mic className="w-5 h-5" />
          {isMicOn ? 'VOICE MODE ACTIVE' : 'ACTIVATE VOICE COMMANDS (FOR BLIND)'}
        </button>
      </div>
    </div>
  );
  const renderRoadmap = () => {
    const levels: Level[] = [
      { id: 1, title: 'Introduction to Quantum', type: 'lecture', completed: true, locked: false },
      { id: 2, title: 'Wave-Particle Duality', type: 'lecture', completed: false, locked: false },
      { id: 3, title: 'Schrödinger\'s Quiz', type: 'quiz', completed: false, locked: true },
      { id: 4, title: 'The Singularity Boss', type: 'boss', completed: false, locked: true },
    ];

    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h2 className="text-4xl font-black mb-12 flex items-center gap-4">
          <MapIcon className="w-10 h-10 text-indigo-400" />
          LEARNING GALAXY
        </h2>
        <div className="relative">
          <div className="absolute left-1/2 top-0 bottom-0 w-1 bg-white/5 -translate-x-1/2" />
          <div className="space-y-24 relative">
            {levels.map((lvl, i) => (
              <motion.div 
                key={lvl.id}
                initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                className={`flex items-center gap-8 ${i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}
              >
                <div className={`flex-1 text-right ${i % 2 === 0 ? 'text-right' : 'text-left'}`}>
                  <h3 className="text-2xl font-bold">{lvl.title}</h3>
                  <p className="text-white/40 uppercase text-sm tracking-widest">{lvl.type}</p>
                </div>
                <button 
                  onClick={() => {
                    setActiveMode('lecture');
                    setIsLectureMode(true);
                  }}
                  className={`w-20 h-20 rounded-full flex items-center justify-center border-4 transition-all
                    ${lvl.completed ? 'bg-emerald-500 border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.5)]' : 
                      lvl.locked ? 'bg-white/5 border-white/10 opacity-50 cursor-not-allowed' : 
                      'bg-indigo-600 border-indigo-400 animate-pulse shadow-[0_0_20px_rgba(99,102,241,0.5)]'}
                  `}
                >
                  {lvl.locked ? <Lock /> : lvl.completed ? <Trophy /> : <Play />}
                </button>
                <div className="flex-1" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderLecture = () => {
    const steps = [
      "Quantum entanglement is a physical phenomenon that occurs when a pair or group of particles is generated.",
      "They interact or share spatial proximity in a way such that the quantum state of each particle cannot be described independently.",
      "The state of the whole system is defined, even when the particles are separated by a large distance."
    ];

    return (
      <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8 h-full relative z-10">
        <div className="lg:col-span-2 space-y-6">
          {!autism.focusLock && (
            <div className="aspect-video bg-black/40 rounded-3xl border border-white/10 flex items-center justify-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <Play className="w-20 h-20 text-white/20 group-hover:text-white/80 transition-all cursor-pointer" />
              <div className="absolute bottom-6 left-6 right-6 flex justify-between items-center">
                <div className="flex gap-4">
                  <button className="p-3 bg-white/10 rounded-xl hover:bg-white/20"><Pause /></button>
                  <button className="p-3 bg-white/10 rounded-xl hover:bg-white/20"><RefreshCw /></button>
                </div>
                <div className="flex items-center gap-4 bg-black/40 px-4 py-2 rounded-xl border border-white/10">
                  <Eye className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-mono">EYE TRACKING ACTIVE</span>
                </div>
              </div>
            </div>
          )}
          
          <div className={`p-8 rounded-[3rem] border transition-all ${autism.enabled ? 'bg-white border-gray-200 shadow-sm' : 'bg-white/5 border-white/10'}`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">{isTestMode ? 'Active Test Session' : 'Learning Module'}</h3>
              {isTestMode ? (
                <div className="px-3 py-1 bg-red-500/20 border border-red-500/50 rounded-lg text-[10px] font-bold text-red-400 animate-pulse">
                  AI DETECTION ACTIVE
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  {autism.enabled && (
                    <div className="flex items-center gap-2 px-3 py-1 bg-blue-100 rounded-full text-[10px] font-bold text-blue-600">
                      <Zap className="w-3 h-3" />
                      STEP {currentStep + 1} OF {steps.length}
                    </div>
                  )}
                  {!autism.enabled && (
                    <div className="flex gap-2">
                      {['English', 'Spanish', 'Hindi', 'French'].map(l => (
                        <button 
                          key={l}
                          onClick={() => setLanguage(l)}
                          className={`px-3 py-1 rounded-lg text-xs ${language === l ? 'bg-indigo-500' : 'bg-white/5'}`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {isTestMode ? (
              <div className="space-y-6">
                <div className={`p-8 rounded-[2.5rem] border relative ${autism.enabled ? 'bg-gray-50 border-gray-200' : 'bg-black/40 border-white/5'}`}>
                  <div className="absolute top-6 right-6 flex flex-col items-center gap-2">
                    <div 
                      className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
                      style={{ backgroundColor: avatar.color }}
                    >
                      <User className="w-6 h-6 text-white/80" />
                    </div>
                    <span className="text-[8px] font-bold text-white/40 uppercase">Avatar Watch</span>
                  </div>
                  <p className="text-lg font-bold mb-6 pr-20">Question 1: Explain the observer effect in quantum mechanics.</p>
                  
                  {autism.enabled ? (
                    <div className="space-y-4">
                      <p className="text-sm text-gray-500 italic">Guided Prompt: "The observer effect means that the act of ___ an object will ___ its state."</p>
                      <input 
                        type="text"
                        placeholder="Fill in the blanks..."
                        className="w-full bg-white rounded-xl p-4 border border-gray-300 focus:border-blue-500 outline-none"
                      />
                    </div>
                  ) : (
                    <textarea 
                      placeholder="Type your answer here..."
                      className="w-full h-32 bg-white/5 rounded-xl p-4 border border-white/10 focus:border-indigo-500 outline-none"
                      onPaste={(e) => {
                        e.preventDefault();
                        alert("🚫 PASTE DETECTED: Manual input required!");
                      }}
                    />
                  )}
                  
                  <div className="mt-6 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-white/40">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Time Elapsed: {((Date.now() - (testStartTime || 0)) / 1000).toFixed(0)}s</span>
                    </div>
                    <button 
                      onClick={() => {
                        const duration = (Date.now() - (testStartTime || 0)) / 1000;
                        if (duration < 5) {
                          setAiWarning(true);
                        } else {
                          alert(`Answer submitted! Time taken: ${duration.toFixed(1)}s`);
                          setIsTestMode(false);
                          setTestStartTime(null);
                        }
                      }}
                      className={`px-8 py-3 rounded-xl font-bold ${autism.enabled ? 'bg-blue-600 text-white' : 'bg-indigo-600 text-white'}`}
                    >
                      Submit Answer
                    </button>
                  </div>
                </div>
                {aiWarning && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-red-600/20 border border-red-600 rounded-xl flex items-center gap-3"
                  >
                    <AlertCircle className="text-red-500" />
                    <p className="text-xs font-bold text-red-400">
                      ⚠️ AI USAGE SUSPECTED: Answer submitted too quickly. This incident has been logged.
                    </p>
                  </motion.div>
                )}
              </div>
            ) : (
              <div className="space-y-8">
                {autism.stepByStep ? (
                  <div className="space-y-6">
                    <motion.p 
                      key={currentStep}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="text-xl leading-relaxed font-medium text-gray-700"
                    >
                      {steps[currentStep]}
                    </motion.p>
                    <div className="flex gap-4">
                      <button 
                        disabled={currentStep === 0}
                        onClick={() => setCurrentStep(prev => prev - 1)}
                        className="px-6 py-2 bg-gray-100 rounded-xl text-xs font-bold disabled:opacity-30"
                      >
                        PREVIOUS STEP
                      </button>
                      <button 
                        onClick={() => {
                          if (currentStep < steps.length - 1) setCurrentStep(prev => prev + 1);
                          else alert("Module Complete!");
                        }}
                        className="px-6 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
                      >
                        {currentStep === steps.length - 1 ? 'FINISH MODULE' : 'NEXT STEP'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {autism.visualStructure ? (
                      <div className="space-y-4">
                        {steps.map((s, i) => (
                          <div key={i} className="flex gap-4 items-start p-4 bg-blue-50 rounded-2xl border border-blue-100">
                            <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
                              {i + 1}
                            </div>
                            <p className="text-sm font-medium text-blue-900">{s}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className={`${autism.enabled ? 'text-gray-600' : 'text-white/60'} leading-relaxed italic text-lg`}>
                        "{steps.join(' ')}"
                      </p>
                    )}
                    {autism.repetitionMode && (
                      <button 
                        onClick={() => alert("Replaying explanation in the same way...")}
                        className="flex items-center gap-2 text-xs font-bold text-blue-500 hover:underline"
                      >
                        <RefreshCw className="w-3 h-3" />
                        EXPLAIN SAME WAY AGAIN
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {autism.enabled && (
            <SensoryControlPanel settings={autism} onChange={setAutism} />
          )}
          
          <div className={`p-6 rounded-[2rem] border ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
            <h4 className={`text-sm font-bold uppercase tracking-widest mb-4 ${autism.enabled ? 'text-gray-400' : 'text-white/40'}`}>Focus Monitor</h4>
            <div className={`aspect-square rounded-2xl overflow-hidden relative border ${autism.enabled ? 'bg-gray-100 border-gray-200' : 'bg-black border-white/10'}`}>
              {isCameraOn && isCameraAllowed ? (
                <video ref={videoRef} autoPlay muted className="w-full h-full object-cover grayscale opacity-50" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                  <Camera className={`w-12 h-12 ${autism.enabled ? 'text-gray-300' : 'text-white/10'}`} />
                  <button 
                    onClick={() => {
                      setIsCameraAllowed(true);
                      setIsCameraOn(true);
                    }}
                    className={`px-4 py-2 rounded-xl text-sm font-bold ${autism.enabled ? 'bg-gray-200 text-gray-600' : 'bg-indigo-500 text-white'}`}
                  >
                    Enable Camera
                  </button>
                </div>
              )}
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span>Attention Level ({detectedState})</span>
                <span className={attentionLevel < 40 ? 'text-red-500' : 'text-emerald-500'}>{Math.round(attentionLevel)}%</span>
              </div>
              <div className={`w-full h-2 rounded-full ${autism.enabled ? 'bg-gray-100' : 'bg-white/5'}`}>
                <motion.div 
                  animate={{ width: `${attentionLevel}%` }}
                  className={`h-full rounded-full ${attentionLevel < 40 ? 'bg-red-500' : 'bg-emerald-500'}`} 
                />
              </div>
            </div>
          </div>

          {!autism.focusLock && (
            <div className={`p-6 rounded-[2rem] border ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
              <h4 className={`text-sm font-bold uppercase tracking-widest mb-4 ${autism.enabled ? 'text-gray-400' : 'text-white/40'}`}>Quick Tools</h4>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => {
                    setActiveMode('lecture');
                    setIsTestMode(true);
                    setIsCameraOn(true);
                    setTestStartTime(Date.now());
                    setAiWarning(false);
                  }}
                  className="flex flex-col items-center gap-2 p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition-all border border-red-500/30"
                >
                  <AlertCircle className="w-6 h-6 text-red-400" />
                  <span className="text-xs">Start Test</span>
                </button>
                <button 
                  onClick={() => setIsMicOn(!isMicOn)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-all ${isMicOn ? 'bg-indigo-500/20 border border-indigo-500' : 'bg-white/5'}`}
                >
                  <Mic className={`w-6 h-6 ${isMicOn ? 'text-indigo-400' : ''}`} />
                  <span className="text-xs">Voice Cmd</span>
                </button>
                <button className="flex flex-col items-center gap-2 p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition-all">
                  <Sparkles className="w-6 h-6 text-amber-400" />
                  <span className="text-xs">Simplify</span>
                </button>
                <button 
                  onClick={() => setActiveMode('minigame')}
                  className="flex flex-col items-center gap-2 p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition-all"
                >
                  <Gamepad2 className="w-6 h-6 text-emerald-400" />
                  <span className="text-xs">Break</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderConverter = () => (
    <div className="p-8 max-w-5xl mx-auto space-y-8 relative z-10">
      <div className="text-center space-y-4">
        <h2 className={`text-5xl font-black tracking-tighter italic ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>CONCEPT CONVERTER</h2>
        <p className={autism.enabled ? 'text-gray-400' : 'text-white/40'}>Upload your boring notes and turn them into magic.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className={`p-8 rounded-[3rem] border-2 border-dashed flex flex-col items-center justify-center gap-4 transition-all cursor-pointer relative overflow-hidden ${autism.enabled ? 'bg-white border-gray-200 hover:border-blue-500/50' : 'bg-white/5 border-white/10 hover:border-indigo-500/50'}`}>
            <input 
              type="file" 
              className="absolute inset-0 opacity-0 cursor-pointer z-10" 
              onChange={handleFileUpload}
            />
            {imageData ? (
              <img src={imageData} alt="Preview" className="absolute inset-0 w-full h-full object-contain opacity-40" />
            ) : (
              <FileText className={`w-16 h-16 ${autism.enabled ? 'text-gray-200' : 'text-white/20'}`} />
            )}
            <p className={`text-sm font-bold relative z-20 ${autism.enabled ? 'text-gray-400' : 'text-white'}`}>
              {imageData ? 'Image Ready ✓' : 'Drop PDF, TXT or Images'}
            </p>
          </div>
          <div className="relative">
            <textarea 
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setImageData(null);
                setMimeType(null);
              }}
              placeholder="Or paste your notes here..."
              className={`w-full h-64 rounded-[2.5rem] p-8 border outline-none resize-none transition-all ${autism.enabled ? 'bg-white border-gray-200 focus:border-blue-500 text-gray-700' : 'bg-white/5 border-white/10 focus:border-indigo-500 text-white'}`}
            />
            {imageData && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-[2.5rem] flex items-center justify-center p-6 text-center">
                <p className="text-sm font-bold text-indigo-300">Image mode active. Text notes disabled.</p>
              </div>
            )}
            {(notes || imageData) && (
              <div className="absolute top-4 right-4 z-20">
                <div className="bg-black/60 backdrop-blur-md p-4 rounded-2xl border border-white/10 scale-75 origin-top-right">
                  <p className="text-[10px] font-bold text-indigo-400 mb-2 uppercase tracking-widest">3D Preview Active</p>
                  <Cuboid3D />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <h3 className={`text-xl font-bold ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>Choose Output Format</h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              { id: 'meme', icon: Ghost, label: 'Meme Pack', color: 'text-purple-400', hideInAutism: true },
              { id: 'story', icon: Sparkles, label: 'Story Mode', color: 'text-amber-400' },
              { id: 'podcast', icon: Volume2, label: 'Podcast', color: 'text-emerald-400' },
              { id: '3d', icon: Brain, label: '3D Model', color: 'text-blue-400' },
              { id: 'timetable', icon: BarChart3, label: 'Timetable', color: 'text-indigo-400' },
            ].filter(m => !autism.focusLock || !m.hideInAutism).map(item => (
              <div key={item.id} className="space-y-2">
                <button 
                  onClick={async () => {
                    if (item.id === 'timetable') {
                      setIsConverting(true);
                      const res = await convertNotes(notes, 'timetable', imageData || undefined, mimeType || undefined);
                      try {
                        setTimetable(JSON.parse(res));
                        setActiveMode('timetable');
                      } catch(e) { console.error("Timetable parse error", e); }
                      setIsConverting(false);
                    } else {
                      startConversion(item.id as any);
                    }
                  }}
                  disabled={(!notes && !imageData) || isConverting}
                  className={`w-full p-6 rounded-[2rem] border transition-all flex flex-col items-center gap-4 disabled:opacity-50 ${autism.enabled ? 'bg-white border-gray-200 hover:bg-gray-50' : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-indigo-500/50'}`}
                >
                  <item.icon className={`w-10 h-10 ${item.color}`} />
                  <span className={`font-bold ${autism.enabled ? 'text-gray-600' : 'text-white'}`}>{item.label}</span>
                </button>
                {item.id === 'podcast' && (
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="audio/*" 
                      onChange={handleVoiceSampleUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <p className="text-[10px] text-center text-white/40 hover:text-white/60">
                      {voiceSample ? 'Sample Loaded ✓' : 'Upload Voice Sample'}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
          
          {isConverting && (
            <div className="p-8 bg-indigo-500/10 rounded-3xl border border-indigo-500/20 flex flex-col items-center gap-4">
              <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin" />
              <p className="text-sm font-bold animate-pulse">AI IS RESTRUCTURING REALITY...</p>
            </div>
          )}

          {convertedContent && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-8 rounded-[3rem] border ${autism.enabled ? 'bg-white border-gray-200' : 'bg-emerald-500/10 border-emerald-500/20'}`}
            >
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-bold uppercase tracking-widest text-emerald-400">Ready!</h4>
                <div className="flex gap-2">
                  <select 
                    value={targetLang}
                    onChange={(e) => translateContent(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-lg text-[10px] px-2 py-1 outline-none text-white"
                  >
                    {['English', 'Hindi', 'Spanish', 'French', 'German', 'Japanese'].map(l => (
                      <option key={l} value={l} className="bg-gray-900">{l}</option>
                    ))}
                  </select>
                  <button onClick={() => setConvertedContent(null)} className="text-xs opacity-40 hover:opacity-100">Clear</button>
                </div>
              </div>
              <div className={`max-h-64 overflow-y-auto text-sm prose prose-invert ${autism.enabled ? 'text-gray-700' : 'text-white/80'}`}>
                {convertedContent.type === '3d' && <Cuboid3D />}
                <Markdown>{convertedContent.data}</Markdown>
              </div>
              {convertedContent.type === 'podcast' && podcastAudio && (
                <div className={`mt-6 p-6 rounded-2xl border ${autism.enabled ? 'bg-gray-50 border-gray-200' : 'bg-black/40 border-white/10'}`}>
                  <div className="flex items-center gap-4 mb-4">
                    <Volume2 className="text-emerald-400 w-5 h-5" />
                    <span className="text-xs font-bold uppercase tracking-widest">Audio Podcast Ready</span>
                  </div>
                  <audio controls src={podcastAudio} className="w-full h-10" />
                  {voiceSample && (
                    <p className="text-[10px] text-emerald-400/60 mt-2 italic">
                      ✨ Voice profile applied from uploaded sample
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );

  const renderClan = () => (
    <div className="p-12 max-w-4xl mx-auto space-y-12 relative z-10">
      <h2 className={`text-6xl font-black tracking-tighter italic ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>STAR FLEET</h2>
      
      {autism.lowSocialPressure ? (
        <div className={`p-12 rounded-[3rem] border text-center ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
          <p className={`italic ${autism.enabled ? 'text-gray-400' : 'text-white/40'}`}>"Social pressure mode is disabled. Focus on your own journey, Commander."</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className={`p-8 rounded-[3rem] border ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
            <h3 className={`text-xl font-bold mb-8 flex items-center gap-2 ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>
              <Users className="text-indigo-400" />
              ACTIVE PILOTS ({activeUsers.length})
            </h3>
            <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
              {activeUsers.map(u => (
                <div key={u.id} className={`flex items-center justify-between p-4 rounded-2xl border ${autism.enabled ? 'bg-gray-50 border-gray-100' : 'bg-white/5 border-white/5'}`}>
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full" style={{ backgroundColor: u.avatar }} />
                    <span className={`font-bold ${autism.enabled ? 'text-gray-700' : 'text-white'}`}>{u.name}</span>
                  </div>
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                </div>
              ))}
            </div>
          </div>

          <div className={`p-8 rounded-[3rem] border ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
            <h3 className={`text-xl font-bold mb-8 flex items-center gap-2 ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>
              <Trophy className="text-amber-400" />
              ACTIVE SQUADS ({activeSquads.length})
            </h3>
            <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
              {activeSquads.length === 0 ? (
                <p className="text-sm text-white/20 italic">No squads active. Create one!</p>
              ) : (
                activeSquads.map(s => (
                  <div key={s.id} className={`flex items-center justify-between p-4 rounded-2xl border ${autism.enabled ? 'bg-gray-50 border-gray-100' : 'bg-white/5 border-white/5'}`}>
                    <div>
                      <span className={`font-bold block ${autism.enabled ? 'text-gray-700' : 'text-white'}`}>{s.name}</span>
                      <span className="text-[10px] text-white/40">{s.members.length} members</span>
                    </div>
                    <button 
                      onClick={() => socket.emit('join_squad', s.id)}
                      className="px-3 py-1 bg-indigo-600 rounded-lg text-[10px] font-bold"
                    >
                      JOIN
                    </button>
                  </div>
                ))
              )}
            </div>
            <button 
              onClick={() => {
                const name = prompt("Enter Squad Name:");
                if (name) socket.emit('create_squad', name);
              }}
              className="mt-6 w-full py-4 bg-indigo-600 rounded-2xl font-bold hover:bg-indigo-500 transition-all"
            >
              CREATE SQUAD
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const renderMiniGame = () => (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-8">
      <div className="max-w-2xl w-full bg-indigo-600 rounded-[3rem] p-12 text-center space-y-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-white/20">
          <motion.div 
            initial={{ width: '100%' }}
            animate={{ width: 0 }}
            transition={{ duration: 60, ease: 'linear' }}
            onAnimationComplete={() => setActiveMode('roadmap')}
            className="h-full bg-white"
          />
        </div>
        <h2 className="text-6xl font-black italic">BRAIN BREAK!</h2>
        <p className="text-xl text-indigo-100">Tap the ghosts to recharge your energy!</p>
        <div className="aspect-video bg-indigo-900/50 rounded-3xl border-4 border-white/20 flex items-center justify-center relative">
          <motion.div 
            animate={{ 
              x: [0, 100, -100, 50, -50, 0],
              y: [0, -50, 50, -100, 100, 0]
            }}
            transition={{ repeat: Infinity, duration: 2 }}
            onClick={() => {
              setEnergy(prev => Math.min(100, prev + 5));
              setFatigue(prev => Math.max(0, prev - 5));
            }}
            className="cursor-pointer"
          >
            <Ghost className="w-24 h-24 text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.5)]" />
          </motion.div>
        </div>
        <button 
          onClick={() => setActiveMode('roadmap')}
          className="px-8 py-4 bg-white text-indigo-600 rounded-2xl font-black hover:scale-105 transition-all"
        >
          I'M RECHARGED
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen font-sans selection:bg-indigo-500/30 overflow-x-hidden relative transition-all duration-500
      ${autism.enabled ? (
        autism.theme === 'calm' ? 'bg-[#f0f4f8] text-[#2d3748]' : 
        autism.theme === 'high-contrast' ? 'bg-white text-black' : 'bg-gray-100 text-gray-900'
      ) : 'bg-[#050505] text-white'}
    `}>
      {!autism.enabled && <Starfield />}
      {!autism.enabled && <Spaceship />}
      <CursorAnimation />

      {/* Autism Mode Switcher */}
      <div className="fixed top-0 left-0 right-0 h-1 z-[60] flex">
        <button 
          onClick={() => setAutism({ ...autism, enabled: false })}
          className={`flex-1 h-full transition-all ${!autism.enabled ? 'bg-indigo-500' : 'bg-transparent'}`}
        />
        <button 
          onClick={() => setAutism({ ...autism, enabled: true })}
          className={`flex-1 h-full transition-all ${autism.enabled ? 'bg-emerald-500' : 'bg-transparent'}`}
        />
      </div>
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex gap-2 bg-black/40 backdrop-blur-md p-1 rounded-full border border-white/10">
        <button 
          onClick={() => setAutism({ ...autism, enabled: false })}
          className={`px-6 py-2 rounded-full text-xs font-bold transition-all ${!autism.enabled ? 'bg-indigo-500 text-white' : 'text-white/40'}`}
        >
          NORMAL MODE
        </button>
        <button 
          onClick={() => setAutism({ ...autism, enabled: true })}
          className={`px-6 py-2 rounded-full text-xs font-bold transition-all ${autism.enabled ? 'bg-emerald-500 text-white' : 'text-white/40'}`}
        >
          🌈 AUTISM MODE
        </button>
      </div>
      
      {/* --- Sidebar --- */}
      <nav className="fixed left-0 top-0 bottom-0 w-24 bg-black/40 border-right border-white/5 flex flex-col items-center py-8 gap-8 z-40">
        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.5)] mb-8 cursor-pointer" onClick={() => {
          setActiveMode('home');
          setIsLectureMode(false);
          setIsTestMode(false);
        }}>
          <Zap className="w-6 h-6 fill-white" />
        </div>
        {[
          { id: 'home', icon: Home },
          { id: 'roadmap', icon: MapIcon },
          { id: 'converter', icon: RefreshCw },
          { id: 'clan', icon: Users },
          { id: 'pomodoro', icon: Timer },
          { id: 'timetable', icon: BarChart3 },
          { id: 'report', icon: BarChart3 },
          { id: 'profile', icon: User },
        ].map(item => (
          <button 
            key={item.id}
            onClick={() => {
              setActiveMode(item.id as any);
              setIsLectureMode(false);
              setIsTestMode(false);
            }}
            className={`p-4 rounded-2xl transition-all ${activeMode === item.id ? 'bg-white/10 text-indigo-400' : 'text-white/20 hover:text-white/60'}`}
          >
            <item.icon className="w-6 h-6" />
          </button>
        ))}
        <div className="mt-auto flex flex-col gap-4">
          <button onClick={() => setIsMuted(!isMuted)} className="p-4 text-white/20 hover:text-white/60">
            {isMuted ? <Volume2 className="opacity-20" /> : <Volume2 />}
          </button>
          <button className="p-4 text-white/20 hover:text-white/60"><Settings /></button>
        </div>
      </nav>

      {/* --- Header --- */}
      <header className="fixed top-0 left-24 right-0 h-20 bg-black/40 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-12 z-30">
        <div className="flex items-center gap-12">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
              <User className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-widest">Commander</p>
              <p className="font-bold">Neo Learner</p>
            </div>
          </div>
          <div className="h-8 w-px bg-white/5" />
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500" />
              <span className="font-black text-xl">{streak}</span>
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span className="font-black text-xl">{xp} XP</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-8 w-96">
          <div className="flex-1 space-y-1">
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-white/40">
              <span>{autism.enabled ? 'Energy Status' : 'Mental Energy'}</span>
              <span className={energy < 30 ? 'text-red-400' : 'text-emerald-400'}>{Math.round(energy)}%</span>
            </div>
            <EnergyBar energy={energy} autism={autism} />
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setLearningSpeed('slow')}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold border transition-all ${learningSpeed === 'slow' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'border-white/5 text-white/20'}`}
            >
              SLOW
            </button>
            <button 
              onClick={() => setLearningSpeed('medium')}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold border transition-all ${learningSpeed === 'medium' ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' : 'border-white/5 text-white/20'}`}
            >
              MED
            </button>
            <button 
              onClick={() => setLearningSpeed('fast')}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold border transition-all ${learningSpeed === 'fast' ? 'bg-red-500/20 border-red-500 text-red-400' : 'border-white/5 text-white/20'}`}
            >
              FAST
            </button>
          </div>
        </div>
      </header>

      {/* --- Main Content --- */}
      <main className="pl-24 pt-20 h-screen overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeMode}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            className="min-h-full"
          >
            {activeMode === 'home' && renderHome()}
            {activeMode === 'roadmap' && renderRoadmap()}
            {activeMode === 'lecture' && renderLecture()}
            {activeMode === 'converter' && renderConverter()}
            {activeMode === 'clan' && renderClan()}
            {activeMode === 'pomodoro' && <PomodoroTimer setXp={setXp} setEnergy={setEnergy} autism={autism} />}
            {activeMode === 'timetable' && renderTimetable()}
            {activeMode === 'minigame' && renderMiniGame()}
            {activeMode === 'report' && (
              <div className="p-12 max-w-5xl mx-auto space-y-12 relative z-10">
                <h2 className={`text-6xl font-black italic tracking-tighter ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>COSMIC LOG</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {[
                    { val: '12.4h', label: 'Focus Time', color: 'text-indigo-400' },
                    { val: '85%', label: 'Retention', color: 'text-emerald-400' },
                    { val: chaptersCompleted, label: 'Chapters', color: 'text-amber-400' },
                    { val: tabSwitchCount, label: 'Violations', color: 'text-red-400' },
                  ].map((stat, i) => (
                    <div key={i} className={`p-8 rounded-[2rem] border text-center ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
                      <p className={`text-4xl font-black ${stat.color}`}>{stat.val}</p>
                      <p className={`text-[10px] font-bold uppercase tracking-widest mt-2 ${autism.enabled ? 'text-gray-400' : 'text-white/40'}`}>{stat.label}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className={`p-8 rounded-[3rem] border ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
                    <h3 className={`text-xl font-bold mb-8 flex items-center gap-2 ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>
                      <Eye className="text-indigo-400" />
                      FOCUS HEATMAP
                    </h3>
                    <div className="h-48 flex items-end gap-4">
                      {focusHistory.map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-2">
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: `${h.level}%` }}
                            className={`w-full rounded-t-xl border-t-2 ${autism.enabled ? 'bg-blue-100 border-blue-400' : 'bg-indigo-500/40 border-indigo-400'}`}
                          />
                          <span className={`text-[10px] font-mono ${autism.enabled ? 'text-gray-400' : 'text-white/40'}`}>{h.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={`p-8 rounded-[3rem] border ${autism.enabled ? 'bg-blue-50 border-blue-100' : 'bg-indigo-600/10 border-indigo-500/20'}`}>
                    <h3 className={`text-xl font-bold mb-4 flex items-center gap-2 ${autism.enabled ? 'text-blue-900' : 'text-white'}`}>
                      <Brain className="text-indigo-400" />
                      AI INSIGHTS
                    </h3>
                    <p className={`leading-relaxed text-sm ${autism.enabled ? 'text-blue-800' : 'text-white/60'}`}>
                      Commander, your focus peaks during the morning hours. We recommend using the **Calm Mode** to maintain focus. Your next boss battle is scheduled for Level 4.
                    </p>
                    <button className={`mt-8 w-full py-4 rounded-2xl font-bold transition-all ${autism.enabled ? 'bg-blue-600 text-white' : 'bg-indigo-600 text-white'}`}>
                      DOWNLOAD FULL REPORT
                    </button>
                  </div>
                </div>
              </div>
            )}
            {activeMode === 'profile' && (
              <div className="p-12 max-w-4xl mx-auto space-y-12 relative z-10">
                <h2 className={`text-6xl font-black tracking-tighter ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>AVATAR LAB</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="flex flex-col items-center gap-8">
                    <div 
                      className={`w-64 h-64 rounded-[3rem] shadow-2xl flex items-center justify-center relative overflow-hidden ${autism.enabled ? 'border-4 border-gray-200' : ''}`}
                      style={{ backgroundColor: avatar.color }}
                    >
                      <User className="w-32 h-32 text-white/80" />
                      {avatar.accessory === 'glasses' && <div className="absolute top-1/3 w-24 h-4 border-4 border-white/40 rounded-full" />}
                    </div>
                    <div className="flex gap-4">
                      {['#6366f1', '#ec4899', '#10b981', '#f59e0b'].map(c => (
                        <button 
                          key={c}
                          onClick={() => setAvatar({...avatar, color: c})}
                          className="w-10 h-10 rounded-full border-2 border-white/20"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-8">
                    <div className={`p-8 rounded-[2.5rem] border ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
                      <h3 className={`text-xl font-bold mb-6 ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>Accessories</h3>
                      <div className="grid grid-cols-2 gap-4">
                        {['none', 'glasses', 'hat', 'aura'].map(acc => (
                          <button 
                            key={acc}
                            onClick={() => setAvatar({...avatar, accessory: acc})}
                            className={`p-4 rounded-2xl border transition-all uppercase text-xs font-black tracking-widest ${avatar.accessory === acc ? 'bg-indigo-500 border-indigo-400 text-white' : (autism.enabled ? 'bg-gray-50 border-gray-100 text-gray-400' : 'bg-white/5 border-white/10 text-white/40')}`}
                          >
                            {acc}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className={`p-8 rounded-[2.5rem] border ${autism.enabled ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'}`}>
                      <h3 className={`text-xl font-bold mb-4 ${autism.enabled ? 'text-gray-900' : 'text-white'}`}>Gadget Sensors</h3>
                      <div className={`flex items-center justify-between p-4 rounded-2xl border ${autism.enabled ? 'bg-blue-50 border-blue-100' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
                        <div className="flex items-center gap-3">
                          <Zap className="text-emerald-400 w-5 h-5" />
                          <span className={`text-sm font-bold ${autism.enabled ? 'text-blue-900' : 'text-white'}`}>Neural Link Connected</span>
                        </div>
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* --- Overlays --- */}
      {showBreakAlert && (
        <div className="fixed bottom-8 right-8 z-50">
          <motion.div 
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-red-600 p-6 rounded-3xl shadow-2xl flex items-center gap-6 border-4 border-red-400"
          >
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center">
              <AlertCircle className="text-red-600 w-8 h-8" />
            </div>
            <div>
              <p className="font-black text-xl">FATIGUE CRITICAL!</p>
              <p className="text-red-100 text-sm">Take a 60s break to avoid burnout.</p>
            </div>
            <button 
              onClick={() => { setShowBreakAlert(false); setActiveMode('minigame'); }}
              className="px-6 py-3 bg-white text-red-600 rounded-xl font-bold hover:scale-105 transition-all"
            >
              PLAY BREAK
            </button>
          </motion.div>
        </div>
      )}

      {/* --- "I'm Bored" Button --- */}
      <button 
        onClick={() => {
          setEnergy(prev => Math.min(100, prev + 10));
          setActiveMode('minigame');
        }}
        className="fixed bottom-8 left-32 z-30 px-6 py-3 bg-amber-500 text-black font-black rounded-2xl shadow-xl hover:scale-110 transition-all flex items-center gap-2"
      >
        <Ghost className="w-5 h-5" />
        I'M BORED
      </button>
    </div>
  );
}
