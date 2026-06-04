import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, Trash2, ArrowRight, ArrowLeft, CheckCircle2, Circle, Clock, 
  Calendar as CalendarIcon, Sparkles, Wand2, Play, Square, Save, 
  PenLine, BarChart2, ListPlus, Folder, Filter, Briefcase, Calculator, 
  CalendarDays, BrainCircuit, X, ChevronLeft, ChevronRight, BookOpen, 
  AlertCircle, Lightbulb, Volume2, VolumeX, Activity, Zap, Smile,
  Pause, Battery, Award
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, onSnapshot, addDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';

// Metodo sicuro per bypassare gli avvertimenti di esbuild sull'utilizzo statico di import.meta in ambienti ES2015
const getFirebaseConfig = () => {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    return JSON.parse(__firebase_config);
  }
  
  let env = {};
  try {
    const getMetaEnv = new Function("return import.meta.env");
    env = getMetaEnv() || {};
  } catch (e) {
    // Fallback sicuro se import.meta non è definito
    env = {};
  }

  return {
    apiKey: env.VITE_FIREBASE_API_KEY || "",
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "",
    projectId: env.VITE_FIREBASE_PROJECT_ID || "",
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: env.VITE_FIREBASE_APP_ID || ""
  };
};

const firebaseConfig = getFirebaseConfig();
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const getAppId = () => {
  if (typeof __app_id !== 'undefined') {
    return __app_id;
  }
  try {
    const getMetaEnv = new Function("return import.meta.env");
    const env = getMetaEnv() || {};
    return env.VITE_APP_ID || 'default-app-id';
  } catch (e) {
    return 'default-app-id';
  }
};
const appId = getAppId();

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [dbProjects, setDbProjects] = useState([]);
  const [activeView, setActiveView] = useState('bacheca');
  const [selectedProjectFilter, setSelectedProjectFilter] = useState('Tutti');
  const [user, setUser] = useState(null);
  
  // Gestione Chiave API Gemini (Salvata in LocalStorage locale)
  const [geminiKey, setGeminiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [showKeyModal, setShowKeyModal] = useState(false);

  // Stati per la creazione di nuovi task
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDate, setNewTaskDate] = useState('');
  const [newTaskMinutes, setNewTaskMinutes] = useState('');
  const [newTaskProject, setNewTaskProject] = useState('');

  // Stati per la creazione di progetti e la stima IA integrata
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [projForm, setProjForm] = useState({ name: '', deadline: '', minutes: '' });
  const [aiEst, setAiEst] = useState({ active: false, loading: false, chat: [], questionsAsked: 0, userInput: '', resultFound: false });
  const [wizardError, setWizardError] = useState('');
  
  // Stati per i dettagli specifici del progetto selezionato
  const [currentProject, setCurrentProject] = useState(null);
  const [newAnnotation, setNewAnnotation] = useState('');
  const [projectAnnotations, setProjectAnnotations] = useState([]);
  const [projectPlanTasks, setProjectPlanTasks] = useState([]);
  const [isGeneratingProjectPlan, setIsGeneratingProjectPlan] = useState(false);
  const [editingProjPlanIndex, setEditingProjPlanIndex] = useState(null);
  const [projPlanEditPrompt, setProjPlanEditPrompt] = useState('');
  const [isEditingProjPlanAi, setIsEditingProjPlanAi] = useState(false);

  // Stati per le modifiche IA avanzate sulle task
  const [isSmartAdding, setIsSmartAdding] = useState(false);
  const [smartAddText, setSmartAddText] = useState('');
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [isEditingAi, setIsEditingAi] = useState(false);
  const [isSpreadingTask, setIsSpreadingTask] = useState(false);
  const [isIcebreaking, setIsIcebreaking] = useState(false);

  // Stati per il timer, la batteria mentale e la pausa
  const [activeTask, setActiveTask] = useState(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [pausedSeconds, setPausedSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerIsPaused, setTimerIsPaused] = useState(false);
  const [mentalBattery, setMentalBattery] = useState(() => {
    const saved = localStorage.getItem('mental_battery');
    return saved ? Number(saved) : 100;
  });
  
  // Stati per la schermata di revisione post-timer
  const [showReview, setShowReview] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewStatus, setReviewStatus] = useState('in-progress');
  const [suggestedNextTasks, setSuggestedNextTasks] = useState([]);
  const [isGeneratingNextTasks, setIsGeneratingNextTasks] = useState(false);
  
  // Stati per il piano strategico generale e i log di produttività
  const [reportPlanTasks, setReportPlanTasks] = useState([]);
  const [reportAnalysis, setReportAnalysis] = useState('');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [productivityLogs, setProductivityLogs] = useState([]);

  // Stati per il sintonizzatore bioenergetico, il Time Blocking e l'agenda adattiva
  const [energyLevel, setEnergyLevel] = useState('medium'); 
  const [energyBiohackTip, setEnergyBiohackTip] = useState('');
  const [isOptimizingEnergy, setIsOptimizingEnergy] = useState(false);
  const [workdayStart, setWorkdayStart] = useState('09:00');
  const [workdayEnd, setWorkdayEnd] = useState('18:00');
  const [externalEventsMinutes, setExternalEventsMinutes] = useState(60);
  const [lunchStart, setLunchStart] = useState('13:00');
  const [lunchEnd, setLunchEnd] = useState('14:00');
  const [shortBreaksMinutes, setShortBreaksMinutes] = useState(30);
  const [dailyAgenda, setDailyAgenda] = useState([]);

  // Stati per l'incubatore di idee e il laboratorio critico
  const [ideas, setIdeas] = useState([]);
  const [newIdeaText, setNewIdeaText] = useState('');
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [isAnalyzingIdea, setIsAnalyzingIdea] = useState(false);

  // Stati per la navigazione del calendario
  const [calendarMode, setCalendarMode] = useState('week'); 
  const [monthOffset, setMonthOffset] = useState(0);

  // Stati per il dettaglio giorno del calendario
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);
  const [isDayDetailOpen, setIsDayDetailOpen] = useState(false);
  const [quickDayTaskTitle, setQuickDayTaskTitle] = useState('');
  const [quickDayTaskMinutes, setQuickDayTaskMinutes] = useState('30');
  const [quickDayTaskProject, setQuickDayTaskProject] = useState('Generale');

  // Stati per la sintesi vocale e i briefing audio (Gemini TTS)
  const [isPlayingBriefing, setIsPlayingBriefing] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const audioRef = useRef(null);

  // Stati per l'ottimizzazione del calendario settimanale IA
  const [isOptimizingCalendar, setIsOptimizingCalendar] = useState(false);
  const [showOptimizationConfirm, setShowOptimizationConfirm] = useState(false);
  const [proposedSchedule, setProposedSchedule] = useState([]); 

  // Inizializzazione autenticazione anonima silente
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) { 
        console.error("Errore nell'inizializzazione dell'autenticazione anonima:", error); 
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // Monitoraggio in tempo reale delle collezioni Firestore per l'utente corrente
  useEffect(() => {
    if (!user) return;
    const unsubTasks = onSnapshot(query(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks')), (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubProj = onSnapshot(query(collection(db, 'artifacts', appId, 'users', user.uid, 'projects')), (snapshot) => {
      setDbProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubIdeas = onSnapshot(query(collection(db, 'artifacts', appId, 'users', user.uid, 'ideas')), (snapshot) => {
      setIdeas(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubLogs = onSnapshot(query(collection(db, 'artifacts', appId, 'users', user.uid, 'productivity_logs')), (snapshot) => {
      setProductivityLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => { unsubTasks(); unsubProj(); unsubIdeas(); unsubLogs(); };
  }, [user]);

  // Caricamento in tempo reale delle annotazioni e appunti sul progetto selezionato
  useEffect(() => {
    if (!user || !currentProject) return;
    const dbProj = dbProjects.find(p => p.name === currentProject);
    if (!dbProj) {
      setProjectAnnotations([]);
      return;
    }
    const qAnn = query(
      collection(db, 'artifacts', appId, 'users', user.uid, 'projects', dbProj.id, 'annotations'),
      orderBy('createdAt', 'desc')
    );
    const unsubAnn = onSnapshot(qAnn, (snapshot) => {
      setProjectAnnotations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Errore nel caricamento delle annotazioni del progetto:", error);
    });
    return () => unsubAnn();
  }, [user, currentProject, dbProjects]);

  // Gestione della simulazione dello scaricamento e caricamento della batteria mentale
  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        if (!timerIsPaused) {
          setTimerSeconds(s => s + 1);
          // Consumo progressivo e lento dell'energia prefrontale (100% -> 5% in circa 40 minuti)
          setMentalBattery(b => {
            const next = Math.max(5, b - 0.04);
            localStorage.setItem('mental_battery', next);
            return next;
          });
        } else {
          setPausedSeconds(p => p + 1);
          // Ricarica della riserva energetica cognitiva durante le pause rigeneranti
          setMentalBattery(b => {
            const next = Math.min(100, b + 0.08);
            localStorage.setItem('mental_battery', next);
            return next;
          });
        }
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerIsPaused]);

  const uniqueProjects = [...new Set([...dbProjects.map(p => p.name), ...tasks.map(t => t.project || 'Generale')])];

  // Calcolo locale delle date in formato standard ISO per prevenire sfasamenti da fuso orario
  const formatLocalDate = (date) => {
    if (!date) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getDayName = (dateStr, index) => {
    if (index === 0) return 'Oggi';
    if (index === 1) return 'Domani';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'short' });
  };

  const checkApiKey = () => {
    if (!geminiKey || geminiKey.trim() === '') {
      setShowKeyModal(true);
      return false;
    }
    return true;
  };

  const saveApiKey = (key) => {
    setGeminiKey(key);
    localStorage.setItem('gemini_api_key', key);
    setShowKeyModal(false);
  };

  // Algoritmo di conversione da array di campioni PCM 16-bit grezzi a file Blob WAV binario
  const pcmToWav = (pcm16Data, sampleRate) => {
    const buffer = new ArrayBuffer(44 + pcm16Data.length * 2);
    const view = new DataView(buffer);
    const writeString = (v, offset, string) => {
      for (let i = 0; i < string.length; i++) {
        v.setUint8(offset + i, string.charCodeAt(i));
      }
    };
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + pcm16Data.length * 2, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, 'data');
    view.setUint32(40, pcm16Data.length * 2, true);
    for (let i = 0; i < pcm16Data.length; i++) {
      view.setInt16(44 + i * 2, pcm16Data[i], true);
    }
    return new Blob([view], { type: 'audio/wav' });
  };

  const base64ToArrayBuffer = (base64) => {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  };

  // Generatore di sintesi vocale per il briefing motivazionale quotidiano (Gemini Voice Briefing)
  const handleGenerateAudioBriefing = async () => {
    if (!checkApiKey()) return;
    if (isPlayingBriefing) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlayingBriefing(false);
      return;
    }
    setIsPlayingBriefing(true);
    try {
      const pendingCount = tasks.filter(t => t.status !== 'completed').length;
      const completedCount = tasks.filter(t => t.status === 'completed').length;
      const energyText = energyLevel === 'low' ? 'Oggi la tua energia è un po bassa, quindi ho predisposto ritmi di riposo più dilatati.' : energyLevel === 'high' ? 'Oggi sprizziamo energia! Ho ottimizzato gli slot per concentrarci sul deep work duro.' : 'Oggi siamo in perfetto equilibrio bio-ritmico.';
      
      const payload = {
        contents: [{
          parts: [{
            text: `Dì in modo estremamente motivante, amichevole e caloroso in italiano: "Ciao! Benvenuto nel tuo spazio di lavoro strategico. Attualmente hai completato ${completedCount} attività e ne hai ancora ${pendingCount} da portare a termine. Il tuo tempo di flusso totale accumulato è di ${totalUsedMinutes} minuti. La tua batteria mentale si trova attualmente al ${Math.round(mentalBattery)}%. ${energyText} Ricordati di fare pause rigeneranti attive. Io sono qui a supportarti. Buon lavoro!"`
          }]
        }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Callirrhoe" } 
            }
          }
        }
      };

      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${geminiKey}`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      const part = result?.candidates?.[0]?.content?.parts?.[0];
      const audioData = part?.inlineData?.data;
      const mimeType = part?.inlineData?.mimeType;

      if (audioData && mimeType && mimeType.startsWith("audio/")) {
        const match = mimeType.match(/rate=(\d+)/);
        const sampleRate = match ? parseInt(match[1], 10) : 24000;
        const pcmData = base64ToArrayBuffer(audioData);
        const pcm16 = new Int16Array(pcmData);
        const wavBlob = pcmToWav(pcm16, sampleRate);
        const url = URL.createObjectURL(wavBlob);
        setAudioUrl(url);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.play();
        audio.onended = () => {
          setIsPlayingBriefing(false);
        };
      } else {
        console.error("Risposta audio non valida ricevuta dalle API Gemini");
        setIsPlayingBriefing(false);
      }
    } catch (error) {
      console.error("Errore nella generazione del briefing vocale:", error);
      setIsPlayingBriefing(false);
    }
  };

  // Algoritmo di redistribuzione dei compiti disordinati nel calendario sui 7 giorni
  const handleOptimizeCalendar = async () => {
    if (!checkApiKey()) return;
    setIsOptimizingCalendar(true);
    try {
      const unscheduledTasks = tasks.filter(t => t.status !== 'completed').map(t => ({
        id: t.id,
        title: t.title,
        estimatedMinutes: t.estimatedMinutes || 30,
        project: t.project || 'Generale',
        currentDate: t.date || 'Senza Data'
      }));

      if (unscheduledTasks.length === 0) {
        setWizardError("Non ci sono attività attive da riprogrammare.");
        setIsOptimizingCalendar(false);
        return;
      }

      const days = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() + i);
        days.push({
          date: formatLocalDate(d),
          name: getDayName(formatLocalDate(d), i)
        });
      }

      const prompt = `Sei un esperto di ottimizzazione dei flussi di lavoro e Time Blocking. 
      Devi distribuire in modo equilibrato queste attività nei prossimi 7 giorni per evitare il sovraccarico in base all'energia lavorativa.
      Giorni disponibili: ${JSON.stringify(days)}
      Orario lavorativo impostato dall'utente: dalle ${workdayStart} alle ${workdayEnd}.
      Attività da distribuire: ${JSON.stringify(unscheduledTasks)}
      Restituisci ESCLUSIVAMENTE un array JSON valido con questa struttura esatta:
      [
        { "taskId": "id_del_task", "title": "titolo_del_task", "proposedDay": "YYYY-MM-DD" }
      ]`;

      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } })
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        const enrichedProposals = parsed.map(p => {
          const original = tasks.find(t => t.id === p.taskId);
          return {
            taskId: p.taskId,
            title: p.title,
            currentDay: original?.date || 'Senza Data',
            proposedDay: p.proposedDay,
            selected: true
          };
        }).filter(p => p.currentDay !== p.proposedDay); 
        setProposedSchedule(enrichedProposals);
        setShowOptimizationConfirm(true);
      }
    } catch (error) {
      console.error("Errore nell'ottimizzazione automatica del calendario:", error);
    } finally {
      setIsOptimizingCalendar(false);
    }
  };

  const handleApplyOptimization = async () => {
    if (!user) return;
    try {
      const selectedUpdates = proposedSchedule.filter(p => p.selected);
      for (const update of selectedUpdates) {
        await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', update.taskId), {
          date: update.proposedDay
        });
      }
      setShowOptimizationConfirm(false);
      setProposedSchedule([]);
    } catch (error) {
      console.error("Errore nell'applicazione della pianificazione IA:", error);
    }
  };

  // Operazioni CRUD sui progetti
  const handleSaveProject = async () => {
    if (!user || !projForm.name.trim()) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'projects'), {
        name: projForm.name.trim(), 
        deadline: projForm.deadline || null, 
        totalEstimatedMinutes: Number(projForm.minutes) || 0, 
        createdAt: new Date().toISOString()
      });
      closeProjectModal();
    } catch (e) { 
      console.error("Errore durante il salvataggio del progetto:", e); 
    }
  };

  const deleteProject = async (projId) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'projects', projId));
      if (activeView === 'progetto-dettaglio') setActiveView('progetti');
    } catch (e) {
      console.error("Errore nella cancellazione del progetto:", e);
    }
  };

  const closeProjectModal = () => {
    setShowProjectModal(false);
    setProjForm({ name: '', deadline: '', minutes: '' });
    setWizardError('');
    setAiEst({ active: false, loading: false, chat: [], questionsAsked: 0, userInput: '', resultFound: false });
  };

  const handleAddAnnotation = async (e) => {
    e.preventDefault();
    if (!user || !currentProject || !newAnnotation.trim()) return;
    try {
      let dbProj = dbProjects.find(p => p.name === currentProject);
      if (!dbProj) {
        const docRef = await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'projects'), {
          name: currentProject,
          deadline: null,
          totalEstimatedMinutes: 0,
          createdAt: new Date().toISOString()
        });
        dbProj = { id: docRef.id, name: currentProject };
      }
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'projects', dbProj.id, 'annotations'), {
        text: newAnnotation.trim(),
        createdAt: new Date().toISOString()
      });
      setNewAnnotation('');
    } catch (e) {
      console.error("Errore nel salvataggio dell'annotazione:", e);
    }
  };

  const deleteAnnotation = async (annId) => {
    if (!user || !currentProject) return;
    try {
      const dbProj = dbProjects.find(p => p.name === currentProject);
      if (!dbProj) return;
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'projects', dbProj.id, 'annotations', annId));
    } catch (e) {
      console.error("Errore nella rimozione dell'annotazione:", e);
    }
  };

  // Gestione dell'Incubatore delle Idee e Laboratorio Critico
  const handleAddIdea = async (e) => {
    e.preventDefault();
    if (!newIdeaText.trim() || !user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'ideas'), {
        text: newIdeaText.trim(),
        analysis: null,
        createdAt: new Date().toISOString()
      });
      setNewIdeaText('');
    } catch(e) { 
      console.error("Errore nel salvataggio dell'idea:", e); 
    }
  };

  const deleteIdea = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'ideas', id));
      if (selectedIdea?.id === id) setSelectedIdea(null);
    } catch(e) {
      console.error("Errore nell'eliminazione dell'idea:", e);
    }
  };

  const analyzeIdeaWithAi = async (idea) => {
    if (!checkApiKey()) return;
    setIsAnalyzingIdea(true);
    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const prompt = `Agisci come un mentore strategico onesto e ipercritico. L'utente ti presenta questa idea: "${idea.text}".
      Testa se ha senso investirci tempo ed energia.
      Restituisci ESCLUSIVAMENTE un oggetto JSON valido con questa esatta struttura:
      {
        "synthesis": "Sintetizza l'idea chiaramente in 1 sola frase potente.",
        "criticalQuestions": ["Domanda critica 1 sulla fattibilità", "Domanda critica 2", "Domanda critica 3"],
        "verdict": "Un parere finale onesto e spietato (max 2 righe)"
      }`;
      const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        const updatedIdea = { ...idea, analysis: parsed };
        await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'ideas', idea.id), { analysis: parsed });
        setSelectedIdea(updatedIdea);
      }
    } catch (error) { 
      console.error("Errore nell'analisi dell'idea:", error); 
    } finally { 
      setIsAnalyzingIdea(false); 
    }
  };

  const convertIdeaToProject = async (idea) => {
    if (!user) return;
    try {
      const projectName = idea.text.substring(0, 30) + (idea.text.length > 30 ? "..." : "");
      let notesSummary = `Idea Originale:\n${idea.text}\n\n`;
      if (idea.analysis) {
        notesSummary += `Sintesi IA:\n${idea.analysis.synthesis}\n\nVerdetto:\n${idea.analysis.verdict}`;
      }
      const docRef = await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'projects'), {
        name: projectName, 
        deadline: null, 
        totalEstimatedMinutes: 0, 
        createdAt: new Date().toISOString()
      });
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'projects', docRef.id, 'annotations'), {
        text: notesSummary,
        createdAt: new Date().toISOString()
      });
      await deleteIdea(idea.id);
      setActiveView('progetti');
    } catch (e) { 
      console.error("Errore nella conversione dell'idea in progetto:", e); 
    }
  };

  const runAiEstimateStep = async (isFirstStep = false, userMessage = '') => {
    if (!projForm.name.trim()) {
      setWizardError("Inserisci prima il nome del progetto!");
      return;
    }
    setWizardError('');
    if (!checkApiKey()) return;
    let currentChat = [...aiEst.chat];
    if (userMessage) currentChat.push({ role: 'user', text: userMessage });
    setAiEst(prev => ({ ...prev, active: true, loading: true, chat: currentChat, userInput: '' }));

    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const historyText = currentChat.map(c => `${c.role === 'ai' ? 'IA' : 'Utente'}: ${c.text}`).join('\n');
      const questionsCount = aiEst.questionsAsked + (isFirstStep ? 0 : 1);

      const prompt = `Devi stimare la quantità di minuti necessari per il progetto: "${projForm.name}". 
      Numero domande fatte: ${questionsCount}/3.
      Storico: ${historyText || 'Nessuno'}
      REGOLE TASSATIVE:
      - Fai domande corte e molto specifiche.
      - Se mancano dettagli e siamo sotto le 3 domande, proponi UNA SOLA domanda.
      - Se hai elementi a sufficienza o hai raggiunto 3 domande, emetti la stima finale.
      - Rispondi in formato JSON:
      SE DOMANDA: { "type": "question", "text": "Domanda" }
      SE RISULTATO: { "type": "result", "minutes": intero, "reasoning": "Ragionamento" }`;

      const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        if (parsed.type === 'question') {
          setAiEst(prev => ({ ...prev, loading: false, questionsAsked: questionsCount, chat: [...prev.chat, { role: 'ai', text: parsed.text }] }));
        } else if (parsed.type === 'result') {
          setAiEst(prev => ({ ...prev, loading: false, resultFound: true, chat: [...prev.chat, { role: 'ai', text: `${parsed.reasoning} -> Stima: ${parsed.minutes} minuti.` }] }));
          setProjForm(prev => ({ ...prev, minutes: parsed.minutes }));
        }
      }
    } catch (error) { 
      console.error("Errore nel calcolo della stima del tempo:", error); 
      setAiEst(prev => ({ ...prev, loading: false })); 
    }
  };

  // Operazioni sulle task ed elaborazioni IA mirate (Scomponi, Modifica, Spalma, Sblocco)
  const handleAddTask = async (e, forcedProject = null) => {
    if (e) e.preventDefault();
    const titleToUse = e ? newTaskTitle.trim() : newTaskTitle;
    if (!titleToUse || !user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'), {
        title: titleToUse, 
        status: 'todo', 
        date: newTaskDate || null, 
        estimatedMinutes: Number(newTaskMinutes) || 30, 
        usedMinutes: 0, 
        project: forcedProject || newTaskProject.trim() || 'Generale', 
        createdAt: new Date().toISOString()
      });
      setNewTaskTitle(''); setNewTaskDate(''); setNewTaskMinutes(''); setNewTaskProject('');
    } catch(e) { 
      console.error("Errore nell'aggiunta del task:", e); 
    }
  };

  const handleAddQuickDayTask = async (e) => {
    e.preventDefault();
    if (!quickDayTaskTitle.trim() || !user || !selectedCalendarDate) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'), {
        title: quickDayTaskTitle.trim(),
        status: 'todo',
        date: selectedCalendarDate,
        estimatedMinutes: Number(quickDayTaskMinutes) || 30,
        usedMinutes: 0,
        project: quickDayTaskProject.trim() || 'Generale',
        createdAt: new Date().toISOString()
      });
      setQuickDayTaskTitle('');
    } catch (err) {
      console.error("Errore nell'inserimento rapido:", err);
    }
  };

  const deleteTask = async (taskId) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', taskId));
    } catch (e) {
      console.error("Errore nell'eliminazione del task:", e);
    }
  };

  const handleSmartAdd = async (e) => {
    e.preventDefault();
    if (!smartAddText.trim() || !user || !checkApiKey()) return;
    setIsSmartAdding(true);
    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const prompt = `Estrai le informazioni per pianificare un'attività: "${smartAddText}". 
      Restituisci SOLO un oggetto JSON: "title", "date" (YYYY-MM-DD o null), "estimatedMinutes", "project". Oggi è ${formatLocalDate(new Date())}.`;
      const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'), { 
          title: parsed.title || smartAddText, 
          status: 'todo', 
          date: parsed.date || null, 
          estimatedMinutes: parsed.estimatedMinutes || 30, 
          usedMinutes: 0, 
          project: parsed.project || 'Generale', 
          createdAt: new Date().toISOString() 
        });
        setSmartAddText('');
      }
    } catch (error) { 
      console.error("Errore nello Smart Add:", error); 
    } finally { 
      setIsSmartAdding(false); 
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', taskId), { status: newStatus });
    } catch (e) {
      console.error("Errore nell'aggiornamento dello stato del task:", e);
    }
  };

  const updateTaskField = async (taskId, field, value) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', taskId), { [field]: value });
    } catch (e) {
      console.error(`Errore nell'aggiornamento del campo ${field}:`, e);
    }
  };

  const breakDownTask = async (task) => {
    if (!user || !checkApiKey()) return;
    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const prompt = `Scomponi l'attività "${task.title}" (Progetto: ${task.project || 'Generale'}) in 3 sotto-attività atomiche più semplici e facili. 
      Restituisci SOLO un array JSON: [{"title": "Sotto-attività 1", "estimatedMinutes": 15}].`;
      const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const newTasks = JSON.parse(data.candidates[0].content.parts[0].text);
        for (const nt of newTasks) {
          await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'), { 
            title: nt.title, 
            status: 'todo', 
            date: task.date, 
            estimatedMinutes: nt.estimatedMinutes || 30, 
            usedMinutes: 0, 
            project: task.project || 'Generale', 
            createdAt: new Date().toISOString() 
          });
        }
        await deleteTask(task.id);
      }
    } catch (error) { 
      console.error("Errore nella scomposizione del task:", error); 
    }
  };

  const editTaskWithAi = async (task) => {
    if (!user || !editPrompt.trim() || !checkApiKey()) return;
    setIsEditingAi(true);
    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const prompt = `Modifica l'attività corrente: Titolo: "${task.title}", Data: "${task.date}", Stato: "${task.status}", Minuti: "${task.estimatedMinutes}". 
      Istruzione di modifica: "${editPrompt}". 
      Restituisci SOLO un oggetto JSON valido: "title", "date", "status", "estimatedMinutes", "project". Oggi è ${formatLocalDate(new Date())}.`;
      const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', task.id), { 
          title: parsed.title || task.title, 
          status: parsed.status || task.status, 
          date: parsed.date !== undefined ? parsed.date : task.date, 
          estimatedMinutes: parsed.estimatedMinutes !== undefined ? parsed.estimatedMinutes : task.estimatedMinutes, 
          project: parsed.project || task.project || 'Generale' 
        });
      }
    } catch (error) { 
      console.error("Errore nella modifica del task con IA:", error); 
    } finally { 
      setIsEditingAi(false); setEditingTaskId(null); setEditPrompt(''); 
    }
  };

  const spreadTaskWithAi = async (task) => {
    if (!user || !checkApiKey()) return;
    setIsSpreadingTask(true);
    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const prompt = `Suddividi e distribuisci questo obiettivo "${task.title}" (${task.estimatedMinutes || 120} min) nei prossimi giorni. Oggi è ${formatLocalDate(new Date())}. 
      Restituisci SOLO un array JSON valido: [{"title": "Nome sessione", "estimatedMinutes": 45, "date": "YYYY-MM-DD", "project": "${task.project || 'Generale'}"}]`;
      const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const newTasks = JSON.parse(data.candidates[0].content.parts[0].text);
        for (const nt of newTasks) {
          await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'), { 
            title: nt.title, 
            status: 'todo', 
            date: nt.date, 
            estimatedMinutes: nt.estimatedMinutes || 45, 
            usedMinutes: 0, 
            project: nt.project || task.project || 'Generale', 
            createdAt: new Date().toISOString() 
          });
        }
        await deleteTask(task.id);
      }
    } catch (error) { 
      console.error("Errore nella distribuzione del task:", error); 
    } finally { 
      setIsSpreadingTask(false); 
    }
  };

  const icebreakerAi = async (task) => {
    if (!user || !checkApiKey()) return;
    setIsIcebreaking(true);
    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const prompt = `L'utente sperimenta un blocco mentale per l'attività: "${task.title}". 
      Trasformala nella micro-azione fisica più semplice, rassicurante e immediata possibile da completare in massimo 5 minuti per rompere la frizione.
      Restituisci SOLO un oggetto JSON: {"title": "Titolo micro-azione", "estimatedMinutes": 5}`;
      const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', task.id), { 
          title: parsed.title, 
          estimatedMinutes: parsed.estimatedMinutes || 5 
        });
      }
    } catch (error) { 
      console.error("Errore nel processo rompi-ghiaccio:", error); 
    } finally { 
      setIsIcebreaking(false); 
    }
  };

  // Pianificazione specifica sul singolo progetto ed elaborazione report complessivo
  const handleGenerateProjectPlan = async (projectName) => {
    if (!checkApiKey()) return;
    setIsGeneratingProjectPlan(true);
    try {
      const pTasks = tasks.filter(t => (t.project || 'Generale') === projectName);
      const doneTasks = pTasks.filter(t => t.status === 'completed').map(t => `- ${t.title}`).join("\n");
      const todoTasks = pTasks.filter(t => t.status !== 'completed').map(t => `- ${t.title}`).join("\n");
      const annotationsText = projectAnnotations.map(a => `- ${a.text}`).join("\n");

      const prompt = `Analizza il progetto "${projectName}".
      Dettagli e appunti dell'utente:
      ${annotationsText || "Nessuno disponibile"}
      Attività completate: ${doneTasks || "Nessuna"}
      Attività da fare: ${todoTasks || "Nessuna"}
      Genera 4-5 task operativi specifici ed immediati basati su questi elementi.
      Restituisci SOLO un array JSON valido: [{"title": "Nome Task", "estimatedMinutes": 45}]`;
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        setProjectPlanTasks(JSON.parse(data.candidates[0].content.parts[0].text));
      }
    } catch (error) { 
      console.error("Errore nella generazione del piano progetto:", error); 
    } finally { 
      setIsGeneratingProjectPlan(false); 
    }
  };

  const addPlanTaskToBoard = async (planTask, forceProjectName = null) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'), {
        title: planTask.title, 
        status: 'todo', 
        date: formatLocalDate(new Date()), 
        estimatedMinutes: Number(planTask.estimatedMinutes) || 30, 
        usedMinutes: 0, 
        project: forceProjectName || planTask.project || 'Generale', 
        createdAt: new Date().toISOString()
      });
      if (forceProjectName) {
        setProjectPlanTasks(prev => prev.filter(t => t !== planTask));
      } else {
        setReportPlanTasks(prev => prev.filter(t => t !== planTask));
      }
    } catch(e) { 
      console.error("Errore nell'aggiunta del task del piano strategico:", e); 
    }
  };

  const editProjPlanTaskWithAi = async (index) => {
    if (!checkApiKey() || !projPlanEditPrompt.trim()) return;
    setIsEditingProjPlanAi(true);
    try {
      const task = projectPlanTasks[index];
      const prompt = `Modifica questo task pianificato del progetto: Titolo: "${task.title}", Minuti: "${task.estimatedMinutes}". 
      Istruzione: "${projPlanEditPrompt}". 
      Restituisci SOLO un oggetto JSON: {"title": "Nuovo titolo", "estimatedMinutes": intero}`;
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        const updated = [...projectPlanTasks];
        updated[index] = { ...updated[index], ...parsed };
        setProjectPlanTasks(updated);
      }
    } catch (error) { 
      console.error("Errore nella modifica del task con IA:", error); 
    } finally { 
      setIsEditingProjPlanAi(false); setEditingProjPlanIndex(null); setProjPlanEditPrompt(''); 
    }
  };

  const updateProjPlanTaskManual = (index, field, value) => {
    const updated = [...projectPlanTasks];
    updated[index][field] = field === 'estimatedMinutes' ? Number(value) : value;
    setProjectPlanTasks(updated);
  };

  const handleStartTimer = (task) => {
    setActiveTask(task);
    setTimerSeconds(0);
    setPausedSeconds(0);
    setTimerIsPaused(false);
    setIsTimerRunning(true);
  };

  const handleStopTimer = () => {
    setIsTimerRunning(false);
    setShowReview(true);
  };

  const handleGenerateNextTasks = async () => {
    if (!activeTask || !checkApiKey()) return;
    setIsGeneratingNextTasks(true);
    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const prompt = `L'utente ha appena lavorato su "${activeTask.title}". Note registrate: "${reviewNote}". 
      In base a queste informazioni, proponi 2-3 attività successive logiche.
      Restituisci SOLO un array JSON: [{"title": "Nome attività successiva", "estimatedMinutes": 30}]`;
      const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) { 
        setSuggestedNextTasks([...suggestedNextTasks, ...JSON.parse(data.candidates[0].content.parts[0].text)]); 
      }
    } catch (error) { 
      console.error("Errore nella generazione dei passi successivi:", error); 
    } finally { 
      setIsGeneratingNextTasks(false); 
    }
  };

  const handleSaveReview = async () => {
    if (!user || !activeTask) return;
    try {
      const minutesSpent = Math.ceil(timerSeconds / 60);
      const pausedSpent = Math.ceil(pausedSeconds / 60);
      
      const logData = {
        taskId: activeTask.id,
        taskTitle: activeTask.title,
        project: activeTask.project || 'Generale',
        date: formatLocalDate(new Date()),
        dayOfWeek: new Date().getDay(), 
        hourOfDay: new Date().getHours(), 
        minutesWorked: minutesSpent,
        minutesPaused: pausedSpent,
        energyLevel: energyLevel,
        timestamp: new Date().toISOString()
      };
      
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'productivity_logs'), logData);

      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', activeTask.id), {
        status: reviewStatus,
        usedMinutes: (activeTask.usedMinutes || 0) + minutesSpent,
        lastNote: reviewNote
      });

      for (const st of suggestedNextTasks) {
        if (st.title.trim()) {
           await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'), {
              title: st.title.trim(),
              status: 'todo',
              date: activeTask.date || null,
              estimatedMinutes: Number(st.estimatedMinutes) || 30,
              usedMinutes: 0,
              project: activeTask.project || 'Generale',
              createdAt: new Date().toISOString()
           });
        }
      }

      setShowReview(false);
      setActiveTask(null);
      setTimerSeconds(0);
      setPausedSeconds(0);
      setReviewNote('');
      setSuggestedNextTasks([]);
    } catch (error) {
      console.error("Errore nel salvataggio della recensione del timer:", error);
    }
  };

  const handleGenerateReport = async () => {
    if (!checkApiKey()) return;
    setIsGeneratingReport(true);
    try {
      const currentTotalUsed = tasks.reduce((acc, t) => acc + (Number(t.usedMinutes) || 0), 0);
      const currentProjects = [...new Set([...dbProjects.map(p => p.name), ...tasks.map(t => t.project || 'Generale')])];
      const doneTasks = tasks.filter(t => t.status === 'completed').map(t => `- [${t.project || 'Generale'}] ${t.title}`).join("\n");
      const todoTasks = tasks.filter(t => t.status !== 'completed').map(t => `- [${t.project || 'Generale'}] ${t.title}`).join("\n");
      
      const prompt = `Agisci come Tutor e Coach. 
      Analizza lo stato del lavoro in modo empatico riducendo l'ansia in base al livello energetico impostato ("${energyLevel}").
      Dati correnti:
      - Minuti lavorati: ${currentTotalUsed} min.
      - Progetti attivi: ${currentProjects.join(', ')}.
      - Attività chiuse: ${doneTasks || "Nessuna"}
      - Attività in sospeso: ${todoTasks || "Nessuna"}
      
      Restituisci SOLO un oggetto JSON valido strutturato in questo modo:
      {
        "analysis": "Un testo discorsivo in italiano di massimo 150 parole. Analisi psicologica ed energetica con consigli di biohacking.",
        "projectSteps": [
          {"title": "Mossa strategica a livello di progetto", "estimatedMinutes": 20, "project": "Nome del progetto"}
        ]
      }`;
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) 
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        setReportAnalysis(parsed.analysis || '');
        setReportPlanTasks(parsed.projectSteps || []);
      }
    } catch (error) { 
      console.error("Errore nella generazione del report globale:", error); 
    } finally { 
      setIsGeneratingReport(false); 
    }
  };

  // Algoritmo predittivo e di apprendimento cronobiologico sui logs
  const getBioAnalytics = () => {
    const dayMinutes = [0, 0, 0, 0, 0, 0, 0];
    const hourMinutes = Array(24).fill(0);
    const projectTime = {};

    productivityLogs.forEach(log => {
      const mins = Number(log.minutesWorked) || 0;
      const day = Number(log.dayOfWeek);
      const hour = Number(log.hourOfDay);
      const proj = log.project || 'Generale';

      if (day >= 0 && day <= 6) dayMinutes[day] += mins;
      if (hour >= 0 && hour <= 23) hourMinutes[hour] += mins;

      if (!projectTime[proj]) {
        projectTime[proj] = { total: 0, highEnergy: 0 };
      }
      projectTime[proj].total += mins;
      if (log.energyLevel === 'high') {
        projectTime[proj].highEnergy += mins;
      }
    });

    const dayNames = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
    let maxDayVal = -1;
    let peakDay = 'Nessuno';
    dayMinutes.forEach((mins, idx) => {
      if (mins > maxDayVal && mins > 0) {
        maxDayVal = mins;
        peakDay = dayNames[idx];
      }
    });

    let maxHourVal = -1;
    let peakHour = 'Nessuna';
    hourMinutes.forEach((mins, idx) => {
      if (mins > maxHourVal && mins > 0) {
        maxHourVal = mins;
        peakHour = `${idx.toString().padStart(2, '0')}:00 - ${(idx + 1).toString().padStart(2, '0')}:00`;
      }
    });

    const sortedProjects = Object.entries(projectTime).map(([name, data]) => ({
      name,
      total: data.total,
      ratio: data.total > 0 ? Math.round((data.highEnergy / data.total) * 100) : 0
    })).sort((a, b) => b.total - a.total);

    return {
      dayMinutes,
      hourMinutes,
      peakDay,
      peakHour,
      sortedProjects,
      hasData: productivityLogs.length > 0
    };
  };

  const analytics = getBioAnalytics();

  // Generatore di orari e blocchi temporali di lavoro (Time Blocking)
  const generateDailyAgenda = () => {
    const sD = new Date(`1970-01-01T${workdayStart}:00`); 
    const eD = new Date(`1970-01-01T${workdayEnd}:00`);
    const lS = new Date(`1970-01-01T${lunchStart}:00`); 
    const lE = new Date(`1970-01-01T${lunchEnd}:00`);
    let currentTime = new Date(sD); 
    let slots = [];
    const todayStringLocal = formatLocalDate(new Date());
    const todayTodos = tasks.filter(t => t.date === todayStringLocal && t.status !== 'completed');

    // Moltiplicatori fisiologici adattivi sul tempo
    let multiplier = 1.0;
    let bufferMins = 10;
    if (energyLevel === 'high') {
      multiplier = 0.85; 
      bufferMins = 5;    
    } else if (energyLevel === 'low') {
      multiplier = 1.3;  
      bufferMins = 20;   
    }

    todayTodos.forEach(task => {
      if (currentTime >= eD) return; 
      let taskMins = Math.round((Number(task.estimatedMinutes) || 30) * multiplier);
      
      if (energyLevel === 'low' && taskMins > 45) {
        taskMins = 35;
      }

      let taskStart = new Date(currentTime);
      let taskEndTemp = new Date(currentTime.getTime() + taskMins * 60000);
      
      if (currentTime <= lS && taskEndTemp > lS) {
        slots.push({ 
          id: 'lunch', 
          title: '🍽️ Pausa Pranzo Rigenerante', 
          timeStr: `${lunchStart} - ${lunchEnd}`, 
          type: 'break',
          tip: 'Fisiologicamente vitale per rifornire il cervello di glucosio!'
        });
        currentTime = new Date(lE); 
        taskStart = new Date(currentTime); 
        taskEndTemp = new Date(currentTime.getTime() + taskMins * 60000);
      }
      
      let taskEnd = taskEndTemp > eD ? new Date(eD) : taskEndTemp;
      const formatT = (d) => d.toTimeString().substring(0,5);
      
      let bioTip = "Ritmo di lavoro standard.";
      if (energyLevel === 'high') {
        bioTip = "🔥 Alta concentrazione. Sfrutta questo slot per Deep Work duro.";
      } else if (energyLevel === 'low') {
        bioTip = "🐌 Energia limitata. Lavora a passo felpato e con gentilezza verso te stesso.";
      }

      slots.push({ 
        id: task.id, 
        title: task.title, 
        project: task.project, 
        timeStr: `${formatT(taskStart)} - ${formatT(taskEnd)}`, 
        type: 'task',
        tip: bioTip
      });
      currentTime = taskEnd;

      if (currentTime < eD && task !== todayTodos[todayTodos.length - 1]) {
        const breakStart = new Date(currentTime);
        const breakEnd = new Date(currentTime.getTime() + bufferMins * 60000);
        slots.push({
          id: `buffer-${task.id}`,
          title: energyLevel === 'low' ? '☕ Recupero Bioenergetico Attivo' : '⏱️ Reset Cognitivo e Buffer',
          timeStr: `${formatT(breakStart)} - ${formatT(breakEnd)}`,
          type: 'break',
          tip: energyLevel === 'low' ? 'Fai stretching, bevi acqua ed ossigena la corteccia prefrontale.' : 'Fai riposare gli occhi lontano dallo schermo.'
        });
        currentTime = breakEnd;
      }
    });
    
    if (!slots.some(s => s.id === 'lunch') && currentTime > lS) {
      slots.push({ 
        id: 'lunch', 
        title: '🍽️ Pausa Pranzo', 
        timeStr: `${lunchStart} - ${lunchEnd}`, 
        type: 'break',
        tip: 'Stacca completamente la mente dagli schermi!'
      });
    }
    slots.sort((a, b) => a.timeStr.localeCompare(b.timeStr));
    setDailyAgenda(slots);
  };

  const handleOptimizeEnergyAgenda = async () => {
    if (!checkApiKey()) return;
    setIsOptimizingEnergy(true);
    try {
      const todayStringLocal = formatLocalDate(new Date());
      const todayTodos = tasks.filter(t => t.date === todayStringLocal && t.status !== 'completed').map(t => ({
        id: t.id,
        title: t.title,
        estimatedMinutes: t.estimatedMinutes || 30,
        project: t.project || 'Generale'
      }));

      if (todayTodos.length === 0) {
        setEnergyBiohackTip("Nessun compito pianificato per oggi nel tuo calendario. Pianifica qualcosa prima di ottimizzare!");
        setIsOptimizingEnergy(false);
        return;
      }

      const prompt = `Sei un neuroscienziato ed esperto di biohacking della produttività.
      L'utente oggi ha un livello di energia auto-valutato: "${energyLevel.toUpperCase()}".
      Orario di lavoro: dalle ${workdayStart} alle ${workdayEnd}.
      Pausa pranzo: dalle ${lunchStart} alle ${lunchEnd}.
      Compiti da organizzare oggi:
      ${JSON.stringify(todayTodos)}
      
      REGOLE DI NEURO-PRODUTTIVITÀ:
      1. Se l'energia è HIGH: Sposta i compiti più lunghi e faticosi per primi (Deep Work). Accorcia le pause.
      2. Se l'energia è LOW: Spezza i compiti pesanti. Inserisci obbligatoriamente blocchi di riposo rigenerante (break) di 15-20 min dopo ogni task. Consiglia micro-azioni fisiche.
      3. Se l'energia è MEDIUM: Organizza i task in sequenza Pomodoro bilanciata.
      
      Restituisci ESCLUSIVAMENTE un oggetto JSON valido con questa struttura esatta:
      {
        "biohackTip": "Un consiglio psicofisico personalizzato di max 2 righe in italiano per affrontare la giornata.",
        "agenda": [
          {
            "id": "id_del_task_o_pausa",
            "title": "Titolo del task o descrizione della pausa attiva",
            "project": "Nome del progetto o null",
            "timeStr": "HH:MM - HH:MM",
            "type": "task" o "break",
            "tip": "Mini pillola scientifica specifica per questo blocco temporale (max 1 frase)"
          }
        ]
      }`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } })
      });
      const data = await response.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
        setEnergyBiohackTip(parsed.biohackTip);
        setDailyAgenda(parsed.agenda);
      }
    } catch (error) {
      console.error("Errore nell'ottimizzazione energetica:", error);
    } finally {
      setIsOptimizingEnergy(false);
    }
  };

  const lunchDurationMin = Math.max(0, (new Date(`1970-01-01T${lunchEnd}:00`) - new Date(`1970-01-01T${lunchStart}:00`)) / 60000);
  const totalWorkdayMinutes = Math.max(0, (new Date(`1970-01-01T${workdayEnd}:00`) - new Date(`1970-01-01T${workdayStart}:00`)) / 60000);
  
  const todayString = formatLocalDate(new Date());
  const todayTasks = tasks.filter(t => t.date === todayString || (!t.date && t.status !== 'completed'));
  const totalEstimatedMinutes = todayTasks.reduce((acc, t) => acc + (Number(t.estimatedMinutes) || 0), 0);
  const totalUsedMinutes = tasks.reduce((acc, t) => acc + (Number(t.usedMinutes) || 0), 0);
  const availableMinutes = totalWorkdayMinutes - lunchDurationMin - shortBreaksMinutes - externalEventsMinutes - totalEstimatedMinutes;

  const getProjectStats = (projectName) => {
    const dbProj = dbProjects.find(p => p.name === projectName);
    const pTasks = tasks.filter(t => (t.project || 'Generale') === projectName);
    const completedTasks = pTasks.filter(t => t.status === 'completed').length;
    const usedM = pTasks.reduce((acc, t) => acc + (Number(t.usedMinutes) || 0), 0);
    const taskEstM = pTasks.reduce((acc, t) => acc + (Number(t.estimatedMinutes) || 0), 0);
    const totalEstM = dbProj?.totalEstimatedMinutes ? dbProj.totalEstimatedMinutes : taskEstM;
    const availableM = Math.max(0, totalEstM - usedM);
    const progress = totalEstM === 0 ? 0 : Math.min(100, Math.round((usedM / totalEstM) * 100));
    return { id: dbProj?.id, deadline: dbProj?.deadline, totalTasks: pTasks.length, completedTasks, totalEstMin: totalEstM, usedMin: usedM, availableMin: availableM, progress };
  };

  const getDaysInMonthGrid = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthOffset);
    const year = d.getFullYear();
    const month = d.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const shiftedFirstDay = firstDayIdx === 0 ? 6 : firstDayIdx - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();
    const grid = [];
    for (let i = 0; i < shiftedFirstDay; i++) {
      grid.push(null);
    }
    for (let day = 1; day <= totalDays; day++) {
      grid.push(new Date(year, month, day));
    }
    return grid;
  };

  const getMonthYearString = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthOffset);
    return d.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  };

  const handleOpenDayDetail = (dateStr) => {
    setSelectedCalendarDate(dateStr);
    setIsDayDetailOpen(true);
  };

  const renderTaskCard = (task, columnId) => (
    <div key={task.id} className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 group hover:shadow-md transition-all flex flex-col">
      <div className="flex justify-between items-start mb-2">
        <div className="flex-1 mr-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full mb-1 inline-block">{task.project || 'Generale'}</span>
          <p className="font-medium text-slate-800 break-words">{task.title}</p>
        </div>
        {task.status !== 'completed' && (
          <button onClick={() => handleStartTimer(task)} className="p-1.5 bg-emerald-100 text-emerald-600 hover:bg-emerald-200 rounded-full transition-colors flex-shrink-0" title="Avvia Flusso">
            <Play className="w-4 h-4 fill-current" />
          </button>
        )}
      </div>
      
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2 rounded-md focus-within:ring-2 focus-within:ring-indigo-300 transition-shadow">
          <CalendarIcon className="w-3 h-3" />
          <input 
            type="date" 
            value={task.date || ''} 
            onChange={(e) => updateTaskField(task.id, 'date', e.target.value)} 
            className="bg-transparent border-none outline-none py-1 w-[115px] text-slate-600 cursor-pointer text-xs" 
            title="Modifica data"
          />
        </div>
        <div className="flex items-center gap-1 text-xs text-indigo-600 bg-indigo-50 px-2 rounded-md focus-within:ring-2 focus-within:ring-indigo-300 transition-shadow">
          <Clock className="w-3 h-3" />
          <span className="pl-1 text-slate-500">{task.usedMinutes || 0} /</span>
          <input 
            type="number" 
            value={task.estimatedMinutes || ''} 
            onChange={(e) => updateTaskField(task.id, 'estimatedMinutes', Number(e.target.value))} 
            className="bg-transparent border-none outline-none py-1 w-10 text-indigo-700 font-medium font-sans text-xs text-center" 
            title="Modifica stima minuti"
          />
          <span>min</span>
        </div>
      </div>
      
      <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-50">
        <div className="flex gap-1">
          {columnId === 'in-progress' && <button onClick={() => updateTaskStatus(task.id, 'todo')} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"><ArrowLeft className="w-4 h-4" /></button>}
          {columnId === 'completed' && <button onClick={() => updateTaskStatus(task.id, 'in-progress')} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"><ArrowLeft className="w-4 h-4" /></button>}
          {columnId === 'todo' && <button onClick={() => updateTaskStatus(task.id, 'in-progress')} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"><ArrowRight className="w-4 h-4" /></button>}
          {columnId === 'in-progress' && <button onClick={() => updateTaskStatus(task.id, 'completed')} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"><ArrowRight className="w-4 h-4" /></button>}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all focus-within:opacity-100">
          <button onClick={() => icebreakerAi(task)} disabled={isIcebreaking} className="p-1.5 text-slate-400 hover:text-yellow-500 hover:bg-yellow-50 rounded-md disabled:opacity-50" title="Rompi-ghiaccio IA (Sblocco Mentale)">
            <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
          </button>
          <button onClick={() => spreadTaskWithAi(task)} disabled={isSpreadingTask} className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-md disabled:opacity-50" title="Spalma nel calendario">
            <CalendarDays className="w-4 h-4" />
          </button>
          <button onClick={() => setEditingTaskId(task.id)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md" title="Modifica IA">
            <PenLine className="w-4 h-4" />
          </button>
          <button onClick={() => breakDownTask(task)} className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-md" title="Scomponi IA">
            <Wand2 className="w-4 h-4" />
          </button>
          <button onClick={() => deleteTask(task.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md" title="Cancellazione">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      {editingTaskId === task.id && (
        <div className="mt-3 bg-indigo-50 p-2 rounded-lg border border-indigo-100 flex gap-2">
          <input 
            type="text" 
            autoFocus 
            value={editPrompt} 
            onChange={(e) => setEditPrompt(e.target.value)} 
            placeholder="es: Sposta a domani..." 
            className="flex-1 text-sm px-2 py-1 rounded border outline-none font-sans" 
            onKeyDown={(e) => e.key === 'Enter' && editTaskWithAi(task)} 
          />
          <button onClick={() => editTaskWithAi(task)} disabled={isEditingAi} className="p-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50">
            <Sparkles className="w-4 h-4" />
          </button>
          <button onClick={() => setEditingTaskId(null)} className="p-1 text-slate-400">
            <Square className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );

  const renderProjectsOverview = () => (
    <div className="mt-12">
      <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2 border-b pb-2"><Briefcase className="w-6 h-6 text-indigo-500" /> Panoramica Progetti</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {uniqueProjects.map(p => {
          const stats = getProjectStats(p);
          return (
            <div key={p} onClick={() => openProjectDetails(p)} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow relative cursor-pointer group">
              <div className="absolute top-4 right-4 bg-indigo-50 text-indigo-600 px-2 py-1 text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity">Apri</div>
              <div className="flex flex-col mb-4">
                <h4 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-1"><Folder className="w-5 h-5 text-sky-500" /> {p}</h4>
                {stats.deadline && <span className="text-xs text-slate-500 flex items-center gap-1"><CalendarIcon className="w-3 h-3"/> Scadenza: {stats.deadline}</span>}
              </div>
              <div className="flex justify-between items-end mb-2">
                <div className="text-sm">
                  <span className="block text-slate-500">Ore disponibili:</span>
                  <span className="font-bold text-emerald-600 text-lg">{(stats.availableMin / 60).toFixed(1)}h</span>
                </div>
                <div className="text-right text-sm">
                  <span className="block text-slate-500">Usate / Totali:</span>
                  <span className="font-bold text-slate-700">{(stats.usedMin / 60).toFixed(1)}h / {(stats.totalEstMin / 60).toFixed(1)}h</span>
                </div>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 mb-1 overflow-hidden">
                <div className={`h-2.5 rounded-full transition-all ${stats.progress > 90 ? 'bg-amber-500' : 'bg-indigo-500'}`} style={{ width: `${stats.progress}%` }}></div>
              </div>
              <div className="text-right text-xs font-bold text-slate-400 mb-4">{stats.progress}% completato</div>
              <div className="flex justify-between text-sm text-slate-500 pt-3 border-t border-slate-100 font-sans">
                <span className="bg-slate-50 px-2 py-1 rounded">Task chiusi: {stats.completedTasks}/{stats.totalTasks}</span>
              </div>
            </div>
          );
        })}
        {uniqueProjects.length === 0 && <div className="col-span-full text-center py-12 text-slate-400 italic">Nessun progetto trovato.</div>}
      </div>
    </div>
  );

  const openProjectDetails = (projectName) => {
    setCurrentProject(projectName);
    setActiveView('progetto-dettaglio');
    setProjectPlanTasks([]); 
  };

  const renderEnergyTunerWidget = () => (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 border-b pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-base">Sintonizzatore di Energia Giornaliera</h3>
            <p className="text-xs text-slate-500">Adatta all'istante l'agenda quotidiana in base alla tua stanchezza cerebrale.</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
          <button 
            onClick={() => { setEnergyLevel('low'); setEnergyBiohackTip(''); }} 
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-all ${energyLevel === 'low' ? 'bg-amber-100 text-amber-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            🐌 Low Energy
          </button>
          <button 
            onClick={() => { setEnergyLevel('medium'); setEnergyBiohackTip(''); }} 
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-all ${energyLevel === 'medium' ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            ⚖️ Balanced
          </button>
          <button 
            onClick={() => { setEnergyLevel('high'); setEnergyBiohackTip(''); }} 
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-all ${energyLevel === 'high' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            ⚡ High Focus
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
        <div className="lg:col-span-1 bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center gap-4">
          <div className="relative flex items-center justify-center">
            <div className="w-12 h-20 border-2 border-slate-300 rounded-lg p-1 flex flex-col justify-end relative">
              <div className="w-4 h-1.5 bg-slate-300 absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-t"></div>
              <div 
                className={`w-full rounded transition-all duration-1000 ${
                  mentalBattery > 70 ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 
                  mentalBattery > 35 ? 'bg-amber-500 shadow-[0_0_10px_#f59e0b]' : 
                  'bg-rose-500 shadow-[0_0_10px_#ef4444]'
                }`}
                style={{ height: `${mentalBattery}%` }}
              ></div>
            </div>
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase">Batteria Mentale</span>
            <span className="text-xl font-extrabold text-slate-800 font-mono">{Math.round(mentalBattery)}%</span>
            <span className="block text-[10px] text-slate-500 italic mt-1 leading-tight">
              {isTimerRunning && !timerIsPaused ? 'Consumo attivo...' : timerIsPaused ? 'Ricarica attiva ☕' : 'Stabile. Avvia un timer.'}
            </span>
          </div>
        </div>

        <div className="lg:col-span-2 text-xs text-slate-600">
          {energyLevel === 'low' && (
            <p className="italic">💡 <strong>Profilo Rigenerante:</strong> I task stimati si dilatano del 30% per alleggerire la pressione. Ad ogni slot è associata una pausa di recupero di 20 min. Fai stretching e idratati.</p>
          )}
          {energyLevel === 'medium' && (
            <p className="italic">💡 <strong>Profilo Standard:</strong> Struttura Pomodoro classica bilanciata (30-45 min di focus e 10 min di sblocco cognitivo).</p>
          )}
          {energyLevel === 'high' && (
            <p className="italic">💡 <strong>Profilo Deep Work:</strong> Sei al massimo! Pause ridotte e blocchi compatti per massimizzare il rendimento del tuo picco naturale.</p>
          )}
        </div>

        <div className="lg:col-span-1 flex justify-end">
          <button 
            onClick={handleOptimizeEnergyAgenda}
            disabled={isOptimizingEnergy}
            className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-3 rounded-lg font-bold transition-all border border-indigo-200 flex items-center justify-center gap-1.5"
          >
            <BrainCircuit className="w-4 h-4" />
            {isOptimizingEnergy ? 'Calcolo Neuro-Agenda...' : 'Ottimizza Agenda con Bio-IA'}
          </button>
        </div>
      </div>

      {energyBiohackTip && (
        <div className="mt-3 p-3 bg-indigo-50 border border-indigo-100 text-indigo-950 rounded-lg text-xs font-medium flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-indigo-900">Consiglio Bioenergetico IA: </span>
            {energyBiohackTip}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto">
        
        {/* INTESTAZIONE PRINCIPALE */}
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">Pianificatore Strategico</h1>
            <p className="text-slate-500 font-medium">Gestisci progetti, tempo e flusso lavorativo in base alla tua bio-energia quotidiana.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            
            <button 
              onClick={handleGenerateAudioBriefing}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all shadow-sm ${
                isPlayingBriefing 
                ? 'bg-rose-100 text-rose-700 animate-pulse border border-rose-300' 
                : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
              }`}
              title="Ascolta il briefing vocale basato sulla tua bacheca"
            >
              {isPlayingBriefing ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {isPlayingBriefing ? "Ferma Coach" : "Ascolta Coach Vocale"}
            </button>

            <button onClick={() => setShowKeyModal(true)} className="text-slate-400 hover:text-indigo-600 transition-colors p-2 hover:bg-slate-100 rounded-full" title="Configura Chiave API IA">
              <Sparkles className="w-6 h-6 text-indigo-500 animate-pulse" />
            </button>
            <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4 text-sm">
              <div>
                <span className="block text-slate-400 text-xs uppercase font-bold">Stima Oggi</span>
                <span className="font-semibold text-slate-700">{totalEstimatedMinutes} min</span>
              </div>
              <div className="w-px h-8 bg-slate-200"></div>
              <div>
                <span className="block text-indigo-400 text-xs uppercase font-bold">Flusso Totale</span>
                <span className="font-semibold text-indigo-700">{totalUsedMinutes} min</span>
              </div>
            </div>
          </div>
        </header>

        {/* SINTONIZZATORE ADATTIVO */}
        {activeView !== 'progetto-dettaglio' && renderEnergyTunerWidget()}

        {/* COMPILATORE ATTIVITÀ */}
        {activeView !== 'progetto-dettaglio' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-8 overflow-hidden">
            <div className="flex border-b border-slate-100">
              <button className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${!isSmartAdding ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`} onClick={() => setIsSmartAdding(false)}>Aggiungi Task</button>
              <button className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2 ${isSmartAdding ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`} onClick={() => setIsSmartAdding(true)}><Sparkles className="w-4 h-4" /> Smart Add (IA)</button>
            </div>
            <div className="p-4">
              {!isSmartAdding ? (
                <form onSubmit={(e) => handleAddTask(e)} className="flex gap-2 flex-col md:flex-row items-center">
                  <input type="text" value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} placeholder="Cosa devi fare?" className="flex-1 w-full px-4 py-2.5 rounded-lg border outline-none focus:border-indigo-500 text-sm font-sans" />
                  <select value={newTaskProject} onChange={e => setNewTaskProject(e.target.value)} className="w-full md:w-40 px-4 py-2.5 rounded-lg border bg-white outline-none focus:border-indigo-500 text-sm">
                    <option value="">No Progetto</option>
                    {uniqueProjects.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input type="date" value={newTaskDate} onChange={e => setNewTaskDate(e.target.value)} className="w-full md:w-auto px-4 py-2.5 rounded-lg border outline-none text-slate-600 focus:border-indigo-500 text-sm" />
                  <input type="number" value={newTaskMinutes} onChange={e => setNewTaskMinutes(e.target.value)} placeholder="Min." className="w-full md:w-24 px-4 py-2.5 rounded-lg border outline-none focus:border-indigo-500 text-sm" />
                  <button type="submit" disabled={!newTaskTitle.trim()} className="w-full md:w-auto bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 text-sm"><Plus className="w-5 h-5" /> Add</button>
                </form>
              ) : (
                <form onSubmit={handleSmartAdd} className="flex gap-2 flex-col sm:flex-row">
                  <input type="text" value={smartAddText} onChange={e => setSmartAddText(e.target.value)} placeholder="Es: Sviluppare feature per il progetto Sito Web domani per 45 min..." className="flex-1 px-4 py-2.5 rounded-lg border outline-none bg-indigo-50/30 text-sm" />
                  <button type="submit" disabled={!smartAddText.trim() || isSmartAdding} className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium text-sm">{isSmartAdding ? 'Analizzando...' : 'Genera'}</button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* TABS DI NAVIGAZIONE */}
        {activeView !== 'progetto-dettaglio' && (
          <div className="flex flex-wrap justify-center md:justify-end mb-6 gap-2">
            <button onClick={() => setActiveView('idee')} className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${activeView === 'idee' ? 'bg-amber-100 text-amber-700' : 'bg-white text-slate-600'}`}><Lightbulb className="w-4 h-4" />Idee & Appunti</button>
            <button onClick={() => setActiveView('bacheca')} className={`px-4 py-2 rounded-lg font-medium ${activeView === 'bacheca' ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-600'}`}>Bacheca</button>
            <button onClick={() => setActiveView('calendario')} className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${activeView === 'calendario' ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-600'}`}><CalendarIcon className="w-4 h-4" />Calendario</button>
            <button onClick={() => setActiveView('progetti')} className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${activeView === 'progetti' ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-600'}`}><Folder className="w-4 h-4" />Progetti</button>
            <button onClick={() => setActiveView('informe')} className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${activeView === 'informe' ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-600'}`}><BarChart2 className="w-4 h-4" />Informe & Piano</button>
          </div>
        )}

        {/* --- VISTA: INCUBATORE IDEE --- */}
        {activeView === 'idee' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[600px]">
              <div className="p-4 border-b border-slate-100 bg-amber-50 rounded-t-xl flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-500" />
                <h2 className="font-bold text-amber-900">Cassetto delle Idee</h2>
              </div>
              <div className="p-4 border-b border-slate-100">
                <form onSubmit={handleAddIdea} className="flex gap-2 flex-col">
                  <textarea value={newIdeaText} onChange={e => setNewIdeaText(e.target.value)} placeholder="Ti è venuta un'idea? Buttala qui e libera la mente..." className="w-full px-3 py-2 rounded-lg border outline-none focus:border-amber-400 bg-slate-50 text-sm h-24 resize-none font-sans" />
                  <button type="submit" disabled={!newIdeaText.trim()} className="w-full bg-amber-500 hover:bg-amber-600 text-white py-2 rounded-lg font-medium text-sm transition-colors">Salva Idea</button>
                </form>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {ideas.map(idea => (
                  <div key={idea.id} onClick={() => setSelectedIdea(idea)} className={`p-3 rounded-lg border cursor-pointer transition-colors relative group ${selectedIdea?.id === idea.id ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200 hover:border-amber-200'}`}>
                    <p className="text-sm text-slate-700 line-clamp-3 font-sans">{idea.text}</p>
                    {idea.analysis && <span className="absolute top-2 right-2 text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded font-bold">Analizzata</span>}
                    <button onClick={(e) => { e.stopPropagation(); deleteIdea(idea.id); }} className="absolute bottom-2 right-2 p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity bg-white rounded"><Trash2 className="w-4 h-4"/></button>
                  </div>
                ))}
                {ideas.length === 0 && <p className="text-center text-slate-400 text-sm italic mt-8 font-medium">Nessuna idea rimasta in sospeso.</p>}
              </div>
            </div>

            <div className="lg:col-span-2">
              {selectedIdea ? (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 h-full flex flex-col">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-start">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Briefcase className="w-6 h-6 text-indigo-500"/> Laboratorio Critico</h2>
                    {!selectedIdea.analysis && (
                      <button onClick={() => analyzeIdeaWithAi(selectedIdea)} disabled={isAnalyzingIdea} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm shadow-sm transition-all">
                        {isAnalyzingIdea ? <><Sparkles className="w-4 h-4 animate-spin"/> Analizzando...</> : <><BrainCircuit className="w-4 h-4"/> Validazione Critica (IA)</>}
                      </button>
                    )}
                  </div>
                  
                  <div className="p-6 flex-1 overflow-y-auto bg-slate-50">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-6">
                      <h4 className="text-xs uppercase font-bold text-slate-400 mb-2">Idea Originale</h4>
                      <p className="text-slate-700 font-medium font-sans">{selectedIdea.text}</p>
                    </div>

                    {isAnalyzingIdea && (
                      <div className="flex flex-col items-center justify-center py-12 text-indigo-400 gap-3">
                        <Sparkles className="w-8 h-8 animate-spin" />
                        <p className="text-sm font-medium">Sto testando la fattibilità reale dell'idea...</p>
                      </div>
                    )}

                    {selectedIdea.analysis && (
                      <div className="space-y-6">
                        <div className="bg-indigo-50 p-5 rounded-xl border border-indigo-100">
                          <h4 className="text-sm font-bold text-indigo-900 mb-2 flex items-center gap-2"><Wand2 className="w-4 h-4"/> Sintesi e Chiarificazione</h4>
                          <p className="text-indigo-800 font-medium">{selectedIdea.analysis.synthesis}</p>
                        </div>
                        
                        <div>
                          <h4 className="text-md font-bold text-slate-800 mb-3 border-b pb-2">Domande Scomode (Test di Validità)</h4>
                          <ul className="space-y-3">
                            {selectedIdea.analysis.criticalQuestions.map((q, i) => (
                              <li key={i} className="flex gap-3 bg-white p-4 rounded-lg border border-rose-100 shadow-sm">
                                <span className="flex-shrink-0 w-6 h-6 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center font-bold text-xs">{i+1}</span>
                                <span className="text-slate-700 text-sm font-medium font-sans">{q}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 text-white">
                          <h4 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider">Verdetto Strategico</h4>
                          <p className="text-slate-100 font-medium leading-relaxed">{selectedIdea.analysis.verdict}</p>
                        </div>
                        
                        <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                          <button onClick={() => deleteIdea(selectedIdea.id)} className="px-4 py-2 text-rose-600 hover:bg-rose-50 rounded-lg font-medium text-sm transition-colors">Scarta Idea</button>
                          <button onClick={() => convertIdeaToProject(selectedIdea)} className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2 shadow-sm transition-colors"><Folder className="w-4 h-4" /> Promuovi a Progetto</button>
                        </div>
                      </div>
                    )}
                    
                    {!selectedIdea.analysis && !isAnalyzingIdea && (
                       <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3 text-center">
                         <BrainCircuit className="w-12 h-12 opacity-20" />
                         <p className="text-sm font-medium">L'idea è memorizzata nel cassetto.<br/>Clicca su "Validazione Critica" per avviarla.</p>
                       </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 rounded-xl border-2 border-dashed border-slate-200 h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center">
                  <Lightbulb className="w-12 h-12 mb-4 text-slate-300 animate-pulse" />
                  <h3 className="text-lg font-medium text-slate-600 mb-2 font-sans">Seleziona un'idea dal cassetto</h3>
                  <p className="text-sm max-w-sm font-sans">Clicca su un'idea a sinistra per analizzarla, sintetizzarla o promuoverla a progetto ufficiale.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- VISTA: BACHECA --- */}
        {activeView === 'bacheca' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Colonna DA FARE */}
            <div className="flex flex-col rounded-xl border bg-slate-100 border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-inherit bg-white/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Circle className="w-5 h-5 text-slate-500" />
                  <h2 className="font-semibold text-slate-700">Da fare (Progetti)</h2>
                </div>
                <span className="bg-white/80 text-sm py-1 px-2 rounded-full font-medium shadow-sm">
                  {uniqueProjects.length}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3 min-h-[300px]">
                {uniqueProjects.map(projName => {
                  const projTasks = tasks.filter(t => (t.project || 'Generale') === projName && t.status === 'todo');
                  return (
                    <div 
                      key={projName} 
                      onClick={() => openProjectDetails(projName)}
                      className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer relative group flex justify-between items-center"
                    >
                      <div className="flex-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full mb-1 inline-block">Progetto</span>
                        <h4 className="font-bold text-slate-800 font-sans">{projName}</h4>
                        <p className="text-xs text-slate-500 mt-1">{projTasks.length} attività nel cassetto</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                    </div>
                  );
                })}
                {uniqueProjects.length === 0 && (
                  <div className="flex-1 flex items-center justify-center text-slate-400 text-sm italic border-2 border-dashed border-slate-300/50 rounded-lg">
                    Nessun progetto attivo trovato.
                  </div>
                )}
              </div>
            </div>

            {/* Colonna IN CORSO */}
            <div className="flex flex-col rounded-xl border bg-amber-50 border-amber-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-inherit bg-white/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-500" />
                  <h2 className="font-semibold text-amber-700">In corso (Deep Focus)</h2>
                </div>
                <span className="bg-white/80 text-sm py-1 px-2 rounded-full font-medium shadow-sm">
                  {tasks.filter(t => t.status === 'in-progress').length}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3 min-h-[300px]">
                {tasks.filter(t => t.status === 'in-progress').map(task => renderTaskCard(task, 'in-progress'))}
                {tasks.filter(t => t.status === 'in-progress').length === 0 && (
                  <div className="flex-1 flex items-center justify-center text-slate-400 text-sm italic border-2 border-dashed border-slate-300/50 rounded-lg">
                    Apri un progetto ed estrai un compito portandolo in corso.
                  </div>
                )}
              </div>
            </div>

            {/* Colonna COMPLETATE */}
            <div className="flex flex-col rounded-xl border bg-emerald-50 border-emerald-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-inherit bg-white/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <h2 className="font-semibold text-emerald-700">Completate</h2>
                </div>
                <span className="bg-white/80 text-sm py-1 px-2 rounded-full font-medium shadow-sm">
                  {tasks.filter(t => t.status === 'completed').length}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3 min-h-[300px]">
                {tasks.filter(t => t.status === 'completed').map(task => renderTaskCard(task, 'completed'))}
                {tasks.filter(t => t.status === 'completed').length === 0 && (
                  <div className="flex-1 flex items-center justify-center text-slate-400 text-sm italic border-2 border-dashed border-slate-300/50 rounded-lg">
                    Nessun completamento oggi. Usa il timer!
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* --- VISTA: PROGETTI --- */}
        {activeView === 'progetti' && (
          <div>
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold text-slate-800">I Miei Progetti</h2>
              <button onClick={() => setShowProjectModal(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm shadow-sm transition-all"><Plus className="w-5 h-5" /> Nuovo Progetto</button>
            </div>
            {renderProjectsOverview()}
          </div>
        )}

        {/* --- VISTA DETTAGLIO PROGETTO --- */}
        {activeView === 'progetto-dettaglio' && currentProject && (
          <div className="bg-slate-50 min-h-screen">
            <button onClick={() => setActiveView('progetti')} className="mb-6 flex items-center gap-2 text-slate-500 hover:text-indigo-600 transition-colors font-medium">
              <ChevronLeft className="w-5 h-5" /> Torna ai Progetti
            </button>
            
            <div className="bg-white p-6 md:p-8 rounded-xl shadow-sm border border-slate-200 mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative">
               {getProjectStats(currentProject).id && (
                 <button onClick={() => deleteProject(getProjectStats(currentProject).id)} className="absolute top-4 right-4 text-slate-300 hover:text-red-500" title="Elimina Progetto Intero">
                   <Trash2 className="w-5 h-5"/>
                 </button>
               )}
               <div>
                 <h2 className="text-3xl font-bold text-slate-800 flex items-center gap-3"><Folder className="w-8 h-8 text-sky-500" /> {currentProject}</h2>
                 <p className="text-slate-500 mt-2 font-medium">Fascicolo di dettaglio, annotazioni storiche e piano di sblocco cognitivo.</p>
               </div>
               <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm flex gap-6 shadow-sm">
                 <div><span className="block text-slate-400 font-bold uppercase text-[10px]">Budget di tempo</span><span className="text-xl font-bold text-slate-700">{(getProjectStats(currentProject).totalEstMin / 60).toFixed(1)}h</span></div>
                 <div><span className="block text-emerald-500 font-bold uppercase text-[10px]">Ore Rimanenti</span><span className="text-xl font-bold text-emerald-600">{(getProjectStats(currentProject).availableMin / 60).toFixed(1)}h</span></div>
               </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Avanzamento</span>
                <span className="text-2xl font-bold text-indigo-600">{getProjectStats(currentProject).progress}%</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Task Chiusi</span>
                <span className="text-2xl font-bold text-emerald-600">{getProjectStats(currentProject).completedTasks} / {getProjectStats(currentProject).totalTasks}</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Ore Utilizzate</span>
                <span className="text-2xl font-bold text-amber-600">{(getProjectStats(currentProject).usedMin / 60).toFixed(1)}h</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Stima Totale</span>
                <span className="text-2xl font-bold text-slate-700">{(getProjectStats(currentProject).totalEstMin / 60).toFixed(1)}h</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
               <div className="lg:col-span-2">
                 <h3 className="text-xl font-bold text-slate-800 mb-4 border-b pb-2">Attività del Progetto</h3>
                 
                 <div className="bg-white p-3 rounded-lg border border-slate-200 mb-6 shadow-sm flex gap-2">
                    <input type="text" value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} placeholder="Aggiungi una nuova attività rapida..." className="flex-1 px-3 py-2 border rounded-md outline-none text-sm font-sans" />
                    <input type="number" value={newTaskMinutes} onChange={e => setNewTaskMinutes(e.target.value)} placeholder="Minuti" className="w-20 px-3 py-2 border rounded-md outline-none text-sm" />
                    <button onClick={(e) => handleAddTask(e, currentProject)} disabled={!newTaskTitle.trim()} className="bg-indigo-600 text-white px-4 py-2 rounded-md font-medium text-sm flex items-center gap-1"><Plus className="w-4 h-4"/> Add</button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {['todo', 'in-progress'].map(status => (
                     <div key={status} className="bg-slate-100 rounded-lg p-3 border border-slate-200">
                       <h4 className="font-bold text-slate-700 mb-3 capitalize">{status === 'todo' ? 'Da fare' : 'In Corso'}</h4>
                       <div className="flex flex-col gap-3">
                         {tasks.filter(t => (t.project || 'Generale') === currentProject && t.status === status).map(task => renderTaskCard(task, status))}
                       </div>
                     </div>
                   ))}
                 </div>
               </div>

               <div className="lg:col-span-1 space-y-6">
                 {/* CARTELLETTA ANNOTAZIONI STORICHE */}
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                   <h3 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2">
                     <BookOpen className="w-5 h-5 text-indigo-500" /> Fascicolo Idee & Note
                   </h3>
                   <p className="text-xs text-slate-500 mb-4">Annota idee, appunti e dettagli. L'IA utilizzerà l'intero fascicolo per elaborare piani personalizzati.</p>
                   
                   <form onSubmit={handleAddAnnotation} className="flex flex-col gap-2 mb-4">
                     <textarea 
                       value={newAnnotation} 
                       onChange={e => setNewAnnotation(e.target.value)} 
                       placeholder="Scrivi qui una nuova nota o dettaglio per questo progetto..." 
                       className="w-full text-sm border p-3 rounded-lg outline-none focus:border-indigo-500 bg-slate-50/50 h-24 resize-none font-sans"
                     />
                     <button type="submit" disabled={!newAnnotation.trim()} className="w-full bg-slate-800 hover:bg-slate-900 text-white py-2 rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-2">
                       <Save className="w-4 h-4" /> Salva Nota
                     </button>
                   </form>

                   <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                     {projectAnnotations.map((ann) => (
                       <div key={ann.id} className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 relative group shadow-sm transition-all hover:border-indigo-100">
                         <p className="text-sm text-slate-700 whitespace-pre-wrap font-sans">{ann.text}</p>
                         <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-100/50 text-[10px] text-slate-400">
                           <span>{new Date(ann.createdAt).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}</span>
                           <button onClick={() => deleteAnnotation(ann.id)} className="text-rose-500 hover:text-rose-700 opacity-0 group-hover:opacity-100 transition-opacity">Elimina</button>
                         </div>
                       </div>
                     ))}
                     {projectAnnotations.length === 0 && (
                       <p className="text-xs text-slate-400 italic text-center py-4">Fascicolo vuoto. Aggiungi la tua prima annotazione!</p>
                     )}
                   </div>
                 </div>

                 {/* PIANO DI LAVORO IA CON MODIFICA INTERATTIVA */}
                 <div className="bg-indigo-50/50 rounded-xl p-6 border border-indigo-100 shadow-sm">
                   <h3 className="text-lg font-bold text-indigo-900 mb-2 flex items-center gap-2"><Sparkles className="w-5 h-5 text-indigo-500" /> Piano di Lavoro IA</h3>
                   <p className="text-xs text-indigo-700 mb-6">Genera un piano operativo integrando tutte le note e le attività in corso.</p>
                   
                   <button onClick={() => handleGenerateProjectPlan(currentProject)} disabled={isGeneratingProjectPlan} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white py-3 rounded-lg font-bold flex justify-center items-center gap-2 shadow-md transition-colors mb-6 text-sm">
                     {isGeneratingProjectPlan ? <><Sparkles className="w-5 h-5 animate-spin" /> Creando...</> : <><BrainCircuit className="w-5 h-5" /> Genera Piano</>}
                   </button>

                   {projectPlanTasks.length > 0 && (
                     <div className="space-y-3">
                       {projectPlanTasks.map((pt, idx) => (
                         <div key={idx} className="bg-white p-3 rounded-lg border border-indigo-200 shadow-sm flex flex-col gap-2 relative">
                           {editingProjPlanIndex === idx ? (
                             <div className="flex flex-col gap-2">
                               <input type="text" autoFocus value={projPlanEditPrompt} onChange={e => setProjPlanEditPrompt(e.target.value)} placeholder="Es: Fallo in 20 min..." className="px-2 py-1 border rounded text-xs outline-none focus:border-indigo-400 font-sans" />
                               <div className="flex gap-2">
                                 <button onClick={() => editProjPlanTaskWithAi(idx)} disabled={isEditingProjPlanAi} className="bg-indigo-600 text-white px-2 py-1 rounded text-[10px] font-bold uppercase"><Sparkles className="w-3 h-3 inline mr-1"/>Applica</button>
                                 <button onClick={() => setEditingProjPlanIndex(null)} className="text-slate-500 text-[10px] px-2 py-1 font-bold uppercase">Annulla</button>
                               </div>
                             </div>
                           ) : (
                             <>
                               <div className="flex justify-between items-start gap-2">
                                 <input type="text" value={pt.title} onChange={(e) => updateProjPlanTaskManual(idx, 'title', e.target.value)} className="flex-1 text-xs font-semibold text-slate-800 border-b border-transparent focus:border-indigo-300 outline-none bg-transparent font-sans" />
                                 <input type="number" value={pt.estimatedMinutes} onChange={(e) => updateProjPlanTaskManual(idx, 'estimatedMinutes', e.target.value)} className="w-12 text-xs bg-slate-100 text-slate-600 text-center rounded font-bold outline-none" title="Minuti" />
                               </div>
                               <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-100">
                                 <button onClick={() => setEditingProjPlanIndex(idx)} className="text-[9px] text-slate-500 hover:text-indigo-600 font-bold uppercase flex items-center gap-1"><PenLine className="w-3 h-3"/> Modifica IA</button>
                                 <button onClick={() => addPlanTaskToBoard(pt, currentProject)} className="text-[9px] bg-emerald-100 text-emerald-700 hover:bg-emerald-200 px-2 py-1 rounded font-bold uppercase flex items-center gap-1"><Plus className="w-3 h-3"/> Aggiungi</button>
                               </div>
                             </>
                           )}
                         </div>
                       ))}
                     </div>
                   )}
                 </div>
               </div>
            </div>
          </div>
        )}

        {/* --- VISTA: CALENDARIO --- */}
        {activeView === 'calendario' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4 border-b pb-4">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-6 h-6 text-indigo-600" />
                <h2 className="text-xl font-bold text-slate-800">
                  {calendarMode === 'week' ? 'Vista Settimanale' : getMonthYearString()}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                
                <button
                  onClick={handleOptimizeCalendar}
                  disabled={isOptimizingCalendar}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-bold rounded-lg transition-all shadow-sm"
                  title="Spalma e riorganizza automaticamente i task disordinati nel calendario con l'IA"
                >
                  <Activity className={`w-4 h-4 ${isOptimizingCalendar ? 'animate-spin' : ''}`} />
                  {isOptimizingCalendar ? "Ricalcolo in corso..." : "Ottimizza Settimana IA"}
                </button>

                {calendarMode === 'month' && (
                  <div className="flex items-center gap-1 border rounded-lg p-1 bg-slate-50">
                    <button onClick={() => setMonthOffset(o => o - 1)} className="p-1.5 hover:bg-white rounded transition-colors text-slate-600"><ChevronLeft className="w-4 h-4"/></button>
                    <button onClick={() => setMonthOffset(0)} className="px-2.5 py-1 text-xs font-bold hover:bg-white rounded transition-colors text-slate-700">Oggi</button>
                    <button onClick={() => setMonthOffset(o => o + 1)} className="p-1.5 hover:bg-white rounded transition-colors text-slate-600"><ChevronRight className="w-4 h-4"/></button>
                  </div>
                )}
                <div className="flex rounded-lg border p-1 bg-slate-50 text-xs font-medium">
                  <button onClick={() => setCalendarMode('week')} className={`px-3 py-1.5 rounded transition-colors ${calendarMode === 'week' ? 'bg-white shadow-sm font-semibold text-indigo-700' : 'text-slate-600 hover:text-slate-900'}`}>Settimana</button>
                  <button onClick={() => setCalendarMode('month')} className={`px-3 py-1.5 rounded transition-colors ${calendarMode === 'month' ? 'bg-white shadow-sm font-semibold text-indigo-700' : 'text-slate-600 hover:text-slate-900'}`}>Mese</button>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-400 mb-4 -mt-2">💡 Clicca su un giorno o una casella per programmare nuove attività o spostare compiti esistenti in quella data.</p>

            {calendarMode === 'week' ? (
              <div className="overflow-x-auto flex gap-4 min-h-[400px]">
                {Array.from({length: 7}).map((_, i) => {
                  const d = new Date(); d.setDate(d.getDate() + i); 
                  const dateStr = formatLocalDate(d);
                  const dayTasks = tasks.filter(t => t.date === dateStr && t.status !== 'completed');
                  return (
                    <div key={dateStr} className="flex-1 min-w-[250px] flex flex-col bg-slate-50 rounded-lg border border-slate-200 overflow-hidden shadow-sm">
                      <div className={`p-3 border-b flex justify-between items-center ${i === 0 ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'}`}>
                        <div>
                          <div className="font-semibold text-sm">{getDayName(dateStr, i)}</div>
                          <div className="text-[10px] font-normal opacity-70">{dateStr}</div>
                        </div>
                        <button 
                          onClick={() => handleOpenDayDetail(dateStr)}
                          className="px-2 py-1 bg-white/80 hover:bg-white text-indigo-600 text-xs font-bold rounded shadow-sm border border-slate-200 transition-colors"
                        >
                          Entra
                        </button>
                      </div>
                      <div className="p-3 flex-1 flex flex-col gap-3">
                        {dayTasks.map(task => renderTaskCard(task, 'todo'))}
                        {dayTasks.length === 0 && <span className="text-center text-slate-400 text-xs py-12 italic">Nessun task attivo</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-2">
                {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(d => (
                  <div key={d} className="text-center text-xs font-bold text-slate-400 py-2">{d}</div>
                ))}
                {getDaysInMonthGrid().map((date, idx) => {
                  if (!date) return <div key={idx} className="bg-slate-50/30 rounded-lg h-28 border border-transparent"></div>;
                  const dateStr = formatLocalDate(date);
                  const dayTasks = tasks.filter(t => t.date === dateStr);
                  const isToday = dateStr === formatLocalDate(new Date());
                  
                  return (
                    <div 
                      key={dateStr} 
                      onClick={() => handleOpenDayDetail(dateStr)}
                      className={`h-32 border rounded-lg p-2 flex flex-col justify-between transition-all cursor-pointer group hover:shadow-md ${isToday ? 'bg-indigo-50/50 border-indigo-200 ring-2 ring-indigo-100' : 'bg-white border-slate-100 hover:border-indigo-100'}`}
                    >
                      <div className="flex justify-between items-center">
                        <span className={`text-xs font-bold ${isToday ? 'text-indigo-600' : 'text-slate-700'}`}>{date.getDate()}</span>
                        {dayTasks.length > 0 && <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded-full">{dayTasks.length} task</span>}
                      </div>
                      <div className="flex-1 overflow-y-auto mt-1 space-y-1">
                        {dayTasks.slice(0, 2).map(t => (
                          <div key={t.id} className="text-[9px] leading-tight truncate px-1 py-0.5 bg-slate-100 rounded text-slate-600 border border-slate-200" title={t.title}>
                            {t.title}
                          </div>
                        ))}
                        {dayTasks.length > 2 && <span className="text-[8px] text-slate-400 font-bold block">+{dayTasks.length - 2} altri</span>}
                      </div>
                      <div className="text-[9px] text-indigo-500 font-bold text-right opacity-0 group-hover:opacity-100 transition-opacity font-sans">Pianifica ➔</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* --- VISTA: INFORME E PIANO --- */}
        {activeView === 'informe' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8">
            
            {/* CRUSCOTTO DI NEURO-PRODUTTIVITÀ */}
            <div className="mb-10 p-6 bg-slate-900 text-white rounded-2xl shadow-xl border border-slate-800">
              <div className="flex items-center gap-3 mb-6 border-b pb-4 border-slate-800">
                <BrainCircuit className="w-6 h-6 text-indigo-400 animate-pulse" />
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Cruscotto di Neuro-Produttività</h2>
                  <p className="text-slate-400 text-xs font-sans">Algoritmo di monitoraggio bioenergetico e analisi dei flussi di concentrazione.</p>
                </div>
              </div>

              {analytics.hasData ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="flex flex-col justify-between bg-slate-800/50 p-5 rounded-xl border border-slate-800">
                    <div>
                      <span className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-2">Picco di Concentrazione Settimanale</span>
                      <div className="flex items-center gap-3 mb-4">
                        <Award className="w-10 h-10 text-indigo-400 flex-shrink-0" />
                        <div>
                          <p className="text-lg font-bold text-indigo-100 font-sans">{analytics.peakDay}</p>
                          <p className="text-xs text-slate-400">Giorno più attivo registrato</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="border-t border-slate-800/80 pt-4 mt-4">
                      <span className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-2">Ora di Massimo Enfoque (Peak Hour)</span>
                      <div className="flex items-center gap-3">
                        <Clock className="w-10 h-10 text-amber-400 flex-shrink-0" />
                        <div>
                          <p className="text-lg font-bold text-amber-100 font-mono">{analytics.peakHour}</p>
                          <p className="text-xs text-slate-400">Miglior slot bio-temporale</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-800/50 p-5 rounded-xl border border-slate-800 flex flex-col">
                    <span className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-4">Minuti di Flusso per Giorno della Settimana</span>
                    <div className="flex-1 flex items-end justify-between gap-2 h-36 pt-4 px-2">
                      {['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'].map((dayName, idx) => {
                        const mins = analytics.dayMinutes[idx];
                        const maxVal = Math.max(...analytics.dayMinutes, 1);
                        const percent = Math.min(100, Math.round((mins / maxVal) * 100));
                        return (
                          <div key={dayName} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                            <div className="text-[10px] text-slate-300 font-bold font-mono opacity-0 group-hover:opacity-100 transition-opacity absolute -translate-y-8 bg-slate-900 p-1 rounded shadow border border-slate-700">
                              {mins}m
                            </div>
                            <div 
                              className="w-full rounded-t-md transition-all duration-500 bg-gradient-to-t from-indigo-600 to-indigo-400 hover:to-indigo-300"
                              style={{ height: `${percent}%`, minHeight: mins > 0 ? '4px' : '0' }}
                            ></div>
                            <span className="text-[10px] text-slate-400 font-semibold">{dayName}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-indigo-950/40 p-5 rounded-xl border border-indigo-900 flex flex-col justify-between">
                    <div>
                      <span className="block text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-3">Raccomandazione Cronobiologica IA</span>
                      {analytics.peakDay !== 'Nessuno' && analytics.peakHour !== 'Nessuna' ? (
                        <p className="text-slate-200 text-sm leading-relaxed">
                          "Il tuo cervello ha registrato una risonanza eccellente il <strong className="text-indigo-300">{analytics.peakDay}</strong> nell'intervallo <strong className="text-indigo-300">{analytics.peakHour}</strong>. Ti consigliamo di pianificare compiti complessi per il progetto <strong className="text-indigo-300">{analytics.sortedProjects[0]?.name || 'Generale'}</strong> in questo specifico slot per entrare in flusso istantaneo."
                        </p>
                      ) : (
                        <p className="text-slate-400 text-xs italic">L'algoritmo sta raccogliendo campioni. Completa almeno una sessione di timer per attivare l'apprendimento automatico.</p>
                      )}
                    </div>

                    <div className="border-t border-indigo-900/60 pt-4 mt-4">
                      <span className="block text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-2">Progetto Preferito in Alta Energia</span>
                      <p className="text-lg font-bold text-white truncate">
                        {analytics.sortedProjects[0]?.name || 'Ancora nessuno'}
                      </p>
                      <span className="block text-xs text-slate-400 font-sans">Massimo allineamento cognitivo</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-center text-slate-500 gap-3">
                  <Activity className="w-12 h-12 text-slate-700 animate-pulse" />
                  <p className="text-sm max-w-md">I tuoi dati bioenergetici verranno mostrati qui. Avvia i timer di bacheca per consentire all'algoritmo di apprendere i tuoi orari più produttivi!</p>
                </div>
              )}
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
              <div className="w-full lg:w-1/3 flex flex-col gap-6">
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-md font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2"><Calculator className="w-5 h-5 text-indigo-500" /> Time Blocking (Oggi)</h3>
                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between items-center"><label className="text-slate-600 font-medium">Inizio Lavoro</label><input type="time" value={workdayStart} onChange={e => setWorkdayStart(e.target.value)} className="border rounded px-2 py-1 outline-none text-xs" /></div>
                    <div className="flex justify-between items-center"><label className="text-slate-600 font-medium">Fine Lavoro</label><input type="time" value={workdayEnd} onChange={e => setWorkdayEnd(e.target.value)} className="border rounded px-2 py-1 outline-none text-xs" /></div>
                    <div className="bg-white p-3 rounded border border-slate-100 space-y-2">
                       <div className="flex justify-between items-center"><label className="text-slate-600 font-medium">Inizio Pranzo</label><input type="time" value={lunchStart} onChange={e => setLunchStart(e.target.value)} className="border rounded px-2 py-1 outline-none text-xs" /></div>
                       <div className="flex justify-between items-center"><label className="text-slate-600 font-medium">Fine Pranzo</label><input type="time" value={lunchEnd} onChange={e => setLunchEnd(e.target.value)} className="border rounded px-2 py-1 outline-none text-xs" /></div>
                       <div className="text-right text-xs text-amber-600 font-medium">Durata: {lunchDurationMin} min</div>
                    </div>
                    <div className="flex justify-between items-center"><label className="text-slate-600 font-medium">Pause Brevi (min)</label><input type="number" value={shortBreaksMinutes} onChange={e => setShortBreaksMinutes(Number(e.target.value))} className="w-20 border rounded px-2 py-1 outline-none text-xs" /></div>
                    <div className="flex justify-between items-center"><label className="text-slate-600 font-medium">Eventi Esterni (min)</label><input type="number" value={externalEventsMinutes} onChange={e => setExternalEventsMinutes(Number(e.target.value))} className="w-20 border rounded px-2 py-1 outline-none text-xs" /></div>
                    <div className="border-t pt-3 font-sans">
                      <div className="flex justify-between mb-1"><span className="text-slate-500">Lavorativi Totali:</span><span className="font-semibold text-slate-700">{totalWorkdayMinutes}</span></div>
                      <div className="flex justify-between mb-1"><span className="text-slate-500">Stima Task di Oggi:</span><span className="font-semibold text-indigo-600">-{totalEstimatedMinutes}</span></div>
                      <div className="flex justify-between text-base mt-2 bg-slate-200 p-2 rounded">
                        <span className="font-bold text-slate-800">Tempo Libero:</span>
                        <span className={`font-bold ${availableMinutes < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{availableMinutes} min</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-center mb-4 border-b pb-2">
                     <h3 className="text-md font-bold text-slate-800 flex items-center gap-2"><CalendarIcon className="w-5 h-5 text-indigo-500" /> Agenda Oggi</h3>
                     <button onClick={generateDailyAgenda} className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded font-bold">Genera Orari</button>
                  </div>
                  {dailyAgenda.length > 0 ? (
                    <div className="space-y-3">
                      {dailyAgenda.map((slot, i) => (
                         <div key={i} className={`flex flex-col p-3 rounded-lg border ${slot.type === 'break' ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'} relative overflow-hidden`}>
                            <div className={`absolute top-0 left-0 w-1 h-full ${slot.type === 'break' ? 'bg-amber-400' : 'bg-indigo-500'}`}></div>
                            <div className="flex justify-between items-center mb-1 pl-2">
                              <span className={`text-xs font-bold ${slot.type === 'break' ? 'text-amber-700' : 'text-indigo-600'}`}>{slot.timeStr}</span>
                              {slot.project && <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-bold uppercase">{slot.project}</span>}
                            </div>
                            <div className={`text-sm font-semibold pl-2 ${slot.type === 'break' ? 'text-amber-800' : 'text-slate-800'}`}>{slot.title}</div>
                            {slot.tip && <p className="text-[10px] pl-2 text-slate-500 mt-1 italic leading-tight">{slot.tip}</p>}
                         </div>
                      ))}
                    </div>
                  ) : <p className="text-sm text-slate-500 text-center italic py-4">Genera per riempire gli slot temporali.</p>}
                </div>
              </div>

              <div className="w-full lg:w-2/3">
                <div className="flex items-center justify-between border-b pb-2 mb-4">
                   <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Briefcase className="w-5 h-5 text-indigo-600"/> Tutor Strategico & Coach IA</h2>
                   <button onClick={handleGenerateReport} disabled={isGeneratingReport} className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm transition-all hover:bg-indigo-700 shadow-sm"><Sparkles className="w-4 h-4" /> {isGeneratingReport ? 'Analizzando...' : 'Genera con IA'}</button>
                </div>
                
                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 min-h-[200px] mb-8 shadow-inner">
                  {isGeneratingReport ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-3 py-12">
                      <Sparkles className="w-8 h-8 animate-spin text-indigo-400" />
                      <p className="font-medium text-sm">Il tuo tutor sta analizzando lo storico per elaborare un piano mirato...</p>
                    </div>
                  ) : reportAnalysis || reportPlanTasks.length > 0 ? (
                    <div className="space-y-6">
                      {reportAnalysis && (
                        <div className="bg-white p-5 rounded-xl border border-indigo-100 shadow-sm relative overflow-hidden">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-500"></div>
                          <h4 className="font-bold text-indigo-900 mb-3 flex items-center gap-2"><BrainCircuit className="w-5 h-5"/> Consulenza Strategica Tutor</h4>
                          <p className="text-slate-700 leading-relaxed text-sm whitespace-pre-wrap font-medium">{reportAnalysis}</p>
                        </div>
                      )}
                      {reportPlanTasks.length > 0 && (
                        <div>
                          <h4 className="font-bold text-slate-800 mb-3 text-sm uppercase tracking-wider">Mossa strategica a livello di progetto:</h4>
                          <div className="space-y-3">
                            {reportPlanTasks.map((pt, index) => (
                              <div key={index} className="bg-white p-4 rounded-lg border shadow-sm">
                                 <div className="flex justify-between items-start mb-2">
                                   <div>
                                     <span className="text-[10px] font-bold uppercase text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full mb-1 inline-block">{pt.project}</span>
                                     <p className="font-semibold text-slate-800">{pt.title}</p>
                                   </div>
                                   <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded font-medium">{pt.estimatedMinutes} min</span>
                                 </div>
                                 <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-slate-100">
                                   <button onClick={() => addPlanTaskToBoard(pt)} className="text-xs bg-emerald-100 text-emerald-700 py-1.5 px-3 rounded mt-1 font-bold flex items-center gap-1 hover:bg-emerald-200 transition-colors">
                                     <Plus className="w-3.5 h-3.5 inline"/> Aggiungi in bacheca
                                   </button>
                                 </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3 py-12 text-center">
                      <BarChart2 className="w-12 h-12 opacity-50" />
                      <p className="text-sm font-medium">Nessuna analisi strategica generata. Fai clic su "Genera con IA".</p>
                    </div>
                  )}
                </div>
                {renderProjectsOverview()}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* --- POPUP CONFIRMA RIPROGRAMMAZIONE IA --- */}
      {showOptimizationConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-100 bg-indigo-50 flex justify-between items-center">
              <div className="flex items-center gap-2 text-indigo-900">
                <Sparkles className="w-6 h-6 text-indigo-600 animate-pulse" />
                <h3 className="text-lg font-bold">Pianificazione Ottimizzata con IA</h3>
              </div>
              <button onClick={() => setShowOptimizationConfirm(false)} className="text-indigo-400 hover:text-indigo-900 p-1.5 hover:bg-indigo-100 rounded-full transition-colors"><X className="w-5 h-5"/></button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4 font-sans">
              <p className="text-sm text-slate-600 font-medium">
                Gemini ha distribuito le tue attività per bilanciare la settimana. Seleziona quali modifiche applicare o modifica la data proposta:
              </p>

              <div className="space-y-3">
                {proposedSchedule.map((p, idx) => (
                  <div key={p.taskId} className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        checked={p.selected} 
                        onChange={(e) => {
                          const updated = [...proposedSchedule];
                          updated[idx].selected = e.target.checked;
                          setProposedSchedule(updated);
                        }}
                        className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                      />
                      <div>
                        <p className="text-sm font-bold text-slate-800">{p.title}</p>
                        <p className="text-xs text-slate-400">Data corrente: <span className="font-semibold text-rose-500">{p.currentDay}</span></p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">Nuova data:</span>
                      <input 
                        type="date" 
                        value={p.proposedDay} 
                        onChange={(e) => {
                          const updated = [...proposedSchedule];
                          updated[idx].proposedDay = e.target.value;
                          setProposedSchedule(updated);
                        }}
                        className="border border-slate-300 rounded px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-indigo-500 text-indigo-700 font-bold bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button 
                onClick={() => setShowOptimizationConfirm(false)} 
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium text-sm"
              >
                Annulla
              </button>
              <button 
                onClick={handleApplyOptimization}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-bold text-sm shadow-sm transition-all"
              >
                Applica Riprogrammazione IA
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- POPUP DETTAGLIO GIORNO INTERATTIVO --- */}
      {isDayDetailOpen && selectedCalendarDate && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50/50">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-6 h-6 text-indigo-600" />
                <div>
                  <h3 className="text-lg font-bold text-slate-800 font-sans">
                    Programmazione per il {selectedCalendarDate.split('-').reverse().join('/')}
                  </h3>
                  <p className="text-xs text-slate-500 font-sans">Gestisci o trascina attività esistenti verso questo giorno.</p>
                </div>
              </div>
              <button onClick={() => setIsDayDetailOpen(false)} className="text-slate-400 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-full transition-colors"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-sm">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Programma Nuova Attività</h4>
                <form onSubmit={handleAddQuickDayTask} className="flex gap-2 flex-col sm:flex-row items-center">
                  <input 
                    type="text" 
                    value={quickDayTaskTitle} 
                    onChange={e => setQuickDayTaskTitle(e.target.value)} 
                    placeholder="Nuovo compito..." 
                    className="flex-1 w-full px-3 py-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-sans" 
                  />
                  <select 
                    value={quickDayTaskProject} 
                    onChange={e => setQuickDayTaskProject(e.target.value)} 
                    className="w-full sm:w-32 px-3 py-2 border rounded-lg bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-sans"
                  >
                    {uniqueProjects.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input 
                    type="number" 
                    value={quickDayTaskMinutes} 
                    onChange={e => setQuickDayTaskMinutes(e.target.value)} 
                    placeholder="Minuti" 
                    className="w-full sm:w-20 px-3 py-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none text-center font-sans" 
                  />
                  <button 
                    type="submit" 
                    disabled={!quickDayTaskTitle.trim()} 
                    className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors flex items-center gap-1 justify-center font-sans"
                  >
                    <Plus className="w-4 h-4"/> Aggiungi
                  </button>
                </form>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-800 mb-3 border-b pb-1 font-sans">Attività di Oggi</h4>
                <div className="space-y-3">
                  {tasks.filter(t => t.date === selectedCalendarDate).map(task => (
                    <div key={task.id} className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between group hover:border-indigo-200">
                      <div>
                        <span className="text-[9px] font-bold text-indigo-600 uppercase bg-indigo-50 px-1.5 py-0.5 rounded mb-1 inline-block">{task.project || 'Generale'}</span>
                        <p className="text-sm font-semibold text-slate-800">{task.title}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Clock className="w-3 h-3"/> Stima: {task.estimatedMinutes}m</p>
                      </div>
                      <div className="flex gap-2 items-center">
                        <div className="flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                          <span className="text-[10px] font-bold uppercase text-slate-400">Sposta:</span>
                          <input 
                            type="date" 
                            value={task.date || ''} 
                            onChange={(e) => updateTaskField(task.id, 'date', e.target.value)} 
                            className="bg-transparent border-none outline-none font-bold text-indigo-600 text-xs cursor-pointer"
                          />
                        </div>
                        <button 
                          onClick={() => updateTaskField(task.id, 'date', null)} 
                          className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded text-xs" 
                          title="Rimuovi data"
                        >
                          Rimuovi
                        </button>
                      </div>
                    </div>
                  ))}
                  {tasks.filter(t => t.date === selectedCalendarDate).length === 0 && (
                    <p className="text-sm text-slate-400 italic text-center py-6">Nessuna attività programmata per questo giorno.</p>
                  )}
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-bold text-slate-800 mb-3">Sposta altre attività in questo giorno</h4>
                <p className="text-xs text-slate-400 mb-2">Seleziona i compiti non assegnati o programmati per altri giorni per spostarli qui.</p>
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-2">
                  {tasks
                    .filter(t => t.date !== selectedCalendarDate && t.status !== 'completed')
                    .map(task => (
                      <div key={task.id} className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex justify-between items-center text-xs">
                        <div>
                          <span className="font-semibold text-slate-700">{task.title}</span>
                          <span className="block text-[10px] text-slate-400">
                            Progetto: <span className="font-bold">{task.project || 'Generale'}</span> | Data: {task.date || 'Senza Data'}
                          </span>
                        </div>
                        <button 
                          onClick={() => updateTaskField(task.id, 'date', selectedCalendarDate)}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded font-bold transition-all text-[11px]"
                        >
                          Sposta qui ➔
                        </button>
                      </div>
                    ))}
                  {tasks.filter(t => t.date !== selectedCalendarDate && t.status !== 'completed').length === 0 && (
                    <p className="text-xs text-slate-400 italic text-center py-4">Nessun altro compito pendente.</p>
                  )}
                </div>
              </div>

            </div>
            
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button 
                onClick={() => setIsDayDetailOpen(false)} 
                className="bg-slate-800 text-white px-5 py-2 rounded-lg font-bold text-sm hover:bg-slate-900 transition-colors"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- POPUP CREA PROGETTO & ASSISTENTE STIMA --- */}
      {showProjectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Briefcase className="w-5 h-5 text-indigo-600"/> Crea Progetto</h3>
              <button onClick={closeProjectModal} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <div className="space-y-4">
                {wizardError && (
                  <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>{wizardError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nome Progetto *</label>
                  <input type="text" value={projForm.name} onChange={e => setProjForm({...projForm, name: e.target.value})} disabled={aiEst.active} className="w-full border rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" placeholder="Es: Sviluppo App Mobile" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Scadenza</label>
                  <input type="date" value={projForm.deadline} onChange={e => setProjForm({...projForm, deadline: e.target.value})} disabled={aiEst.active} className="w-full border rounded-lg p-2.5 outline-none text-slate-600 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"/>
                </div>
                {!aiEst.active ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Minuti Stimati</label>
                      <input type="number" value={projForm.minutes} onChange={e => setProjForm({...projForm, minutes: e.target.value})} className="w-full border rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Es: 180" />
                    </div>
                    <button onClick={() => runAiEstimateStep(true)} disabled={!projForm.name.trim()} className="w-full mt-2 bg-indigo-50 text-indigo-700 border border-indigo-200 py-3 rounded-lg font-bold flex justify-center items-center gap-2 transition-all hover:bg-indigo-100 text-sm">
                      <BrainCircuit className="w-5 h-5"/> Non lo so (Chiedi alla Bio-IA)
                    </button>
                  </>
                ) : (
                  <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
                     <div className="text-sm font-bold text-indigo-800 flex items-center gap-2 border-b border-slate-200 pb-2"><Sparkles className="w-4 h-4"/> IA (Domanda {aiEst.questionsAsked}/3)</div>
                     <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                       {aiEst.chat.map((msg, i) => (
                         <div key={i} className={`p-3 rounded-lg text-sm ${msg.role === 'ai' ? 'bg-indigo-100 text-indigo-900 mr-8' : 'bg-white border text-slate-700 ml-8'}`}>
                           {msg.text}
                         </div>
                       ))}
                       {aiEst.loading && <div className="text-indigo-400 text-sm italic flex items-center gap-2"><Sparkles className="w-4 h-4 animate-spin" /> Elaborando...</div>}
                     </div>
                     {!aiEst.resultFound && !aiEst.loading && (
                       <div className="flex gap-2 pt-2 border-t border-slate-200">
                         <input 
                           type="text" 
                           autoFocus 
                           value={aiEst.userInput} 
                           onChange={e => setAiEst({...aiEst, userInput: e.target.value})} 
                           onKeyDown={e => e.key === 'Enter' && runAiEstimateStep(false, aiEst.userInput)} 
                           className="flex-1 border rounded px-3 py-2 text-sm outline-none focus:border-indigo-500" 
                           placeholder="Rispondi all'IA..."
                         />
                         <button onClick={() => runAiEstimateStep(false, aiEst.userInput)} className="bg-indigo-600 text-white px-3 py-2 rounded text-sm font-medium hover:bg-indigo-700">Invia</button>
                       </div>
                     )}
                     {aiEst.resultFound && (
                       <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg text-sm font-bold flex items-center gap-2 border border-emerald-200">
                         <CheckCircle2 className="w-5 h-5"/> Stima completata!
                       </div>
                     )}
                  </div>
                )}
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button onClick={closeProjectModal} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium text-sm">Annulla</button>
              <button onClick={handleSaveProject} disabled={!projForm.name.trim() || aiEst.loading || (aiEst.active && !aiEst.resultFound)} className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-1.5 hover:bg-indigo-700 transition-colors text-sm">
                <Save className="w-4 h-4 inline" /> Salva
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- OVERLAY TEMPORIZZATORE IN FOCUS --- */}
      {isTimerRunning && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-md z-50 flex flex-col items-center justify-center text-white">
          <h2 className="text-2xl md:text-4xl font-medium text-slate-300 mb-4 text-center px-4 max-w-3xl">
            {timerIsPaused ? '☕ In Pausa Rigenerante...' : `In Flusso: ${activeTask?.title}`}
          </h2>
          
          <div className="text-8xl md:text-9xl font-bold font-mono tracking-wider mb-2 text-indigo-400">
            {formatTime(timerSeconds)}
          </div>
          
          {pausedSeconds > 0 && (
            <div className="text-sm font-mono text-amber-400 bg-amber-950/40 border border-amber-900/40 px-3 py-1 rounded-md mb-8">
              Pausa: {formatTime(pausedSeconds)}
            </div>
          )}

          <div className="flex items-center gap-2.5 mb-12 bg-slate-800/40 border border-slate-700/40 px-5 py-2.5 rounded-full shadow-lg">
            <Battery className={`w-5 h-5 ${mentalBattery > 40 ? 'text-emerald-400' : 'text-rose-400'}`} />
            <span className="text-sm font-semibold font-mono">Batteria Cognitiva: {Math.round(mentalBattery)}%</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <button 
              onClick={() => setTimerIsPaused(!timerIsPaused)}
              className={`px-8 py-4 rounded-full font-bold text-xl flex items-center gap-3 transition-all hover:scale-105 shadow-lg ${
                timerIsPaused 
                ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20' 
                : 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/20'
              }`}
            >
              {timerIsPaused ? <Play className="w-6 h-6" /> : <Pause className="w-6 h-6" />}
              {timerIsPaused ? "Riprendi Flusso" : "Pausa Rigenerante"}
            </button>
            <button 
              onClick={handleStopTimer} 
              className="bg-red-500 hover:bg-red-600 text-white px-8 py-4 rounded-full font-bold text-xl flex items-center gap-3 transition-all hover:scale-105 shadow-lg shadow-red-500/20"
            >
              <Square className="w-6 h-6 fill-current" /> Termina Sessione
            </button>
          </div>
        </div>
      )}

      {/* --- FINALE REVISIONE E SUGGERIMENTI SUCCESIVI IA --- */}
      {showReview && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 md:p-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Sessione Conclusa</h2>
            <p className="text-slate-600 mb-6">
              Hai lavorato per <span className="font-bold text-indigo-600">{Math.ceil(timerSeconds / 60)} minuti</span> e preso <span className="font-bold text-amber-600">{Math.ceil(pausedSeconds / 60)} minuti</span> di pausa su: "{activeTask?.title}"
            </p>
            <div className="space-y-6 font-sans">
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-700">Cosa hai fatto? Cosa manca?</label>
                <textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} className="w-full border border-slate-300 rounded-lg p-3 h-24 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Aggiungi appunti sul progresso o dettagli fisici..."></textarea>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-slate-700">Stato attuale dell'attività:</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="focus-status" value="in-progress" checked={reviewStatus === 'in-progress'} onChange={(e) => setReviewStatus(e.target.value)} className="w-4 h-4 text-indigo-600" />
                    <span className="text-sm font-medium text-slate-700">Ancora in corso</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="focus-status" value="completed" checked={reviewStatus === 'completed'} onChange={(e) => setReviewStatus(e.target.value)} className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700 font-bold">Completata!</span>
                  </label>
                </div>
              </div>
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-slate-700">Suggerisci attività successive basandoti sui tuoi progressi:</label>
                  <button onClick={handleGenerateNextTasks} disabled={isGeneratingNextTasks} className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded flex items-center gap-1 font-medium hover:bg-indigo-100 transition-colors">
                    <Sparkles className="w-3 h-3" />
                    {isGeneratingNextTasks ? 'Suggerendo...' : 'Suggerisci con IA'}
                  </button>
                </div>
                <div className="space-y-2 mb-3">
                  {suggestedNextTasks.map((st, index) => (
                    <div key={index} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                      <input 
                        type="text" 
                        value={st.title} 
                        onChange={(e) => { const upd = [...suggestedNextTasks]; upd[index].title = e.target.value; setSuggestedNextTasks(upd); }} 
                        className="flex-1 border rounded px-2 py-1 text-sm outline-none bg-white focus:border-indigo-400" 
                      />
                      <input 
                        type="number" 
                        value={st.estimatedMinutes} 
                        onChange={(e) => { const upd = [...suggestedNextTasks]; upd[index].estimatedMinutes = Number(e.target.value); setSuggestedNextTasks(upd); }} 
                        className="w-20 border rounded px-2 py-1 text-sm outline-none bg-white text-center focus:border-indigo-400" 
                      />
                      <button onClick={() => setSuggestedNextTasks(suggestedNextTasks.filter((_, i) => i !== index))} className="p-1 text-slate-400 hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button onClick={() => setSuggestedNextTasks([...suggestedNextTasks, { title: '', estimatedMinutes: 30 }])} className="text-xs text-slate-500 flex items-center gap-1 font-medium hover:text-slate-800 transition-colors">
                  <ListPlus className="w-4 h-4" /> Aggiungi manualmente
                </button>
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button onClick={handleSaveReview} className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 text-sm hover:bg-indigo-700 shadow-sm transition-all">
                <Save className="w-4 h-4" /> Salva & Conferma
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- POPUP CONFIGURAZIONE CHIAVE API GEMINI --- */}
      {showKeyModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 font-sans">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Sparkles className="w-5 h-5 text-indigo-600"/> Chiave API Gemini</h3>
              <button onClick={() => setShowKeyModal(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5"/></button>
            </div>
            <p className="text-sm text-slate-600 mb-4">Per attivare i moduli basati su IA (Sblocco Mentale, Analisi, Agenda Adattiva), inserisci la tua API Key di Google Gemini.</p>
            <input type="password" value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} placeholder="Incolla la chiave: AIzaSy..." className="w-full border rounded-lg p-3 outline-none focus:border-indigo-500 mb-6 font-mono text-sm" />
            <button onClick={() => saveApiKey(geminiKey)} className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 shadow-sm transition-colors text-sm">Salva e Attiva IA</button>
            <p className="text-xs text-slate-400 mt-4 text-center">Puoi ottenerla gratuitamente in pochi istanti su <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-indigo-500 underline">Google AI Studio</a>.</p>
          </div>
        </div>
      )}
    </div>
  );
}
