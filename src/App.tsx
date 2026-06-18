import React, { useState, useEffect } from "react";
import { 
  getDatabase, saveAdmin, saveStudents, saveExams, saveQuestions, saveResults, 
  logEvent, clearDatabase, generateId 
} from "./data/mockDb";
import { Admin, Student, Exam, Question, Result, SystemLog } from "./types";
import StudentDashboard from "./components/StudentDashboard";
import AdminDashboard from "./components/AdminDashboard";
import { 
  Award, ShieldCheck, UserCheck, GraduationCap, Server, HelpCircle, 
  Terminal, ShieldAlert, Key, UserPlus, RefreshCw, Layers
} from "lucide-react";

export default function App() {
  // Database state
  const [db, setDb] = useState(() => getDatabase());
  const [activeUserRole, setActiveUserRole] = useState<"guest" | "student" | "admin">("guest");
  
  // Authenticated states
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [currentAdmin, setCurrentAdmin] = useState<Admin | null>(null);

  // Form State inside login portal
  const [portalType, setPortalType] = useState<"student" | "admin">("student");
  const [studentIdInput, setStudentIdInput] = useState("");
  const [adminIdInput, setAdminIdInput] = useState("ADM-99");
  
  // Registration form toggling
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regCourse, setRegCourse] = useState("Bachelors in Computer Application (BCA)");

  // Sync state whenever DB state changes
  const refreshDbState = () => {
    setDb(getDatabase());
  };

  // Student auth handler
  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = studentIdInput.trim().toUpperCase();
    if (!cleanId) {
      alert("Please provide your Student Identification number.");
      return;
    }

    const found = db.students.find((s) => s.id.toUpperCase() === cleanId);
    if (found) {
      setCurrentStudent(found);
      setActiveUserRole("student");
      logEvent(`Student login authorized successfully for: ${found.name} (${found.id})`, "Student", "success");
      setStudentIdInput("");
    } else {
      alert("No registered record matches this ID. Try one of our instant seed accounts below!");
      logEvent(`Unauthorized Student login attempt rejected for ID: ${cleanId}`, "System", "error");
    }
  };

  // Student Registration handler
  const handleStudentRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim()) {
      alert("Name and email are required to matriculate students.");
      return;
    }

    const nextId = "STU-" + generateId();
    const newStudent: Student = {
      id: nextId,
      name: regName.trim(),
      email: regEmail.trim(),
      course: regCourse,
      registrationDate: new Date().toISOString().split('T')[0]
    };

    const updated = [...db.students, newStudent];
    saveStudents(updated);
    logEvent(`New Student matriculated online: ${newStudent.name} (${newStudent.id})`, "Student", "success");
    
    // Auto-login newly registered candidate
    setCurrentStudent(newStudent);
    setActiveUserRole("student");
    refreshDbState();

    // Reset fields
    setRegName("");
    setRegEmail("");
    setShowRegisterForm(false);
  };

  // Admin auth handler
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = adminIdInput.trim().toUpperCase();
    if (!cleanId) {
      alert("Please provide Admin credential identification.");
      return;
    }

    if (db.admin.id.toUpperCase() === cleanId) {
      setCurrentAdmin(db.admin);
      setActiveUserRole("admin");
      logEvent(`Administrator credentials authenticated for: ${db.admin.name}`, "Admin", "success");
    } else {
      alert("Access Denied. Incorrect ID.");
      logEvent(`Unauthorized Administrator login refutations for ID: ${cleanId}`, "System", "error");
    }
  };

  // State Updates from within Dashboards
  const handleUpdateStudents = (updated: Student[]) => {
    saveStudents(updated);
    refreshDbState();
  };

  const handleUpdateExams = (updated: Exam[]) => {
    saveExams(updated);
    refreshDbState();
  };

  const handleUpdateQuestions = (updated: Question[]) => {
    saveQuestions(updated);
    refreshDbState();
  };

  const handleUpdateResults = (updatedSource: Result[]) => {
    saveResults(updatedSource);
    refreshDbState();
  };

  const handleAddResult = (newResult: Result) => {
    const updated = [newResult, ...db.results];
    saveResults(updated);
    refreshDbState();
  };

  const handleResetSystem = () => {
    if (confirm("Reset local relational DB back to university seed data defaults? All temporary registrations and scores will clear.")) {
      clearDatabase();
      refreshDbState();
      setActiveUserRole("guest");
      setCurrentStudent(null);
      setCurrentAdmin(null);
      alert("Database wiped back to seeds successfully.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden text-slate-800">
      
      {/* GLOBAL HEADER (GEOMETRIC BALANCE WORKSPACE HEADER) */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-8 shrink-0 shadow-sm relative z-10" id="global-portal-header">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-sm flex items-center justify-center shadow-sm">
            <div className="w-4 h-4 border-2 border-white rotate-45"></div>
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold tracking-wider text-slate-900 uppercase inline-flex items-center gap-2">
              <span>Online Examination System</span>
            </h1>
            <span className="hidden sm:inline-block font-light text-slate-400 ml-2 text-xs uppercase tracking-widest border-l border-slate-200 pl-2">
              University of Lucknow Portal
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Gateway status</span>
            <span className="text-xs font-mono text-emerald-600 font-bold inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse block"></span>
              <span>ADC_PHP_SECURE_CHANNEL</span>
            </span>
          </div>

          <button
            onClick={handleResetSystem}
            title="Wipe & Seed Original Registry"
            className="px-3 py-1.5 bg-slate-100 border border-slate-200 hover:bg-slate-200 hover:border-slate-300 text-slate-600 font-bold uppercase tracking-widest text-[9px] transition inline-flex items-center gap-1.5 cursor-pointer rounded-sm"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Reset Database</span>
          </button>
        </div>
      </header>

      {/* PORTAL BODY CONTAINER */}
      <div className="flex-1 flex flex-col justify-between">
        
        {/* VIEW 1: AUTH PORTALS (GUEST EXAM LOGIN GATEWAY) */}
        {activeUserRole === "guest" && (
          <div className="flex-1 py-12 px-4 sm:px-6 lg:px-8 max-w-4xl w-full mx-auto flex flex-col items-center justify-center gap-8" id="guest-welcome-portal">
            
            <div className="text-center space-y-2.5 max-w-2xl">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight leading-none uppercase">
                Online Examination System
              </h2>
              <p className="text-sm text-slate-500 max-w-lg mx-auto font-medium">
                Welcome to the digital online evaluation suite. Below, candidates and course supervisors can enter their respective secure access tunnels.
              </p>
            </div>

            {/* Main Interactive Login Box */}
            <div className="bg-white border-2 border-slate-900 rounded-sm w-full max-w-md shadow-xl overflow-hidden animate-scaleIn">
              
              {/* Role Toggle Selector */}
              <div className="grid grid-cols-2 bg-slate-100 border-b-2 border-slate-900 font-mono text-xs font-bold uppercase shrink-0">
                <button
                  type="button"
                  onClick={() => { setPortalType("student"); setShowRegisterForm(false); }}
                  className={`py-3.5 text-center flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    portalType === "student" && !showRegisterForm
                      ? "bg-white text-slate-900 border-b-2 border-transparent"
                      : "text-slate-450 hover:text-slate-800"
                  }`}
                >
                  <GraduationCap className="h-4.5 w-4.5 text-indigo-600" />
                  <span>Student Access</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setPortalType("admin"); setShowRegisterForm(false); }}
                  className={`py-3.5 text-center flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    portalType === "admin" 
                      ? "bg-white text-slate-900 border-b-2 border-transparent"
                      : "text-slate-450 hover:text-slate-800"
                  }`}
                >
                  <ShieldCheck className="h-4.5 w-4.5 text-indigo-600" />
                  <span>Supervisor Portal</span>
                </button>
              </div>

              {/* Login Panels body */}
              <div className="p-6 md:p-8">
                {showRegisterForm ? (
                  /* Form: Student Registration (Matriculation) */
                  <form onSubmit={handleStudentRegister} className="space-y-4 animate-fadeIn">
                    <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-2">
                       Candidate Registration Form
                    </h3>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Full Legal Name</label>
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="e.g. Nitin Kumar"
                          className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Email Address</label>
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="nitin.k@adc.edu"
                          className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Enrolling Course</label>
                        <select
                          value={regCourse}
                          onChange={(e) => setRegCourse(e.target.value)}
                          className="w-full bg-white border border-slate-200 px-3 py-2 rounded-sm text-xs font-semibold focus:outline-none"
                        >
                          <option>Bachelors in Computer Application (BCA)</option>
                          <option>Masters in Computer Application (MCA)</option>
                          <option>B.Sc. Computer Science (Honors)</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col gap-2">
                      <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-slate-900 text-white font-bold uppercase tracking-widest text-xs py-2.5 px-4 rounded-sm shadow cursor-pointer transition-all"
                      >
                        Complete Matriculation
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRegisterForm(false)}
                        className="text-indigo-600 hover:underline text-xs text-center block py-1 cursor-pointer font-bold uppercase"
                      >
                        Back to secure login
                      </button>
                    </div>
                  </form>
                ) : portalType === "student" ? (
                  /* Form: Student Secure Login */
                  <form onSubmit={handleStudentLogin} className="space-y-4 animate-fadeIn" id="student-login-form">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Student Identification Number</label>
                      <input
                        type="text"
                        required
                        value={studentIdInput}
                        onChange={(e) => setStudentIdInput(e.target.value)}
                        placeholder="e.g. STU-2311954050001"
                        className="w-full bg-slate-50 border-2 border-slate-200 px-3 py-2.5 rounded-sm text-xs font-mono font-bold tracking-wide focus:outline-none focus:border-slate-900"
                      />
                    </div>

                    <div className="space-y-3 pt-1">
                      <button
                        type="submit"
                        className="w-full bg-slate-900 hover:bg-indigo-600 text-white font-bold uppercase tracking-widest text-xs py-3 px-4 rounded-sm shadow-md transition-colors cursor-pointer"
                        id="student-login-submit-btn"
                      >
                        Authenticate Candidate ID
                      </button>

                      <div className="flex items-center justify-between gap-2 text-xs border-t border-slate-100 pt-3">
                        <span className="text-slate-400 font-medium">New student candidate?</span>
                        <button
                          type="button"
                          onClick={() => setShowRegisterForm(true)}
                          className="text-indigo-600 hover:underline font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>Register Online</span>
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  /* Form: Admin Login */
                  <form onSubmit={handleAdminLogin} className="space-y-4 animate-fadeIn" id="admin-login-form">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Supervisor Access ID</label>
                      <input
                        type="text"
                        required
                        value={adminIdInput}
                        onChange={(e) => setAdminIdInput(e.target.value)}
                        placeholder="ADM-99"
                        className="w-full bg-slate-50 border-2 border-slate-200 px-3 py-2.5 rounded-sm text-xs font-mono font-bold tracking-wide focus:outline-none focus:border-slate-900"
                      />
                    </div>

                    <div className="pt-1">
                      <button
                        type="submit"
                        className="w-full bg-slate-900 hover:bg-indigo-600 text-white font-bold uppercase tracking-widest text-xs py-3 px-4 rounded-sm shadow-md transition-colors cursor-pointer"
                        id="admin-login-submit-btn"
                      >
                        Authorize Supervisor Clearance
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Instant Quick Seed Logins Bubble panel */}
              {!showRegisterForm && (
                <div className="bg-slate-50 border-t border-slate-200 p-4 text-xs">
                  <span className="font-mono text-[9px] text-slate-400 font-bold block uppercase tracking-widest mb-2.5">
                    Authorized Demo Credentials
                  </span>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] bg-white border p-2 rounded-sm shadow-sm gap-2">
                      <div>
                        <span className="font-bold text-slate-800 block">Nitin Kumar (Student)</span>
                        <span className="font-mono text-[10px] text-indigo-600 font-bold">STU-2311954050001</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPortalType("student");
                          setStudentIdInput("STU-2311954050001");
                        }}
                        className="text-[9px] bg-slate-100 hover:bg-slate-200 border px-2 py-1 uppercase rounded-sm font-bold tracking-wider font-mono cursor-pointer"
                      >
                        Auto-fill
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[11px] bg-white border p-2 rounded-sm shadow-sm gap-2">
                      <div>
                        <span className="font-bold text-slate-800 block">Ms. Sharqua Reyaz (Admin)</span>
                        <span className="font-mono text-[10px] text-indigo-600 font-bold">ADM-99</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPortalType("admin");
                          setAdminIdInput("ADM-99");
                        }}
                        className="text-[9px] bg-slate-100 hover:bg-slate-200 border px-2 py-1 uppercase rounded-sm font-bold tracking-wider font-mono cursor-pointer"
                      >
                        Auto-fill
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>



          </div>
        )}

        {/* VIEW 2: ACTIVE STUDENT DASHBOARD */}
        {activeUserRole === "student" && currentStudent && (
          <div className="flex-grow animate-fadeIn" id="student-portal-wrapper">
            <StudentDashboard
              currentStudent={currentStudent}
              exams={db.exams}
              questions={db.questions}
              results={db.results}
              onAddResult={handleAddResult}
              onLogout={() => {
                setActiveUserRole("guest");
                setCurrentStudent(null);
                logEvent(`Student ${currentStudent.name} logged out securely.`, "Student", "info");
              }}
            />
          </div>
        )}

        {/* VIEW 3: ACTIVE ADMIN CONTROL PANEL */}
        {activeUserRole === "admin" && currentAdmin && (
          <div className="flex-grow animate-fadeIn" id="admin-portal-wrapper">
            <AdminDashboard
              currentAdmin={currentAdmin}
              students={db.students}
              exams={db.exams}
              questions={db.questions}
              results={db.results}
              logs={db.logs}
              onUpdateStudents={handleUpdateStudents}
              onUpdateExams={handleUpdateExams}
              onUpdateQuestions={handleUpdateQuestions}
              onUpdateResults={handleUpdateResults}
              onLogout={() => {
                setActiveUserRole("guest");
                setCurrentAdmin(null);
                logEvent(`Supervisor logged out of operational deck.`, "Admin", "info");
              }}
            />
          </div>
        )}

      </div>

      {/* UNIVERSAL FOOTER (GEOMETRIC BALANCE FLAT FOOTER) */}
      <footer className="h-10 bg-slate-100 border-t border-slate-200 px-4 sm:px-8 flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase tracking-widest shrink-0">
        <div className="flex gap-4 sm:gap-8">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            <span>System Ready</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
            <span>Secure Channel</span>
          </div>
        </div>
        <div className="flex gap-4">
          <span className="hidden sm:inline">Version Control: HEAD @ NITIN_V2.0</span>
          <span>License: BCA_PHASE_2</span>
        </div>
      </footer>

    </div>
  );
}
