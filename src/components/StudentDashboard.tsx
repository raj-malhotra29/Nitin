import { useState, useEffect, useRef } from "react";
import { 
  BookOpen, Clock, AlertTriangle, CheckCircle, XCircle, Award, RefreshCw, 
  ChevronLeft, ChevronRight, Bookmark, ArrowRight, User, GraduationCap, Calendar, Printer, Eye,
  Volume2, VolumeX, Calculator, Menu, X, Search, Save, Minus, Plus
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Exam, Question, Result, Student, SystemLog } from "../types";
import { logEvent, generateId } from "../data/mockDb";

interface StudentDashboardProps {
  currentStudent: Student;
  exams: Exam[];
  questions: Question[];
  results: Result[];
  onAddResult: (newResult: Result) => void;
  onLogout: () => void;
}

export default function StudentDashboard({
  currentStudent,
  exams,
  questions,
  results,
  onAddResult,
  onLogout,
}: StudentDashboardProps) {
  // State variables
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [examStarted, setExamStarted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [questionId: string]: string }>({});
  const [markedForReview, setMarkedForReview] = useState<{ [questionId: string]: boolean }>({});
  
  // Timer State
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  // Proctoring Violation State
  const [violations, setViolations] = useState(0);
  const [showViolationWarning, setShowViolationWarning] = useState(false);
  const [lastViolationTime, setLastViolationTime] = useState<number | null>(null);

  // Safety refs for avoiding setInterval/addEventListener stale closure bugs
  const selectedAnswersRef = useRef(selectedAnswers);
  useEffect(() => {
    selectedAnswersRef.current = selectedAnswers;
  }, [selectedAnswers]);

  const violationsRef = useRef(violations);
  useEffect(() => {
    violationsRef.current = violations;
  }, [violations]);

  // Review Result State (for viewing detail on previous results)
  const [selectedResultReview, setSelectedResultReview] = useState<Result | null>(null);
  const [showCertificate, setShowCertificate] = useState<Result | null>(null);
  const [certificatePromptResult, setCertificatePromptResult] = useState<Result | null>(null);
  const [showCompletionMessage, setShowCompletionMessage] = useState<Result | null>(null);

  // Derive activeReviewResult with real-time matched values from the results prop
  const activeReviewResult = selectedResultReview 
    ? (results.find(r => r.id === selectedResultReview.id) || selectedResultReview)
    : null;

  // Dynamic Features and Helpers States
  const [zoomLevel, setZoomLevel] = useState<"normal" | "large" | "extra-large">("normal");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [calcInput, setCalcInput] = useState("");
  const [calcResult, setCalcResult] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "answered" | "marked" | "unanswered">("all");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "idle">("saved");
  
  // Mobile responsive helper
  const [showMobileProgress, setShowMobileProgress] = useState(false);

  // Filter exams based on questions existence
  const availableExams = exams.filter(e => questions.some(q => q.examId === e.id));

  // Voice Speech synthesiser function
  const speakQuestion = (text: string) => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  // Stop current voice speech on transition to new question or exit
  useEffect(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setShowMobileProgress(false); // Close mobile drawer when swapping questions
  }, [currentQuestionIndex, examStarted]);

  // Calculator basic actions
  const pressCalculator = (char: string) => {
    if (char === "C") {
      setCalcInput("");
      setCalcResult("");
    } else if (char === "=") {
      try {
        const cleanExp = calcInput.replace(/[^0-9+\-*/().%]/g, "");
        if (!cleanExp) return;
        const result = Function(`"use strict"; return (${cleanExp})`)();
        setCalcResult(String(result));
      } catch (err) {
        setCalcResult("Error");
      }
    } else {
      setCalcInput((p) => p + char);
    }
  };

  // Handle Proctor violation detections (Window Blur)
  useEffect(() => {
    if (!examStarted || !activeExam) return;

    const handleBlur = () => {
      const now = Date.now();
      if (lastViolationTime && now - lastViolationTime < 2000) return;
      setLastViolationTime(now);

      const nextViolations = violations + 1;
      setViolations(nextViolations);
      logEvent(
        `Proctor warning trigger for ${currentStudent.name}: Switched tab/lost window focus. Violation count: ${nextViolations}`,
        "Proctor",
        "error"
      );

      if (nextViolations >= 3) {
        alert("PROCTOR LOCKDOWN: You have switched tabs 3 times. Your examination is being submitted automatically.");
        submitExamRef.current(true);
      } else {
        setShowViolationWarning(true);
      }
    };

    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, [examStarted, activeExam, violations, lastViolationTime]);

  // Handle Exam countdown timer
  useEffect(() => {
    if (!examStarted || !activeExam) return;

    setTimeLeft(activeExam.duration * 60);
    startTimeRef.current = Date.now();

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          alert("Time's up! Your answers are being submitted automatically.");
          submitExamRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [examStarted, activeExam]);

  const startExam = (exam: Exam) => {
    const alreadyCompleted = results.some(
      (r) => r.studentId === currentStudent.id && r.examId === exam.id
    );
    if (alreadyCompleted) {
      alert("You have already attempted this examination. Repeated attempts are locked.");
      return;
    }

    const examQuestions = questions.filter((q) => q.examId === exam.id);
    if (examQuestions.length === 0) {
      alert("This examination is currently empty of questions. Contact admin.");
      return;
    }

    setActiveExam(exam);
    setExamStarted(true);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setMarkedForReview({});
    setViolations(0);
    setShowViolationWarning(false);
    setZoomLevel("normal");
    setFilterMode("all");
    setSearchQuery("");
    logEvent(`Student ${currentStudent.name} started exam: ${exam.name}`, "Student", "info");
  };

  const selectOption = (questionId: string, option: string) => {
    setSaveStatus("saving");
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));
    setTimeout(() => {
      setSaveStatus("saved");
    }, 500);
  };

  const toggleReview = (questionId: string) => {
    setMarkedForReview((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  const clearSelection = (questionId: string) => {
    setSaveStatus("saving");
    setSelectedAnswers((prev) => {
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
    setTimeout(() => {
      setSaveStatus("saved");
    }, 400);
  };

  const submitExam = (forced = false) => {
    if (!activeExam) return;

    if (timerRef.current) clearInterval(timerRef.current);

    const examQuestions = questions.filter((q) => q.examId === activeExam.id);
    let score = 0;
    
    examQuestions.forEach((q) => {
      const selected = selectedAnswersRef.current[q.id];
      if (selected && q.correctAnswer && selected.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()) {
        score += q.marks;
      }
    });

    const status = score >= activeExam.passingMarks ? "Pass" : "Fail";
    const durationTaken = Math.round((Date.now() - startTimeRef.current) / 1000);

    const newResult: Result = {
      id: "RST-" + generateId(),
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      examId: activeExam.id,
      examName: activeExam.name,
      score,
      totalScore: activeExam.totalMarks,
      status,
      attemptDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      durationTaken,
      answers: { ...selectedAnswersRef.current },
      tabFocusViolations: violationsRef.current + (forced ? 1 : 0),
    };

    // Update local state first to immediately clear active exam views
    setExamStarted(false);
    setActiveExam(null);
    setShowCompletionMessage(newResult);

    // Defer parent state update to the next microtask/tick to prevent state update during render warning
    setTimeout(() => {
      onAddResult(newResult);
    }, 0);

    logEvent(
      `Student ${currentStudent.name} submitted ${activeExam.name}. Secured Score: ${score}/${activeExam.totalMarks} (${status}). Tab focus violations: ${newResult.tabFocusViolations}`,
      "Student",
      isPassStatus(status) ? "success" : "warning"
    );
  };

  const submitExamRef = useRef<(forced?: boolean) => void>(() => {});
  useEffect(() => {
    submitExamRef.current = submitExam;
  }, [submitExam]);

  const isPassStatus = (statusString: string) => {
    return statusString === "Pass";
  };

  const downloadCertificate = (res: Result) => {
    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Certificate Of Achievement - ${currentStudent.name}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,400&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', sans-serif; }
    .serif-title { font-family: 'Playfair Display', serif; }
    @media print {
      .no-print { display: none; }
      body { background: white; }
    }
  </style>
</head>
<body class="bg-slate-50 min-h-screen flex flex-col items-center justify-center p-4 sm:p-12">
  <div class="w-full max-w-4xl bg-white border-8 border-double border-indigo-900 p-4 sm:p-14 text-center space-y-8 relative rounded-2xl shadow-2xl">
    <div class="absolute top-3 left-3 right-3 bottom-3 border border-amber-900/15 pointer-events-none"></div>
    <div class="space-y-3">
      <div class="text-indigo-900 text-4xl sm:text-5xl font-serif">🏆</div>
      <h1 class="text-xl sm:text-4xl font-bold text-indigo-950 tracking-wider serif-title font-bold">Azad Degree College, Lucknow</h1>
      <p class="text-[9px] sm:text-xs font-mono tracking-widest text-slate-500 uppercase">Affiliated to University of Lucknow • Registered Exam Center</p>
    </div>
    
    <div class="space-y-4 py-3">
      <h2 class="text-[10px] sm:text-sm font-semibold tracking-widest text-indigo-800 uppercase">CERTIFICATE OF OUTSTANDING ACHIEVEMENT</h2>
      <p class="text-[11px] sm:text-sm italic text-slate-600 serif-title">This is proudly presented and certified to</p>
      <h3 class="text-xl sm:text-4xl font-bold text-slate-950 underline decoration-indigo-800 decoration-offset-4 decoration-1 decoration-double serif-title">${currentStudent.name}</h3>
      <p class="text-xs sm:text-base text-slate-600 max-w-2xl mx-auto py-2 leading-relaxed font-serif">
        for passing the examination of <strong class="text-slate-900 font-semibold">${res.examName}</strong> with a secure score of <strong class="text-slate-900 font-semibold">${res.score} out of ${res.totalScore} marks</strong> (${Math.round((res.score / res.totalScore) * 100)}% Grade Point on examination metrics).
      </p>
    </div>
    
    <div class="grid grid-cols-2 gap-4 sm:gap-8 pt-8 border-t border-amber-950/10 max-w-2xl mx-auto text-[10px] sm:text-xs font-medium text-slate-500">
      <div class="text-center space-y-1">
        <span class="block text-gray-800 font-bold text-xs sm:text-sm italic py-1 serif-title">Ms. Sharqua Reyaz</span>
        <span class="border-t border-slate-350 pt-1 block uppercase tracking-wider text-[8px] sm:text-[9px]">Director of Examinations</span>
      </div>
      <div class="text-center space-y-1">
        <span class="block text-gray-800 font-bold text-xs sm:text-sm py-1 font-mono">${res.attemptDate}</span>
        <span class="border-t border-slate-350 pt-1 block uppercase tracking-wider text-[8px] sm:text-[9px]">Date of Certification Authority</span>
      </div>
    </div>
  </div>
  
  <div class="mt-8 flex gap-4 no-print flex-wrap justify-center">
    <button onclick="window.print()" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-6 py-2.5 rounded-full shadow-lg transition duration-150">Print or Save as PDF</button>
  </div>
</body>
</html>`;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Certificate_${res.examName.replace(/[^a-zA-Z0-9]/g, "_")}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSecs.toString().padStart(2, "0")}`;
  };

  // Helper fetching active queries
  const activeQuestions = activeExam ? questions.filter((q) => q.examId === activeExam.id) : [];
  const currentQuestionObj = activeQuestions[currentQuestionIndex];

  // Dynamic progress tracker percentage
  const totalQuestionsCount = activeQuestions.length;
  const answeredCount = activeQuestions.filter((q) => selectedAnswers[q.id] !== undefined).length;
  const completionPercentage = totalQuestionsCount > 0 ? Math.round((answeredCount / totalQuestionsCount) * 100) : 0;

  // Filter progress questions dynamically inside sidebar
  const filteredQuestions = activeQuestions.map((q, idx) => ({ q, originalIndex: idx })).filter(({ q }) => {
    // 1. Text Search query filter
    const matchesSearch = q.questionText.toLowerCase().includes(searchQuery.toLowerCase());
    
    // 2. Status Category filter
    let matchesStatus = true;
    if (filterMode === "answered") {
      matchesStatus = selectedAnswers[q.id] !== undefined;
    } else if (filterMode === "marked") {
      matchesStatus = markedForReview[q.id] === true;
    } else if (filterMode === "unanswered") {
      matchesStatus = selectedAnswers[q.id] === undefined;
    }

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="w-full max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* 1. IMMERSIVE EXAM INTERFACE (NO CHAT CLUTTER, FIXED OVERLAY SCREEN-MOCK) */}
      <AnimatePresence>
        {examStarted && activeExam && currentQuestionObj && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            className="fixed inset-0 z-50 bg-slate-900 overflow-y-auto flex flex-col font-sans text-slate-100"
            id="exam-immersive-portal"
          >
            {/* Header with Title and Timer */}
            <div className="bg-slate-950 border-b border-slate-800 px-4 md:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 shadow-lg">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] sm:text-xs font-mono text-indigo-400 bg-indigo-950/70 border border-indigo-900 px-2.5 py-0.5 rounded uppercase font-semibold">
                    Live Exam Terminal Secure
                  </span>
                  {/* Dynamic auto-saved status feedback */}
                  <div className="flex items-center gap-1 bg-slate-900/90 text-emerald-400 border border-emerald-950 px-2 py-0.5 rounded-md text-[10px] font-medium font-mono">
                    <Save className="h-3 w-3 text-emerald-400 animate-pulse shrink-0" />
                    <span>{saveStatus === "saving" ? "Auto-saving..." : "Sync Saved"}</span>
                  </div>
                </div>
                <h1 className="text-base sm:text-lg md:text-xl font-bold text-white tracking-tight line-clamp-1">
                  {activeExam.name}
                </h1>
              </div>

              {/* Proctor status metrics and Timer */}
              <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-6">
                <div className="flex items-center gap-2 bg-slate-900 border border-red-900/40 text-red-400 text-[10px] sm:text-xs px-2.5 py-1.5 rounded-lg font-medium">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-500 animate-pulse" />
                  <span>Proctor Warning ({violations}/3)</span>
                </div>

                <div className={`flex items-center gap-2 px-3 py-1.5 sm:py-2 rounded-xl transition-colors duration-300 border ${
                  timeLeft <= 120 
                    ? "bg-red-950/80 border-red-800 text-red-300 animate-pulse" 
                    : "bg-indigo-950 border-indigo-900 text-indigo-300"
                }`}>
                  <Clock className="h-4 w-4 shrink-0" />
                  <span className="font-mono text-base sm:text-lg font-bold tracking-wider">
                    {formatTime(timeLeft)}
                  </span>
                </div>

                <button
                  id="final-exam-submission-btn"
                  onClick={() => {
                    if (confirm("Are you sure you want to finish and submit your answers?")) {
                      submitExam();
                    }
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl shadow-lg shadow-indigo-950/20 active:scale-95 transition cursor-pointer text-xs sm:text-sm uppercase tracking-wider"
                >
                  Submit
                </button>
              </div>
            </div>

            {/* Warn Overlay for Focus Loss */}
            {showViolationWarning && (
              <div className="bg-amber-950/80 border-b border-amber-800 px-4 md:px-6 py-3 flex items-center justify-between gap-3 text-amber-200 text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0" />
                  <div>
                    <span className="font-bold block text-[11px] sm:text-xs">PROCTORING MONITOR ALERT: Outer Focus Detected</span>
                    <span className="text-[10px] sm:text-xs text-amber-300">
                      Warning <strong className="text-white">{violations}</strong> of 3. Leaving active pane triggers instant submit.
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowViolationWarning(false)}
                  className="bg-amber-800 hover:bg-amber-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-md cursor-pointer uppercase"
                >
                  Return
                </button>
              </div>
            )}

            {/* Dynamic Progress Indicator Level bar */}
            <div className="w-full bg-slate-950/40 h-1 relative overflow-hidden">
              <div 
                className="bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500 h-full transition-all duration-300" 
                style={{ width: `${completionPercentage}%` }}
              ></div>
            </div>

            {/* Floating Scientific/Standard Formula Helper Calculator Popup */}
            {showCalculator && (
              <div className="fixed bottom-20 right-4 z-50 bg-slate-950 border border-slate-800 p-4 rounded-2xl w-64 shadow-2xl animate-scaleIn text-slate-100">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider font-mono text-indigo-400">On-Screen Calculator</span>
                  <button 
                    onClick={() => setShowCalculator(false)}
                    className="p-1 rounded-full bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-850"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-right">
                    <div className="text-[10px] text-slate-500 font-mono min-h-[14px] overflow-hidden truncate">{calcInput || "0"}</div>
                    <div className="text-lg font-bold font-mono text-indigo-300 truncate">{calcResult || "0"}</div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-xs font-bold font-mono">
                    {["(", ")", "%", "C", "7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+"].map((char) => (
                      <button
                        key={char}
                        onClick={() => pressCalculator(char)}
                        className={`py-2 rounded-lg text-center transition ${
                          char === "C" ? "bg-red-950/80 text-red-300 hover:bg-red-900" :
                          char === "=" ? "bg-indigo-600 text-white hover:bg-indigo-500" :
                          ["/", "*", "-", "+"].includes(char) ? "bg-slate-850 text-indigo-400 hover:bg-slate-800" :
                          "bg-slate-900 hover:bg-slate-850 text-slate-300"
                        }`}
                      >
                        {char}
                      </button>
                    ))}
                  </div>
                  <div className="text-[9px] text-slate-500 font-mono text-center pt-1.5">No network required. Stays proctor compliant.</div>
                </div>
              </div>
            )}

            {/* Split Content: Progress Left Panel, Current Question Center */}
            <div className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6 overflow-hidden">
              
              {/* Left pane: Question status list bubbles with quick filters (Hidden on mobile of screen unless drawer toggled) */}
              <div className={`lg:col-span-1 bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3.5 overflow-y-auto ${
                showMobileProgress ? "fixed inset-0 top-16 z-45 bg-slate-950" : "hidden lg:flex"
              }`}>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="text-xs font-bold text-slate-300 tracking-wider uppercase font-mono">
                    Progress Navigation ({answeredCount}/{totalQuestionsCount})
                  </h3>
                  {showMobileProgress && (
                    <button 
                      onClick={() => setShowMobileProgress(false)}
                      className="lg:hidden text-xs text-indigo-400 block font-bold uppercase"
                    >
                      Hide Map
                    </button>
                  )}
                </div>

                {/* Progress bar info */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-450 font-bold uppercase">
                    <span>Solved Scale</span>
                    <span>{completionPercentage}% Done</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-850">
                    <div className="bg-indigo-500 h-full" style={{ width: `${completionPercentage}%` }}></div>
                  </div>
                </div>

                {/* Search Bar filter */}
                <div className="relative mt-1">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search questions text..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Quick Status Pill filters */}
                <div className="grid grid-cols-2 gap-1.5 text-[9px] font-mono font-bold tracking-widest uppercase mb-1">
                  {[
                    { mode: "all" as const, name: "Show All" },
                    { mode: "answered" as const, name: "Solved" },
                    { mode: "marked" as const, name: "Marked" },
                    { mode: "unanswered" as const, name: "Todo" },
                  ].map((btn) => (
                    <button
                      key={btn.mode}
                      onClick={() => setFilterMode(btn.mode)}
                      className={`py-1 px-1.5 rounded-md border text-center transition ${
                        filterMode === btn.mode 
                          ? "bg-slate-850 text-indigo-400 border-indigo-850" 
                          : "bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-350"
                      }`}
                    >
                      {btn.name}
                    </button>
                  ))}
                </div>

                {/* Question bubble navigation grid */}
                <div className="flex-1 overflow-y-auto min-h-[180px] max-h-[300px] lg:max-h-none">
                  {filteredQuestions.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-xs font-mono">
                      No matching questions found
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-2" id="grid-navigation">
                      {filteredQuestions.map(({ q, originalIndex }) => {
                        const isCurrent = originalIndex === currentQuestionIndex;
                        const isAnswered = selectedAnswers[q.id] !== undefined;
                        const isMarked = markedForReview[q.id] === true;

                        let bgClass = "bg-slate-900 text-slate-400 hover:bg-slate-850";
                        let borderClass = "border-slate-800";

                        if (isCurrent) {
                          bgClass = "bg-indigo-600 text-white font-bold";
                          borderClass = "border-indigo-400 outline-2 outline-indigo-500/50";
                        } else if (isMarked) {
                          bgClass = "bg-amber-600 text-white";
                          borderClass = "border-amber-400";
                        } else if (isAnswered) {
                          bgClass = "bg-emerald-600 text-white";
                          borderClass = "border-emerald-400";
                        }

                        return (
                          <button
                            key={q.id}
                            onClick={() => {
                              setCurrentQuestionIndex(originalIndex);
                              if (showMobileProgress) setShowMobileProgress(false);
                            }}
                            className={`aspect-square w-full rounded-xl border flex items-center justify-center text-sm font-bold transition cursor-pointer shadow-md ${bgClass} ${borderClass}`}
                          >
                            {originalIndex + 1}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Legend descriptions */}
                <div className="mt-auto space-y-1.5 border-t border-slate-850 pt-3 text-[10px] font-mono text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded bg-indigo-600 block shrink-0"></span>
                    <span>Active Target</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded bg-emerald-600 block shrink-0"></span>
                    <span>Solved Question</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded bg-amber-600 block shrink-0"></span>
                    <span>Review Marker</span>
                  </div>
                </div>
              </div>

              {/* Main Center Area: Question display & options */}
              <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl p-4.5 sm:p-6 flex flex-col justify-between gap-4 md:gap-6 overflow-y-auto">
                <div className="space-y-4 sm:space-y-6">
                  
                  {/* Floating Action Utility Bar above Question (Zoom and TTS speech controls) */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-900 border border-slate-850 p-2 rounded-xl text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-slate-400 uppercase font-semibold mr-1">Accessibility:</span>
                      
                      {/* Audioguide assistant translation */}
                      <button
                        onClick={() => speakQuestion(currentQuestionObj.questionText)}
                        className={`px-3 py-1.5 rounded-lg font-bold uppercase transition block text-[10px] cursor-pointer font-mono inline-flex items-center gap-1.5 ${
                          isSpeaking 
                            ? "bg-amber-600 text-white font-bold" 
                            : "bg-slate-950 hover:bg-slate-800 text-indigo-400 border border-slate-800"
                        }`}
                        title="Listen to Question Text (TTS Audio Assist)"
                      >
                        {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        <span>{isSpeaking ? "Mute Voice" : "Listen Reader"}</span>
                      </button>

                      {/* On Screen Compliant Calculator */}
                      <button
                        onClick={() => setShowCalculator(!showCalculator)}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-indigo-400 border border-slate-800 font-bold uppercase transition text-[10px] cursor-pointer font-mono inline-flex items-center gap-1.5"
                        title="Formulas Calculator popup"
                      >
                        <Calculator className="h-3.5 w-3.5" />
                        <span>Calculator</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-slate-400 uppercase font-semibold mr-1">Zoom text:</span>
                      {[
                        { level: "normal" as const, label: "a-" },
                        { level: "large" as const, label: "a" },
                        { level: "extra-large" as const, label: "a+" },
                      ].map((item) => (
                        <button
                          key={item.level}
                          onClick={() => setZoomLevel(item.level)}
                          className={`px-2.5 py-1 rounded-md text-[10.5px] uppercase font-bold font-mono border transition ${
                            zoomLevel === item.level 
                              ? "bg-indigo-600 text-white border-indigo-400" 
                              : "bg-slate-950 border-slate-800 hover:bg-slate-800 text-slate-300"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mobile navigation Grid Trigger tab (Only visible on small mobile screens to collapse map grid) */}
                  <div className="flex lg:hidden justify-between items-center bg-indigo-950/40 border border-indigo-900/60 p-2.5 rounded-xl text-xs">
                    <span className="font-mono text-indigo-300 font-bold">Solved: {answeredCount} / {totalQuestionsCount}</span>
                    <button
                      onClick={() => setShowMobileProgress(!showMobileProgress)}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold uppercase text-[10px] px-3.5 py-1.5 rounded-lg tracking-wider"
                    >
                      {showMobileProgress ? "Hide Question Map" : "Show Question Map"}
                    </button>
                  </div>

                  {/* Question Header number index */}
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3" id="question-header">
                    <span className="text-xs sm:text-sm font-mono text-slate-400">
                      IDENTIFIER: Question {currentQuestionIndex + 1} of {totalQuestionsCount}
                    </span>
                    <span className="text-xs font-bold text-indigo-400 bg-indigo-950/80 border border-indigo-900 px-3 py-1 rounded-full font-mono">
                      +{currentQuestionObj.marks} Marks
                    </span>
                  </div>

                  {/* Question Text prompt with customizable accessibility size layout */}
                  <div className={`font-semibold text-slate-100 tracking-wide leading-relaxed p-1 transition-all duration-150 ${
                    zoomLevel === "normal" ? "text-base sm:text-lg" :
                    zoomLevel === "large" ? "text-lg sm:text-xl font-bold" :
                    "text-xl sm:text-2xl font-black text-white"
                  }`}>
                    {currentQuestionObj.questionText}
                  </div>

                  {/* Options touch cards grid */}
                  <div className="grid grid-cols-1 gap-3 sm:gap-3.5 pt-2" id="options-grid">
                    {currentQuestionObj.options.map((option, idx) => {
                      const optCode = ["A", "B", "C", "D"][idx];
                      const isSelected = selectedAnswers[currentQuestionObj.id] === option;

                      return (
                        <button
                          key={idx}
                          onClick={() => selectOption(currentQuestionObj.id, option)}
                          style={{ minHeight: "44.5px" }}
                          className={`flex items-start text-left w-full p-4 rounded-xl border transition duration-150 group cursor-pointer ${
                            isSelected
                              ? "bg-indigo-900/60 border-indigo-400 text-white shadow-lg shadow-indigo-950/50 ring-2 ring-indigo-500/25"
                              : "bg-slate-950 border-slate-800 hover:bg-slate-900 text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          <div className="flex items-center mr-3 mt-0.5 shrink-0 gap-2.5">
                            {/* Standard Radio Dot Input Circle */}
                            <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center transition ${
                              isSelected ? "border-indigo-400 bg-indigo-500 text-white" : "border-slate-700 bg-slate-900"
                            }`}>
                              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                            </div>
                            {/* Sized bubble dot index badge */}
                            <div className={`w-5.5 h-5.5 rounded-lg border-2 flex items-center justify-center transition font-mono ${
                              isSelected ? "border-indigo-400 text-indigo-200 bg-indigo-950 font-bold" : "border-slate-800 text-slate-400 group-hover:border-slate-600"
                            }`}>
                              <span className="text-[10px] font-bold">{optCode}</span>
                            </div>
                          </div>
                          <span className={`font-semibold pt-0.5 ${
                            isSelected ? "text-indigo-100" :
                            zoomLevel === "normal" ? "text-sm text-slate-200" :
                            zoomLevel === "large" ? "text-base text-slate-100" : "text-lg text-white"
                          }`}>{option}</span>
                        </button>
                      );
                    })}

                    {/* Highly-visible, informative Selection Status Banner */}
                    {selectedAnswers[currentQuestionObj.id] && (
                      <div className="bg-emerald-950/45 border border-emerald-900/60 p-3 rounded-xl text-xs flex items-center justify-between text-emerald-300 font-semibold font-sans mt-2 shadow-inner">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                          <span>
                            Recorded Option: <strong className="text-white">Option {["A", "B", "C", "D"][currentQuestionObj.options.indexOf(selectedAnswers[currentQuestionObj.id])]}</strong>
                          </span>
                        </div>
                        <span className="text-[10px] text-emerald-450 uppercase tracking-widest font-mono bg-emerald-950/80 px-2.5 py-1 rounded border border-emerald-850">
                          ✓ Saved to Portal
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Handheld thumb touch optimized Swipe Controls (Visible on mobile screens) */}
                <div className="grid sm:hidden grid-cols-2 gap-2 mt-4 bg-slate-900/60 p-2 rounded-xl">
                  <button
                    disabled={currentQuestionIndex === 0}
                    onClick={() => setCurrentQuestionIndex((prev) => prev - 1)}
                    style={{ height: "46px" }}
                    className="bg-slate-950 border border-slate-800 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-bold text-slate-300 rounded-lg flex items-center justify-center gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>PREVIOUS</span>
                  </button>
                  {currentQuestionIndex < totalQuestionsCount - 1 ? (
                    <button
                      onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                      style={{ height: "46px" }}
                      className="bg-indigo-600 text-xs font-bold text-white rounded-lg flex items-center justify-center gap-1"
                    >
                      <span>NEXT</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        if (confirm("You are at the final question. Want to finalize and submit?")) {
                          submitExam();
                        }
                      }}
                      style={{ height: "46px" }}
                      className="bg-emerald-600 text-xs font-bold text-white rounded-lg flex items-center justify-center gap-1"
                    >
                      <span>FINISH</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Desktop and Tablet Lower Toolbar navigation */}
                <div className="hidden sm:flex flex-wrap items-center justify-between gap-4 mt-6 border-t border-slate-850 pt-4 text-xs font-bold">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleReview(currentQuestionObj.id)}
                      className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl border transition cursor-pointer ${
                        markedForReview[currentQuestionObj.id]
                          ? "bg-amber-950/60 text-amber-400 border-amber-900 hover:bg-amber-900/65"
                          : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-850 hover:border-slate-750"
                      }`}
                    >
                      <Bookmark className="h-4 w-4" />
                      <span>{markedForReview[currentQuestionObj.id] ? "Marked for Review" : "Mark Review"}</span>
                    </button>

                    {selectedAnswers[currentQuestionObj.id] && (
                      <button
                        onClick={() => clearSelection(currentQuestionObj.id)}
                        className="bg-slate-900 hover:bg-slate-850 hover:border-slate-700 text-slate-300 border border-slate-800 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer transition"
                      >
                        Clear Selection
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      disabled={currentQuestionIndex === 0}
                      onClick={() => setCurrentQuestionIndex((prev) => prev - 1)}
                      className="bg-slate-900 border border-slate-800 hover:bg-slate-850 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-xs px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Previous</span>
                    </button>

                    {currentQuestionIndex < totalQuestionsCount - 1 ? (
                      <button
                        onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                        className="bg-indigo-600 hover:bg-indigo-500 border border-transparent text-white font-bold text-xs px-5 py-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if (confirm("You are at the final question. Want to finalize and submit?")) {
                            submitExam();
                          }
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 border border-transparent text-white font-bold text-xs px-5 py-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition font-bold"
                      >
                        <span>Finish Exam</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER SECTION FOR STANDARD VIEWS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-5" id="student-portal-header">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 text-gray-400">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            <span className="font-semibold text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase">
              Student Dashboard
            </span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            Welcome, {currentStudent.name}
          </h2>
          <p className="text-sm text-gray-500">
            Registered Course: {currentStudent.course}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-2 text-right hidden sm:block">
            <span className="text-xs text-gray-400 block uppercase font-mono">Student ID</span>
            <span className="font-mono text-sm font-bold text-gray-700">{currentStudent.id}</span>
          </div>
          <button
            onClick={onLogout}
            className="bg-gray-950 hover:bg-gray-800 text-white font-medium text-xs px-4 py-2.5 rounded-xl cursor-pointer active:scale-95 transition"
          >
            Logout Portal
          </button>
        </div>
      </div>

      {/* VIEWING DETAIL OF PASSED/FAILED RESULTS SUMMARY MODAL */}
      <AnimatePresence>
        {activeReviewResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 15 }}
              className="bg-white rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto shadow-2xl border border-gray-100 p-6 flex flex-col gap-5"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div>
                  <h3 className="font-bold text-lg text-gray-900">
                    Exam Performance Analysis Report
                  </h3>
                  <span className="text-xs text-gray-450 font-mono">Attempt Date: {activeReviewResult.attemptDate}</span>
                </div>
                <button
                  onClick={() => setSelectedResultReview(null)}
                  className="text-gray-400 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 p-1.5 rounded-xl cursor-pointer transition text-sm font-semibold"
                >
                  ✕ Close Review
                </button>
              </div>

              {/* Status Banner Card */}
              <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
                activeReviewResult.status === "Pass"
                  ? "bg-emerald-50 border-emerald-100 text-emerald-800"
                  : "bg-rose-50 border-rose-100 text-rose-800"
              }`}>
                <div className="flex items-center gap-3.5 text-center sm:text-left">
                  {activeReviewResult.status === "Pass" ? (
                    <CheckCircle className="h-10 w-10 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="h-10 w-10 text-rose-600 shrink-0" />
                  )}
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider block">Status Summary</span>
                    <span className="text-lg font-bold">
                      {activeReviewResult.status === "Pass" ? "PASSED EXAMINATION" : "FAILED (LOCKED)"}
                    </span>
                    <span className="text-xs block opacity-85">
                      Exam: {activeReviewResult.examName}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-center bg-white/60 px-4 py-2 rounded-xl border border-current shadow-sm">
                    <span className="text-[10px] block font-semibold uppercase opacity-80">Marks Secured</span>
                    <span className="font-mono text-xl font-bold">{activeReviewResult.score} / {activeReviewResult.totalScore}</span>
                  </div>
                  {activeReviewResult.status === "Pass" && (
                    <button
                      onClick={() => setCertificatePromptResult(activeReviewResult)}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition active:scale-95 shadow cursor-pointer"
                    >
                      <Award className="h-4 w-4" />
                      <span>Certificate Options</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Proctor logs info */}
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col sm:flex-row justify-between gap-4 text-xs text-gray-500 font-medium">
                <div>
                  <span className="text-gray-400 uppercase block font-mono">Time Consumed</span>
                  <span className="font-sans text-sm font-semibold text-gray-800">{Math.round(activeReviewResult.durationTaken / 60)} mins {activeReviewResult.durationTaken % 60} secs</span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase block font-mono">Proctoring Warnings Logged</span>
                  <span className={`font-sans text-sm font-semibold inline-flex items-center gap-1 ${
                    activeReviewResult.tabFocusViolations > 0 ? "text-red-600" : "text-emerald-600"
                  }`}>
                    {activeReviewResult.tabFocusViolations > 0 ? <AlertTriangle className="h-3.5 w-3.5" /> : null}
                    {activeReviewResult.tabFocusViolations} Alert(s)
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase block font-mono">Attempt Session ID</span>
                  <span className="font-mono text-xs text-gray-800">{activeReviewResult.id}</span>
                </div>
              </div>

              {/* Questions List & Details of Answers */}
              <div className="space-y-4 pt-2">
                <h4 className="font-semibold text-sm text-gray-700 uppercase border-b border-gray-100 pb-2">
                  Question Detailed Review
                </h4>

                <div className="space-y-4">
                  {questions
                    .filter((q) => q.examId === activeReviewResult.examId)
                    .map((q, idx) => {
                      const selected = (() => {
                        if (!activeReviewResult.answers) return undefined;
                        
                        // 1. Direct match by ID (most accurate)
                        if (activeReviewResult.answers[q.id] !== undefined) {
                          return activeReviewResult.answers[q.id];
                        }
                        
                        // 2. Fallback matching question text
                        const answersKeys = Object.keys(activeReviewResult.answers);
                        for (const key of answersKeys) {
                          const matchingQ = questions.find(item => item.id === key);
                          if (matchingQ && matchingQ.questionText.trim() === q.questionText.trim()) {
                            return activeReviewResult.answers[key];
                          }
                        }

                        return undefined;
                      })();
                      const isCorrect = !!(selected && q.correctAnswer && selected.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase());

                      return (
                        <div key={q.id} className="border border-gray-150 rounded-xl p-4.5 space-y-3 shadow-sm bg-gray-50/20">
                          <div className="flex items-start justify-between gap-2.5">
                            <span className="font-medium text-sm text-gray-800 leading-relaxed block">
                              <strong>Q{idx + 1}.</strong> {q.questionText}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                               selected ? (isCorrect ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700") : "bg-amber-50 text-amber-700"
                            }`}>
                              {selected ? (isCorrect ? `+${q.marks} Marks` : "0 Marks") : "Unattempted"}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                            {q.options.map((opt, oIdx) => {
                              const optCode = ["A", "B", "C", "D"][oIdx];
                              const isSelectedOpt = !!(selected && opt && selected.trim().toLowerCase() === opt.trim().toLowerCase());
                              const isCorrectOpt = !!(q.correctAnswer && opt && q.correctAnswer.trim().toLowerCase() === opt.trim().toLowerCase());

                              let cardStyle = "bg-white border-gray-100 text-gray-600";
                              if (isSelectedOpt && isCorrectOpt) {
                                cardStyle = "bg-emerald-50 border-emerald-300 text-emerald-820 font-semibold";
                              } else if (isSelectedOpt && !isCorrectOpt) {
                                cardStyle = "bg-rose-50 border-rose-300 text-rose-820 font-semibold";
                              } else if (isCorrectOpt) {
                                cardStyle = "bg-emerald-50/50 border-emerald-200 text-emerald-700 font-medium";
                              }

                              return (
                                <div key={oIdx} className={`p-2.5 rounded-lg border flex items-center justify-between transition ${cardStyle}`}>
                                  <span className="flex items-center gap-2">
                                    {/* Small visual radio icon */}
                                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                      isSelectedOpt 
                                        ? (isCorrectOpt ? "border-emerald-500 bg-emerald-500" : "border-rose-500 bg-rose-500")
                                        : (isCorrectOpt ? "border-emerald-300 bg-transparent" : "border-gray-300")
                                    }`}>
                                      {isSelectedOpt && <div className="w-1 h-1 rounded-full bg-white" />}
                                    </div>
                                    <span className="font-bold font-mono opacity-60">({optCode})</span>
                                    <span>{opt}</span>
                                  </span>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {isSelectedOpt && (
                                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                        isCorrectOpt ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                                      }`}>
                                        Your Choice
                                      </span>
                                    )}
                                    {isCorrectOpt && !isSelectedOpt && (
                                      <span className="text-[9px] font-bold uppercase bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded shrink-0">
                                        Correct
                                      </span>
                                    )}
                                    {isSelectedOpt && isCorrectOpt && <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />}
                                    {isSelectedOpt && !isCorrectOpt && <XCircle className="h-4 w-4 text-rose-600 shrink-0" />}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="text-[11.5px] text-gray-500 pt-1 flex items-center gap-1.5">
                            {!selected ? (
                              <span className="text-amber-600 font-semibold bg-amber-50 px-2.5 py-1 rounded inline-flex items-center gap-1">
                                ⚠ Exam status check: You did not select an answer for this question.
                              </span>
                            ) : isCorrect ? (
                              <span className="text-emerald-700 font-medium bg-emerald-50 px-2.5 py-1 rounded inline-flex items-center gap-1">
                                ✓ Correct choice attempted.
                              </span>
                            ) : (
                              <span className="bg-rose-50 text-slate-700 px-2.5 py-1 rounded">
                                You selected <strong className="text-rose-700 font-bold">"{selected}"</strong>. Correct answer is <strong className="text-emerald-700 font-bold">"{q.correctAnswer}"</strong>.
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EXAM COMPLETION SUCCESS MESSAGE MODAL */}
      <AnimatePresence>
        {showCompletionMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-gray-100 p-8 flex flex-col items-center text-center gap-6"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 shadow-inner">
                <CheckCircle className="h-10 w-10 animate-bounce" />
              </div>

              <div className="space-y-2">
                <h3 className="font-bold text-2xl text-gray-900 tracking-tight">
                  Examination Handed In!
                </h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto">
                  Your responses for <span className="font-semibold text-gray-800">{showCompletionMessage.examName}</span> have been safely recorded and synced with the proctoring portal.
                </p>
              </div>

              {/* Summary Stats Grid */}
              <div className="w-full bg-slate-50 border border-slate-100 rounded-xl p-4 grid grid-cols-2 gap-4 text-left">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-mono font-bold">Status Assessment</span>
                  <span className={`text-sm font-bold inline-flex items-center gap-1.5 ${
                    showCompletionMessage.status === "Pass" ? "text-emerald-600" : "text-rose-600"
                  }`}>
                    {showCompletionMessage.status === "Pass" ? "PASSED (PASS)" : "FAILED (FAIL)"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-mono font-bold">Total Score</span>
                  <span className="text-sm font-bold text-slate-700 font-mono">
                    {showCompletionMessage.score} / {showCompletionMessage.totalScore}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-mono font-bold">Completed In</span>
                  <span className="text-sm font-bold text-slate-700">
                    {Math.floor(showCompletionMessage.durationTaken / 60)}m {showCompletionMessage.durationTaken % 60}s
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-mono font-bold">Proctoring Warnings</span>
                  <span className={`text-sm font-bold ${showCompletionMessage.tabFocusViolations > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                    {showCompletionMessage.tabFocusViolations} warning(s)
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <button
                  onClick={() => {
                    setSelectedResultReview(showCompletionMessage);
                    setShowCompletionMessage(null);
                  }}
                  className="flex-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/50 font-bold text-sm py-3 px-4 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Eye className="h-4 w-4" />
                  <span>View Detailed Report</span>
                </button>
                <button
                  onClick={() => setShowCompletionMessage(null)}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm py-3 px-4 rounded-xl transition cursor-pointer shadow-md"
                >
                  Return to Dashboard
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CERTIFICATE ACCESS ROUTING PROMPT ACTION DIALOG */}
      <AnimatePresence>
        {certificatePromptResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-md"
            id="certificate-prompt-dialog"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-950/60 border border-emerald-900/60 text-emerald-400 flex items-center justify-center mx-auto">
                <Award className="h-6 w-6" />
              </div>
              
              <div className="space-y-1.5">
                <h3 className="text-white font-bold text-lg tracking-tight font-sans">
                  Certificate of Achievement
                </h3>
                <p className="text-slate-400 text-xs leading-relaxed max-w-sm mx-auto font-sans">
                  You successfully cleared <strong className="text-indigo-400 font-semibold">{certificatePromptResult.examName}</strong>. Choose how you would like to handle your issued academic credential.
                </p>
              </div>

              {/* Select Choice Buttons */}
              <div className="grid grid-cols-1 gap-2.5 pt-1">
                <button
                  onClick={() => {
                    setShowCertificate(certificatePromptResult);
                    setCertificatePromptResult(null);
                  }}
                  className="w-full text-indigo-200 bg-indigo-950/40 hover:bg-indigo-900/60 border border-indigo-900/50 p-3.5 rounded-xl transition cursor-pointer flex items-center justify-between text-left group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-900/60 text-indigo-400 flex items-center justify-center">
                      <Eye className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-indigo-300">Option 1</span>
                      <span className="text-xs font-semibold text-white">View Certificate</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-indigo-400 opacity-60 group-hover:translate-x-0.5 transition" />
                </button>

                <button
                  onClick={() => {
                    downloadCertificate(certificatePromptResult);
                    setCertificatePromptResult(null);
                  }}
                  className="w-full text-emerald-200 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-900/50 p-3.5 rounded-xl transition cursor-pointer flex items-center justify-between text-left group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-900/60 text-emerald-450 flex items-center justify-center">
                      <Award className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300">Option 2</span>
                      <span className="text-xs font-semibold text-white">Download Certificate</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-emerald-400 opacity-60 group-hover:translate-x-0.5 transition" />
                </button>
              </div>

              <div className="border-t border-slate-800/85 pt-3.5 flex gap-2">
                <button
                  onClick={() => setCertificatePromptResult(null)}
                  className="w-full bg-slate-950 hover:bg-slate-850 text-slate-400 hover:text-slate-300 border border-slate-800 py-2.5 rounded-xl text-xs font-bold tracking-wider transition cursor-pointer outline-none"
                >
                  CANCEL
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* INTERACTIVE COMPREHENSIVE CERTIFICATE VIEWER MODAL */}
      <AnimatePresence>
        {showCertificate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4 backdrop-blur-sm overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-4xl p-4 sm:p-6 md:p-8 flex flex-col gap-4 sm:gap-6 my-auto max-h-[96vh] overflow-y-auto"
            >
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-gray-150 pb-3 gap-3">
                <h3 className="font-bold text-gray-900 text-sm sm:text-lg flex items-center gap-2">
                  <Award className="h-5 w-5 text-indigo-600 shrink-0" />
                  <span>Academic Certificate View</span>
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => downloadCertificate(showCertificate)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] sm:text-xs font-bold px-3 py-1.5 sm:py-2 rounded-lg transition inline-flex items-center gap-1.5 cursor-pointer shadow-sm font-sans"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowCertificate(null);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] sm:text-xs font-bold px-3 py-1.5 sm:py-2 rounded-lg transition inline-flex items-center gap-1 cursor-pointer shadow-sm font-sans"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Back to Home Page</span>
                  </button>

                  <button
                    onClick={() => setShowCertificate(null)}
                    className="text-gray-400 hover:text-gray-750 bg-gray-50 hover:bg-gray-100 p-1.5 rounded-lg cursor-pointer text-xs font-semibold px-2 font-sans"
                  >
                    ✕ Close
                  </button>
                </div>
              </div>

              {/* The Certificate UI (Symmetrical, elegant border, classic typeface details, mobile-responsive spacing) */}
              <div 
                className="border-4 sm:border-8 border-double border-indigo-950 bg-amber-50/15 p-3.5 sm:p-8 md:p-12 text-center space-y-4 sm:space-y-6 relative rounded-xl shadow shadow-amber-900/5"
                id="printable-certificate-body"
              >
                {/* Decorative Borders */}
                <div className="absolute top-1 left-1 right-1 bottom-1 sm:top-2 sm:left-2 sm:right-2 sm:bottom-2 border border-amber-900/10 pointer-events-none"></div>

                <div className="space-y-1 sm:space-y-2">
                  <Award className="h-9 w-9 sm:h-14 sm:w-14 text-indigo-900 mx-auto" />
                  <h1 className="text-base sm:text-2xl md:text-3xl font-serif font-bold text-indigo-950 tracking-wider">
                    Azad Degree College, Lucknow
                  </h1>
                  <p className="text-[8px] sm:text-xs font-mono tracking-widest text-slate-500 uppercase">
                    Affiliated to University of Lucknow • Registered Exam Center
                  </p>
                </div>

                <div className="space-y-1.5 sm:space-y-2 py-1">
                  <h2 className="text-[10px] sm:text-xs md:text-sm font-semibold tracking-widest text-indigo-800 uppercase">
                    CERTIFICATE OF OUTSTANDING ACHIEVEMENT
                  </h2>
                  <p className="text-[11px] sm:text-sm font-serif italic text-slate-600">
                    This is proudly presented and certified to
                  </p>
                  <h3 className="text-lg sm:text-2xl md:text-3xl font-bold font-serif text-slate-950 underline decoration-indigo-800 decoration-offset-4 decoration-1 decoration-double">
                    {currentStudent.name}
                  </h3>
                  <p className="text-[11px] sm:text-sm text-slate-600 font-serif max-w-xl mx-auto py-1 leading-relaxed">
                    for passing the examination of <strong className="text-slate-900">{showCertificate.examName}</strong> with a secure score of <strong className="text-slate-900">{showCertificate.score} out of {showCertificate.totalScore} marks</strong> ({Math.round((showCertificate.score / showCertificate.totalScore) * 100)}% Grade Point).
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:gap-8 pt-6 sm:pt-8 border-t border-amber-950/10 max-w-2xl mx-auto text-[10px] sm:text-xs font-medium text-slate-500">
                  <div className="text-center space-y-1">
                    <span className="font-mono block text-gray-800 text-xs sm:text-sm italic py-1">Ms. Sharqua Reyaz</span>
                    <span className="border-t border-slate-350 pt-1 block uppercase tracking-wider text-[8px] sm:text-[9px]">
                      Director of Examinations
                    </span>
                  </div>

                  <div className="text-center space-y-1">
                    <span className="font-mono block text-gray-800 text-xs sm:text-sm py-1">{showCertificate.attemptDate}</span>
                    <span className="border-t border-slate-350 pt-1 block uppercase tracking-wider text-[8px] sm:text-[9px]">
                      Date of Certification Authority
                    </span>
                  </div>
                </div>
              </div>

              {/* Back to Home Action Row at bottom */}
              <div className="flex justify-center border-t border-gray-150 pt-3">
                <button
                  onClick={() => setShowCertificate(null)}
                  className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl transition inline-flex items-center justify-center gap-2 cursor-pointer shadow-md font-sans"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>BACK TO PORTAL HOME PAGE</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DASHBOARD SECTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Student Info & History Logs */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Profile Card */}
          <div className="bg-white border border-gray-150 rounded-2xl p-5 space-y-4 shadow-sm" id="student-profile-info-card">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider border-b border-gray-100 pb-2">
              Student Registration Record
            </h3>
            
            <div className="space-y-3.5 text-xs text-gray-600">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                  <User className="h-4.5 w-4.5" />
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase">Name</span>
                  <span className="font-semibold text-gray-850 block">{currentStudent.name}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                  <GraduationCap className="h-4.5 w-4.5" />
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase">Enrolled Course</span>
                  <span className="font-semibold text-gray-850 block">{currentStudent.course}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                  <Calendar className="h-4.5 w-4.5" />
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase">Registration Date</span>
                  <span className="font-semibold text-gray-850 block">{currentStudent.registrationDate}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Past Result attempts log for this student */}
          <div className="bg-white border border-gray-150 rounded-2xl p-5 space-y-4 shadow-sm">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider border-b border-gray-100 pb-2">
              My Academic History Log
            </h3>

            {results.filter((r) => r.studentId === currentStudent.id).length === 0 ? (
              <div className="text-center py-6 space-y-2 text-gray-400 text-xs font-semibold">
                <CheckCircle className="h-8 w-8 text-indigo-200 mx-auto" />
                <p>No exams attempted yet</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {results
                  .filter((r) => r.studentId === currentStudent.id)
                  .map((r) => {
                    const isPass = r.status === "Pass";

                    return (
                      <div key={r.id} className="border border-gray-100 rounded-xl p-3 bg-gray-50/40 text-xs flex flex-col justify-between gap-3.5">
                        <div className="space-y-1">
                          <span className="font-bold text-gray-800 line-clamp-1">{r.examName}</span>
                          <span className="text-gray-400 font-mono block">Score: {r.score} / {r.totalScore}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2 pb-0.5">
                          <span className={`font-bold inline-flex items-center gap-1.5 ${
                            isPass ? "text-emerald-600" : "text-rose-600"
                          }`}>
                            {isPass ? <CheckCircle className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                            <span>{r.status}</span>
                          </span>

                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => setSelectedResultReview(r)}
                              className="text-indigo-600 hover:text-indigo-850 hover:underline inline-flex items-center gap-1 font-semibold cursor-pointer text-[11px]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Report</span>
                            </button>

                            {isPass && (
                              <button
                                onClick={() => setCertificatePromptResult(r)}
                                className="text-emerald-600 hover:text-emerald-850 hover:underline inline-flex items-center gap-1 font-semibold cursor-pointer text-[11px]"
                              >
                                <Award className="h-3.5 w-3.5" />
                                <span>Certificate</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Available exams cards */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-gray-150 rounded-2xl p-5 space-y-4 shadow-sm" id="available-exams-panel">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider border-b border-gray-100 pb-2">
              Available & Upcoming Examinations
            </h3>

            {availableExams.length === 0 ? (
              <div className="text-center py-10 space-y-3">
                <BookOpen className="h-12 w-12 text-slate-200 mx-auto" />
                <p className="text-sm font-medium text-slate-400">
                  There are no examinations configured by administration currently.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {availableExams.map((exam) => {
                  const attemptedResult = results.find(
                    (r) => r.studentId === currentStudent.id && r.examId === exam.id
                  );

                  return (
                    <div
                      key={exam.id}
                      className="border border-gray-150 rounded-2xl p-5 flex flex-col justify-between gap-4 bg-white hover:shadow hover:border-gray-300 transition duration-150"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2.5">
                          <span className="text-[10px] font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded font-bold uppercase shrink-0">
                            ID: {exam.id}
                          </span>
                          
                          {attemptedResult ? (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 select-none ${
                              attemptedResult.status === "Pass" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                            }`}>
                              <CheckCircle className="h-3 w-3" />
                              <span>Score: {attemptedResult.score}/{attemptedResult.totalScore}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full uppercase">
                              Active Standard
                            </span>
                          )}
                        </div>

                        <h4 className="font-bold text-gray-900 text-sm leading-tight line-clamp-2">
                          {exam.name}
                        </h4>

                        <div className="flex items-center gap-4 text-xs font-medium text-gray-500 pt-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-gray-400" />
                            <span>{exam.duration} Minutes</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="h-3.5 w-3.5 text-gray-400" />
                            <span>{exam.totalMarks} Total Marks</span>
                          </span>
                        </div>
                      </div>

                      <div className="border-t border-gray-100 pt-4 mt-1">
                        {attemptedResult ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-gray-400 italic font-semibold">Attempt completed</span>
                            {attemptedResult.status === "Pass" ? (
                              <button
                                onClick={() => setCertificatePromptResult(attemptedResult)}
                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer transition active:scale-95"
                              >
                                <Award className="h-3.5 w-3.5 animate-pulse" />
                                <span>View Certificate</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => setSelectedResultReview(attemptedResult)}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer transition active:scale-95"
                              >
                                <Eye className="h-3.5 w-3.5 text-rose-500" />
                                <span>View Performance Report</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            id={`start-exam-btn-${exam.id}`}
                            onClick={() => startExam(exam)}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-sm text-center inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
                          >
                            <span>Launch Secure Examination</span>
                            <ArrowRight className="h-4.5 w-4.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
