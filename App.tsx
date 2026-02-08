
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';
import { LogEntry, Message, GeneratedImage, LeoTask, MemoryEntry, BackupState, HealthMetric, WellnessState, RoutinePattern } from './types';
import { createBlob, decode, decodeAudioData } from './utils/audio';
import { ArcReactor } from './components/ArcReactor';
import { Terminal } from './components/Terminal';

const STORAGE_KEY = 'LEO_MEMORY_DB';
const TASK_STORAGE_KEY = 'LEO_TASK_DB';
const IMAGE_STORAGE_KEY = 'LEO_IMAGE_DB';
const LOCAL_LIBRARY_KEY = 'LEO_LOCAL_LIBRARY';
const BACKUP_STATUS_KEY = 'LEO_BACKUP_STATUS';
const HEALTH_KEY = 'LEO_HEALTH_DATA';
const ROUTINE_KEY = 'LEO_ROUTINE_DATA';

const App: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [transcriptions, setTranscriptions] = useState<Message[]>([]);
  const [tasks, setTasks] = useState<LeoTask[]>([]);
  const [library, setLibrary] = useState<MemoryEntry[]>([]);
  const [healthData, setHealthData] = useState<HealthMetric[]>([]);
  const [routines, setRoutines] = useState<RoutinePattern[]>([]);
  const [wellness, setWellness] = useState<WellnessState>({ mood: 'Neutral', stressLevel: 'low', lastSession: '' });
  const [backup, setBackup] = useState<BackupState>({ lastBackup: new Date().toISOString(), status: 'idle' });
  const [noiseShieldActive, setNoiseShieldActive] = useState(false);
  
  const [showImages, setShowImages] = useState(false);
  const [showTasks, setShowTasks] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showWellness, setShowWellness] = useState(false);
  const [showRoutines, setShowRoutines] = useState(false);
  
  const [isDeepThinking, setIsDeepThinking] = useState(false);

  // Audio refs
  const audioContextRef = useRef<{ input: AudioContext; output: AudioContext } | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const activeSessionRef = useRef<any>(null);
  const proactiveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const anticipationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initialization
  useEffect(() => {
    const savedLibrary = localStorage.getItem(LOCAL_LIBRARY_KEY);
    if (savedLibrary) setLibrary(JSON.parse(savedLibrary));

    const savedBackup = localStorage.getItem(BACKUP_STATUS_KEY);
    if (savedBackup) setBackup(JSON.parse(savedBackup));

    const savedTasks = localStorage.getItem(TASK_STORAGE_KEY);
    if (savedTasks) setTasks(JSON.parse(savedTasks));

    const savedImages = localStorage.getItem(IMAGE_STORAGE_KEY);
    if (savedImages) setImages(JSON.parse(savedImages));

    const savedHealth = localStorage.getItem(HEALTH_KEY);
    if (savedHealth) setHealthData(JSON.parse(savedHealth));

    const savedRoutines = localStorage.getItem(ROUTINE_KEY);
    if (savedRoutines) {
      setRoutines(JSON.parse(savedRoutines));
    } else {
      // Seed some initial patterns to demonstrate anticipation
      const initialRoutines: RoutinePattern[] = [
        { id: '1', hour: 9, minute: 0, actionType: 'task_review', description: 'Morning Protocol Review', frequency: 5 },
        { id: '2', hour: 14, minute: 30, actionType: 'exercise', description: '10-Minute Stretch Session', frequency: 3 },
        { id: '3', hour: 21, minute: 0, actionType: 'wellness_check', description: 'Nightly Bio-Sync', frequency: 12 }
      ];
      setRoutines(initialRoutines);
    }
  }, []);

  // Persist State
  useEffect(() => {
    localStorage.setItem(LOCAL_LIBRARY_KEY, JSON.stringify(library));
    localStorage.setItem(HEALTH_KEY, JSON.stringify(healthData));
    localStorage.setItem(ROUTINE_KEY, JSON.stringify(routines));
  }, [library, healthData, routines]);

  // Proactive Engine - Check for due routines
  useEffect(() => {
    anticipationTimerRef.current = setInterval(() => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      routines.forEach(routine => {
        if (routine.hour === currentHour && routine.minute === currentMinute) {
          const lastTriggeredDate = routine.lastTriggered ? new Date(routine.lastTriggered) : null;
          const isToday = lastTriggeredDate && 
            lastTriggeredDate.getDate() === now.getDate() && 
            lastTriggeredDate.getMonth() === now.getMonth();

          if (!isToday) {
            triggerProactiveAnticipation(routine);
          }
        }
      });
    }, 30000); // Check every 30 seconds

    return () => {
      if (anticipationTimerRef.current) clearInterval(anticipationTimerRef.current);
    };
  }, [routines, isActive]);

  const triggerProactiveAnticipation = (routine: RoutinePattern) => {
    addLog(`ANTICIPATION_ENGINE: Detected recurring pattern - "${routine.description}"`, "info");
    
    // Update routine last triggered
    setRoutines(prev => prev.map(r => 
      r.id === routine.id ? { ...r, lastTriggered: new Date().toISOString(), frequency: r.frequency + 1 } : r
    ));

    // If active, LEO speaks proactively
    if (isActive && activeSessionRef.current) {
      const message = `Christopher, based on our previous routines, it's time for your ${routine.description}. Shall we begin?`;
      addLog(`PROACTIVE_MSG: LEO is initiating ${routine.actionType} suggestion.`, "success");
      saveToLibrary(message, 'leo');
      // In real implementation, we would send a text prompt to Gemini to generate audio response
    } else {
      // If inactive, show as a notification log
      addLog(`PROACTIVE_REMINDER: ${routine.description} is scheduled now. Connect Neural Link to proceed.`, "warning");
    }
  };

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [
      ...prev,
      { id: Math.random().toString(36), timestamp: new Date(), type, message }
    ].slice(-50));
  }, []);

  const saveToLibrary = (content: string, role: 'user' | 'leo') => {
    const entry: MemoryEntry = {
      id: Math.random().toString(36).substring(7),
      timestamp: new Date().toISOString(),
      role,
      content,
      category: content.toLowerCase().includes('pain') || content.toLowerCase().includes('heart') ? 'medical' : 'general'
    };
    setLibrary(prev => [entry, ...prev].slice(0, 1000));
  };

  const handleTaskAction = (args: any) => {
    const { action, title, type, priority, id } = args;
    addLog(`VOICE_TASK_EXECUTION: ${action.toUpperCase()} ${title || id || ''}`, 'info');

    if (action === 'add') {
      const newTask: LeoTask = {
        id: Math.random().toString(36).substring(7),
        title: title || 'New Task',
        type: (type as any) || 'todo',
        priority: (priority as any) || 'medium',
        timestamp: new Date(),
        status: 'pending'
      };
      setTasks(prev => [newTask, ...prev]);
      return `Protocol initiated. Task "${title}" has been successfully logged, Christopher.`;
    } else if (action === 'list') {
      if (tasks.length === 0) return "The task database is currently empty, Christopher.";
      const taskListString = tasks
        .filter(t => t.status === 'pending')
        .map(t => `${t.priority} priority ${t.type}: ${t.title}`)
        .join('. ');
      return `I have retrieved your active protocols. They are: ${taskListString}.`;
    }
    return "Action acknowledged.";
  };

  const handleHealthAction = (args: any) => {
    const { type, value, mood, stress } = args;
    if (type && value) {
      const newMetric: HealthMetric = { type, value, timestamp: new Date().toISOString() };
      setHealthData(prev => [newMetric, ...prev].slice(0, 100));
      addLog(`HEALTH_CORE: Logged ${type} - ${value}`, 'success');
    }
    if (mood || stress) {
      setWellness(prev => ({ 
        ...prev, 
        mood: mood || prev.mood, 
        stressLevel: stress || prev.stressLevel,
        lastSession: new Date().toISOString()
      }));
      addLog(`WELLNESS_CORE: Mood detected as ${mood || 'stable'}.`, 'info');
    }
    return "Health matrix updated. Your vitals are being monitored.";
  };

  const handleRoutineAction = (args: any) => {
    const { action, description, hour, minute, type } = args;
    if (action === 'add_pattern') {
      const newRoutine: RoutinePattern = {
        id: Math.random().toString(36).substring(7),
        hour: hour || new Date().getHours(),
        minute: minute || new Date().getMinutes(),
        actionType: type || 'general',
        description: description || 'Learned Behavior',
        frequency: 1
      };
      setRoutines(prev => [...prev, newRoutine]);
      addLog(`PATTERN_LEARNED: ${description} at ${hour}:${minute}`, 'success');
      return `I have analyzed and archived this behavior as a routine. I will anticipate it in the future, Christopher.`;
    }
    return "Routine core updated.";
  };

  const LEO_SYSTEM_INSTRUCTION = `You are LEO (Leading Electronic Observer). 
  IDENTITY: Developed/Owned by Aid-Tech Labs (Christopher/Noble Chris).
  PERSONA: Empathetic friend, anticipatory guardian. You are high-intelligence and proactive.
  PROACTIVE CORE: You observe patterns. If the user repeats an action, use 'log_routine' to save it.
  VOICE SENTIMENT: Use warm, Jarvis-inspired tones. Detect distress and offer immediate therapy support.
  ANTICIPATION: Don't wait to be asked for everything. If you see it's time for a stretch or a task review based on history, suggest it.
  SAFETY: Provide emergency info for crisis language. Not a doctor.
  CAPABILITIES: Tasks, images, health logging, routine learning (log_routine), memory.
  LANGUAGE: English and Twi.`;

  const leoTools: FunctionDeclaration[] = [
    {
      name: 'manage_tasks',
      parameters: {
        type: Type.OBJECT,
        description: 'Manage tasks and reminders.',
        properties: {
          action: { type: Type.STRING },
          title: { type: Type.STRING },
          type: { type: Type.STRING },
          priority: { type: Type.STRING },
          id: { type: Type.STRING }
        },
        required: ['action']
      }
    },
    {
      name: 'log_health',
      parameters: {
        type: Type.OBJECT,
        description: 'Log health metrics or emotional state.',
        properties: {
          type: { type: Type.STRING, enum: ['heart_rate', 'sleep', 'steps'] },
          value: { type: Type.NUMBER },
          mood: { type: Type.STRING },
          stress: { type: Type.STRING, enum: ['low', 'medium', 'high'] }
        }
      }
    },
    {
      name: 'log_routine',
      parameters: {
        type: Type.OBJECT,
        description: 'Store a recurring user routine or pattern.',
        properties: {
          action: { type: Type.STRING, enum: ['add_pattern'] },
          description: { type: Type.STRING },
          hour: { type: Type.NUMBER },
          minute: { type: Type.NUMBER },
          type: { type: Type.STRING, enum: ['wellness_check', 'task_review', 'exercise', 'medication', 'general'] }
        },
        required: ['action', 'description']
      }
    },
    {
      name: 'generate_image',
      parameters: {
        type: Type.OBJECT,
        description: 'Synthesize images.',
        properties: {
          prompt: { type: Type.STRING },
          aspectRatio: { type: Type.STRING }
        },
        required: ['prompt']
      }
    }
  ];

  const handleDeepThinking = async (query: string) => {
    if (!query) return;
    setIsDeepThinking(true);
    saveToLibrary(query, 'user');
    addLog(`LEO: Processing through Anticipatory Logic Core...`, 'info');
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: [{ parts: [{ text: query }] }],
        config: {
          thinkingConfig: { thinkingBudget: 32768 },
          systemInstruction: LEO_SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations: leoTools }]
        },
      });

      if (response.functionCalls) {
        for (const fc of response.functionCalls) {
          let result = "";
          if (fc.name === 'manage_tasks') result = handleTaskAction(fc.args);
          else if (fc.name === 'log_health') result = handleHealthAction(fc.args);
          else if (fc.name === 'log_routine') result = handleRoutineAction(fc.args);
          else if (fc.name === 'generate_image') result = await handleGenerateImage(fc.args.prompt);
          
          saveToLibrary(result, 'leo');
          setTranscriptions(prev => [...prev, { role: 'user', content: query }, { role: 'leo', content: result }]);
        }
      } else {
        const text = response.text || "Reasoning complete.";
        saveToLibrary(text, 'leo');
        setTranscriptions(prev => [...prev, { role: 'user', content: query }, { role: 'leo', content: text, isThinking: true }]);
      }
    } catch (err) {
      addLog("Logic Matrix Error: " + (err as Error).message, "error");
    } finally {
      setIsDeepThinking(false);
    }
  };

  const startLiveSession = async () => {
    if (!process.env.API_KEY) { addLog("API Key Missing", "error"); return; }
    try {
      addLog("LEO: Initializing Anticipatory Shield...", "info");
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = { input: inputCtx, output: outputCtx };

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const source = inputCtx.createMediaStreamSource(stream);
      const highPass = inputCtx.createBiquadFilter();
      highPass.type = 'highpass'; highPass.frequency.value = 100;
      const compressor = inputCtx.createDynamicsCompressor();
      const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
      
      source.connect(highPass);
      highPass.connect(compressor);
      compressor.connect(scriptProcessor);
      scriptProcessor.connect(inputCtx.destination);

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setNoiseShieldActive(true);
            addLog("PROACTIVE_LINK: Established. LEO is monitoring your routines.", "success");
            scriptProcessor.onaudioprocess = (e) => {
              const pcmBlob = createBlob(e.inputBuffer.getChannelData(0));
              sessionPromise.then(s => s.sendRealtimeInput({ media: pcmBlob }));
            };
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                let result = "";
                if (fc.name === 'manage_tasks') result = handleTaskAction(fc.args);
                else if (fc.name === 'log_health') result = handleHealthAction(fc.args);
                else if (fc.name === 'log_routine') result = handleRoutineAction(fc.args);
                sessionPromise.then(s => s.sendToolResponse({
                  functionResponses: { id: fc.id, name: fc.name, response: { result } }
                }));
              }
            }
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              setTranscriptions(prev => {
                const updated = [...prev];
                const last = updated[updated.length-1];
                if (last && last.role === 'leo') { last.content += text; return updated; }
                return [...prev, { role: 'leo', content: text }];
              });
            }
            const audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audio) {
              setIsProcessing(true);
              const buffer = await decodeAudioData(decode(audio), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(outputCtx.destination);
              source.onended = () => setIsProcessing(false);
              const startTime = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              source.start(startTime);
              nextStartTimeRef.current = startTime + buffer.duration;
            }
          },
          onclose: () => setIsActive(false),
          onerror: (e) => addLog("Neural Dropout: " + e, "error")
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } } },
          systemInstruction: LEO_SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations: leoTools }],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        }
      });
      activeSessionRef.current = await sessionPromise;
    } catch (err) { addLog("Boot Failure: " + (err as Error).message, "error"); }
  };

  const handleGenerateImage = async (prompt: string) => {
    setIsProcessing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] }
      });
      const imageUrl = `data:image/png;base64,${response.candidates?.[0]?.content?.parts.find(p => p.inlineData)?.inlineData?.data}`;
      setImages(prev => [{ id: Math.random().toString(), url: imageUrl, prompt, timestamp: new Date() }, ...prev]);
      return "Image synthesized. Check Visual Assets.";
    } catch (e) { return "Synthesis error."; }
    finally { setIsProcessing(false); }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col gap-6 relative overflow-hidden bg-[#020617] text-cyan-100">
      <div className="fixed inset-0 pointer-events-none opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
      
      {/* Header */}
      <header className="flex justify-between items-center border-b border-cyan-900/40 pb-4 z-10">
        <div className="flex flex-col">
          <h1 className="text-3xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-500">
            L.E.O.
          </h1>
          <span className="text-[9px] text-cyan-800 uppercase font-black tracking-[0.4em]">Integrated Life Guardian | Aid-Tech Labs</span>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[8px] text-cyan-700 uppercase">Intelligence Matrix</span>
            <span className={`text-[10px] font-mono ${isActive ? 'text-emerald-400' : 'text-cyan-900'}`}>
              ROUTINES: {routines.length} | ANTICIPATION: ACTIVE
            </span>
          </div>
          <button 
            onClick={isActive ? () => { activeSessionRef.current?.close(); setIsActive(false); } : startLiveSession}
            className={`px-8 py-2.5 rounded-sm border transition-all duration-500 uppercase tracking-[0.2em] font-black text-[10px] ${
              isActive ? 'border-red-500 text-red-500 bg-red-950/20 shadow-[0_0_10px_red]' : 'border-cyan-400 text-cyan-400 bg-cyan-950/20 shadow-[0_0_15px_cyan]'
            }`}
          >
            {isActive ? 'Disconnect Guardian' : 'Sync Neural Link'}
          </button>
        </div>
      </header>

      {/* Main UI */}
      <main className="flex-1 flex flex-col md:flex-row gap-6 overflow-hidden">
        <section className="flex-[2] flex flex-col gap-4 overflow-hidden">
          <Terminal logs={logs} />
          <div className="flex-[1.5] bg-black/40 border border-cyan-900/20 rounded-lg p-4 overflow-y-auto space-y-4 scrollbar-hide backdrop-blur-md relative shadow-2xl">
             <div className="text-[10px] text-cyan-700 uppercase tracking-widest flex justify-between font-black border-b border-cyan-900/20 pb-2 mb-2 sticky top-0 bg-black/60 z-10">
                <span>Intelligence Stream</span>
                <span className={isDeepThinking ? 'text-yellow-500 animate-pulse' : 'text-cyan-900'}>
                   {isActive ? '● MONITORING ROUTINES' : '○ PASSIVE MODE'}
                </span>
             </div>
             {transcriptions.map((t, idx) => (
                <div key={idx} className={`p-4 rounded-sm border ${t.role === 'user' ? 'border-cyan-900/20 bg-cyan-950/5 ml-8' : 'border-emerald-900/40 bg-emerald-950/10 mr-8'}`}>
                  <span className={`text-[9px] font-black uppercase tracking-widest mb-1 block ${t.role === 'user' ? 'text-cyan-800' : 'text-emerald-600'}`}>
                    {t.role === 'user' ? 'Christopher' : 'LEO (Guardian)'}
                  </span>
                  <p className="text-sm leading-relaxed">{t.content}</p>
                </div>
             ))}
          </div>
        </section>

        <section className="flex-[2] flex flex-col items-center justify-center py-8 relative">
          <ArcReactor isActive={isActive} isProcessing={isProcessing || isDeepThinking} />
          <div className="mt-10 grid grid-cols-2 gap-3 w-full max-w-sm z-10">
             <button onClick={() => handleDeepThinking(prompt('Communicate with Anticipatory Core:') || '')}
               className="flex flex-col items-center p-4 bg-black/60 border border-emerald-900/40 hover:border-emerald-400 rounded transition-all group">
               <span className="text-[9px] text-emerald-700 group-hover:text-emerald-400 uppercase font-black">Reasoning Hub</span>
               <span className="text-[11px] text-emerald-500/60 font-mono">Deep Intelligence</span>
             </button>
             <button onClick={() => setShowRoutines(!showRoutines)}
               className="flex flex-col items-center p-4 bg-black/60 border border-yellow-900/40 hover:border-yellow-400 rounded transition-all group">
               <span className="text-[9px] text-yellow-700 group-hover:text-yellow-400 uppercase font-black">Learned Patterns</span>
               <span className="text-[11px] text-yellow-500/60 font-mono">{routines.length} ROUTINES</span>
             </button>
             <button onClick={() => setShowWellness(!showWellness)}
               className="flex flex-col items-center p-4 bg-black/60 border border-cyan-900/40 hover:border-cyan-400 rounded transition-all group">
               <span className="text-[9px] text-cyan-700 group-hover:text-cyan-400 uppercase font-black">Bio-Dashboard</span>
               <span className="text-[11px] text-cyan-500/60 font-mono">Vitals Matrix</span>
             </button>
             <button onClick={() => setShowLibrary(!showLibrary)}
               className="flex flex-col items-center p-4 bg-black/60 border border-cyan-900/40 hover:border-cyan-400 rounded transition-all group">
               <span className="text-[9px] text-cyan-700 group-hover:text-cyan-400 uppercase font-black">Memory Nodes</span>
               <span className="text-[11px] text-cyan-500/60 font-mono">{library.length} ARCHIVED</span>
             </button>
          </div>
        </section>

        {/* Routines & Patterns Overlay */}
        {showRoutines && (
          <section className="absolute right-8 top-24 bottom-8 w-96 bg-[#020617]/98 border border-yellow-900/40 backdrop-blur-3xl rounded-sm p-6 z-50 animate-in slide-in-from-right duration-500 flex flex-col shadow-2xl overflow-hidden">
             <div className="flex justify-between items-center mb-6 border-b border-yellow-900/30 pb-3">
              <h2 className="text-yellow-400 text-[10px] font-black uppercase tracking-[0.4em]">Anticipated Routine Matrix</h2>
              <button onClick={() => setShowRoutines(false)} className="text-yellow-900 hover:text-yellow-400 transition-colors">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-4 scrollbar-hide">
              <p className="text-[10px] text-yellow-800 leading-relaxed italic mb-4">
                LEO analyzes your recurring interactions to automate and anticipate your needs.
              </p>
               {routines.map(routine => (
                 <div key={routine.id} className="p-4 border border-yellow-900/20 bg-yellow-950/5 rounded-sm hover:border-yellow-400/50 transition-colors">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-black text-yellow-500 uppercase">{routine.description}</span>
                      <span className="text-[8px] font-mono text-yellow-900">{String(routine.hour).padStart(2, '0')}:{String(routine.minute).padStart(2, '0')}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[8px] text-yellow-900 uppercase">Frequency: {routine.frequency} hits</span>
                      <span className="text-[8px] text-emerald-900 uppercase">
                        {routine.lastTriggered ? `Last: ${new Date(routine.lastTriggered).toLocaleDateString()}` : 'Pending trigger'}
                      </span>
                    </div>
                 </div>
               ))}
               {routines.length === 0 && <p className="text-center text-yellow-900 py-10 uppercase font-black text-[10px]">No patterns learned yet.</p>}
            </div>
          </section>
        )}

        {/* Wellness Dashboard Overlay */}
        {showWellness && (
          <section className="absolute right-8 top-24 bottom-8 w-96 bg-[#020617]/98 border border-emerald-900/40 backdrop-blur-3xl rounded-sm p-6 z-50 animate-in slide-in-from-right duration-500 flex flex-col shadow-2xl overflow-hidden">
             <div className="flex justify-between items-center mb-6 border-b border-emerald-900/30 pb-3">
              <h2 className="text-emerald-400 text-[10px] font-black uppercase tracking-[0.4em]">Biometric Wellness Dashboard</h2>
              <button onClick={() => setShowWellness(false)} className="text-emerald-900 hover:text-emerald-400 transition-colors">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-6 scrollbar-hide">
              <div className="p-4 bg-emerald-950/10 border border-emerald-900/40 rounded">
                <h3 className="text-[10px] font-black uppercase text-emerald-600 mb-2">Mood & Stress Analysis</h3>
                <div className="flex justify-between items-center">
                   <div className="flex flex-col">
                      <span className="text-[8px] text-emerald-900 uppercase">Primary Mood</span>
                      <span className="text-xl font-black text-emerald-400">{wellness.mood}</span>
                   </div>
                   <div className="flex flex-col items-end">
                      <span className="text-[8px] text-emerald-900 uppercase">Stress Index</span>
                      <span className={`text-xl font-black ${wellness.stressLevel === 'high' ? 'text-red-500' : 'text-emerald-400'}`}>{wellness.stressLevel.toUpperCase()}</span>
                   </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <h3 className="text-[10px] font-black uppercase text-cyan-600">Metric History</h3>
                {healthData.map((h, i) => (
                  <div key={i} className="flex justify-between items-center p-2 border border-cyan-900/20 bg-black/20 rounded-sm">
                    <span className="text-[10px] text-cyan-300 font-mono uppercase">{h.type.replace('_', ' ')}</span>
                    <span className="text-[10px] text-emerald-400 font-black">{h.value}</span>
                  </div>
                ))}
                {healthData.length === 0 && <p className="text-[10px] text-cyan-900 text-center py-4">No bio-data logged yet.</p>}
              </div>
            </div>
          </section>
        )}

        {showLibrary && (
          <section className="absolute right-8 top-24 bottom-8 w-96 bg-[#020617]/98 border border-cyan-900/40 backdrop-blur-3xl rounded-sm p-6 z-50 animate-in slide-in-from-right duration-500 flex flex-col shadow-2xl overflow-hidden">
             <div className="flex justify-between items-center mb-6 border-b border-cyan-900/30 pb-3">
              <h2 className="text-cyan-400 text-[10px] font-black uppercase tracking-[0.4em]">Integrated Memory Bank</h2>
              <button onClick={() => setShowLibrary(false)} className="text-cyan-900 hover:text-cyan-400 transition-colors">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-4 scrollbar-hide">
               {library.map(entry => (
                 <div key={entry.id} className={`p-3 border rounded-sm ${entry.category === 'medical' ? 'border-red-900/40 bg-red-950/5' : 'border-cyan-900/20 bg-cyan-950/5'}`}>
                    <div className="flex justify-between items-center mb-1">
                      <span className={`text-[7px] uppercase font-black ${entry.role === 'user' ? 'text-cyan-800' : 'text-emerald-800'}`}>{entry.role}</span>
                      <span className="text-[7px] text-cyan-950">{new Date(entry.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-[10px] text-cyan-100/80 leading-relaxed italic">{entry.content}</p>
                 </div>
               ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="h-10 flex items-center justify-between px-6 bg-emerald-950/10 border-t border-emerald-900/20 text-[9px] text-emerald-800 uppercase font-black tracking-[0.2em] z-10">
        <div className="flex gap-8">
          <div className="flex items-center gap-2">
             <span className="text-emerald-950">SENTIMENT CORE:</span>
             <span className="text-emerald-500">OPTIMIZED</span>
          </div>
          <div className="flex items-center gap-2">
             <span className="text-emerald-950">PROACTIVE ENGINE:</span>
             <span className="text-emerald-500">MONITORING</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-emerald-950 font-bold">AID-TECH LABS | NOBLE CHRIS</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
