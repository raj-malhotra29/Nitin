import React, { useState } from "react";
import { 
  Users, BookOpen, FileText, Activity, ShieldAlert, Plus, Edit2, Trash2, 
  CheckCircle, XCircle, Database, HelpCircle, Code, ShieldCheck, Terminal, LogOut
} from "lucide-react";
import { Admin, Student, Exam, Question, Result, SystemLog } from "../types";
import { generateId, logEvent } from "../data/mockDb";

interface AdminDashboardProps {
  currentAdmin: Admin;
  students: Student[];
  exams: Exam[];
  questions: Question[];
  results: Result[];
  logs: SystemLog[];
  onUpdateStudents: (students: Student[]) => void;
  onUpdateExams: (exams: Exam[]) => void;
  onUpdateQuestions: (questions: Question[]) => void;
  onUpdateResults: (results: Result[]) => void;
  onLogout: () => void;
}

type AdminTab = "students" | "exams" | "questions" | "results" | "logs" | "architecture";

export default function AdminDashboard({
  currentAdmin,
  students,
  exams,
  questions,
  results,
  logs,
  onUpdateStudents,
  onUpdateExams,
  onUpdateQuestions,
  onUpdateResults,
  onLogout,
}: AdminDashboardProps) {
  // Navigation
  const [activeTab, setActiveTab] = useState<AdminTab>("students");
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    id: string;
    name: string;
    type: "student" | "exam" | "question";
  } | null>(null);

  // Filter/Search states
  const [studentSearch, setStudentSearch] = useState("");
  const [examFilter, setExamFilter] = useState("all");

  // Interactive Form States
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentCourse, setStudentCourse] = useState("Bachelors in Computer Application (BCA)");

  const [showExamForm, setShowExamForm] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [examName, setExamName] = useState("");
  const [examDuration, setExamDuration] = useState(15);
  const [examPassingMarks, setExamPassingMarks] = useState(12);

  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || "");
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [questionText, setQuestionText] = useState("");
  const [qOptA, setQOptA] = useState("");
  const [qOptB, setQOptB] = useState("");
  const [qOptC, setQOptC] = useState("");
  const [qOptD, setQOptD] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("A");
  const [questionMarks, setQuestionMarks] = useState(5);

  const [selectedResultDetails, setSelectedResultDetails] = useState<Result | null>(null);

  // Student Actions
  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentEmail.trim()) {
      alert("Please provide name and email.");
      return;
    }

    if (editingStudent) {
      const updated = students.map((s) => 
        s.id === editingStudent.id 
          ? { ...s, name: studentName, email: studentEmail, course: studentCourse }
          : s
      );
      onUpdateStudents(updated);
      logEvent(`Admin updated student registration: ${studentName} (${editingStudent.id})`, "Admin", "info");
    } else {
      const newStudent: Student = {
        id: "STU-" + generateId(),
        name: studentName,
        email: studentEmail,
        course: studentCourse,
        registrationDate: new Date().toISOString().split('T')[0]
      };
      onUpdateStudents([...students, newStudent]);
      logEvent(`Admin registered new student: ${studentName} (${newStudent.id})`, "Admin", "success");
    }

    // Reset Form
    setShowStudentForm(false);
    setEditingStudent(null);
    setStudentName("");
    setStudentEmail("");
    setStudentCourse("Bachelors in Computer Application (BCA)");
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student);
    setStudentName(student.name);
    setStudentEmail(student.email);
    setStudentCourse(student.course);
    setShowStudentForm(true);
  };

  const handleDeleteStudent = (id: string, name: string) => {
    setDeleteConfirmation({ id, name, type: "student" });
  };

  // Exam Actions
  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) {
      alert("Please enter exam header.");
      return;
    }

    if (editingExam) {
      const updated = exams.map((ex) => 
        ex.id === editingExam.id 
          ? { ...ex, name: examName, duration: Number(examDuration), passingMarks: Number(examPassingMarks) }
          : ex
      );
      onUpdateExams(updated);
      logEvent(`Admin modified examination properties: ${examName}`, "Admin", "info");
    } else {
      const newExam: Exam = {
        id: "EXM-" + generateId(),
        name: examName,
        date: new Date().toISOString().split('T')[0],
        duration: Number(examDuration),
        totalMarks: 0, // dynamic
        passingMarks: Number(examPassingMarks),
        questionCount: 0
      };
      onUpdateExams([...exams, newExam]);
      if (!selectedExamId) setSelectedExamId(newExam.id);
      logEvent(`Admin constructed new examination schedule: ${examName}`, "Admin", "success");
    }

    setShowExamForm(false);
    setEditingExam(null);
    setExamName("");
    setExamDuration(15);
    setExamPassingMarks(12);
  };

  const handleEditExam = (exam: Exam) => {
    setEditingExam(exam);
    setExamName(exam.name);
    setExamDuration(exam.duration);
    setExamPassingMarks(exam.passingMarks);
    setShowExamForm(true);
  };

  const handleDeleteExam = (id: string, name: string) => {
    setDeleteConfirmation({ id, name, type: "exam" });
  };

  // Question Actions
  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() || !qOptA.trim() || !qOptB.trim()) {
      alert("Please fill in question prompt and at least option A & B.");
      return;
    }

    const optsArray = [qOptA.trim(), qOptB.trim(), qOptC.trim() || "N/A", qOptD.trim() || "N/A"];
    const verifiedCorrectString = (
      correctAnswer === "A" ? qOptA 
      : correctAnswer === "B" ? qOptB 
      : correctAnswer === "C" ? qOptC 
      : qOptD
    ).trim();

    if (editingQuestion) {
      const updated = questions.map((q) => 
        q.id === editingQuestion.id 
          ? { 
              ...q, 
              questionText, 
              options: optsArray, 
              correctAnswer: verifiedCorrectString, 
              marks: Number(questionMarks) 
            }
          : q
      );
      onUpdateQuestions(updated);
      logEvent(`Admin updated question text in exam: ${editingQuestion.examId}`, "Admin", "info");
    } else {
      const newQuestion: Question = {
        id: "Q-" + generateId(),
        examId: selectedExamId,
        questionText,
        options: optsArray,
        correctAnswer: verifiedCorrectString,
        marks: Number(questionMarks)
      };
      onUpdateQuestions([...questions, newQuestion]);
      logEvent(`Admin registered new question into exam: ${selectedExamId}`, "Admin", "success");
    }

    // Refresh exam markers
    updateExamAggregates();

    setShowQuestionForm(false);
    setEditingQuestion(null);
    setQuestionText("");
    setQOptA("");
    setQOptB("");
    setQOptC("");
    setQOptD("");
    setCorrectAnswer("A");
    setQuestionMarks(5);
  };

  const handleEditQuestion = (q: Question) => {
    setEditingQuestion(q);
    setQuestionText(q.questionText);
    setQOptA(q.options[0] || "");
    setQOptB(q.options[1] || "");
    setQOptC(q.options[2] || "");
    setQOptD(q.options[3] || "");
    
    // figure out which slot it matches
    if (q.correctAnswer === q.options[0]) setCorrectAnswer("A");
    else if (q.correctAnswer === q.options[1]) setCorrectAnswer("B");
    else if (q.correctAnswer === q.options[2]) setCorrectAnswer("C");
    else setCorrectAnswer("D");

    setQuestionMarks(q.marks);
    setShowQuestionForm(true);
  };

  const handleDeleteQuestion = (qId: string) => {
    setDeleteConfirmation({ id: qId, name: `Question ID: ${qId}`, type: "question" });
  };

  const executeDelete = () => {
    if (!deleteConfirmation) return;
    const { id, name, type } = deleteConfirmation;
    if (type === "student") {
      onUpdateStudents(students.filter((s) => s.id !== id));
      logEvent(`Admin deleted student record: ${name} (${id})`, "Admin", "warning");
    } else if (type === "exam") {
      onUpdateExams(exams.filter((e) => e.id !== id));
      onUpdateQuestions(questions.filter((q) => q.examId !== id));
      logEvent(`Admin removed exam and its question pool: ${name}`, "Admin", "warning");
    } else if (type === "question") {
      const remaining = questions.filter((q) => q.id !== id);
      onUpdateQuestions(remaining);
      logEvent(`Admin deleted question ${id}`, "Admin", "warning");
      setTimeout(() => updateExamAggregates(), 100);
    }
    setDeleteConfirmation(null);
  };

  const updateExamAggregates = () => {
    const updatedExams = exams.map((ex) => {
      const examQuestions = questions.filter((q) => q.examId === ex.id);
      const totalMarks = examQuestions.reduce((acc, q) => acc + q.marks, 0);
      return {
        ...ex,
        questionCount: examQuestions.length,
        totalMarks: totalMarks || 0
      };
    });
    onUpdateExams(updatedExams);
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full min-h-[85vh] bg-slate-50 text-slate-800 font-sans border-t border-slate-200">
      
      {/* SIDEBAR NAVIGATION (GEOMETRIC BALANCE ACTIVE SLATE NAV) */}
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col shrink-0 border-r border-slate-950">
        <div className="p-6 space-y-8 flex-1">
          
          {/* Admin Identity header */}
          <div className="pb-3 border-b border-slate-800 space-y-1">
            <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest block">Chief Examiner Portal</span>
            <h3 className="font-bold text-sm tracking-tight text-white">{currentAdmin.name}</h3>
            <span className="text-[9px] font-mono text-slate-400 block">{currentAdmin.email}</span>
          </div>

          <div>
            <h4 className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] mb-4">
              Control Center Layers
            </h4>
            
            <nav className="space-y-1">
              <button
                onClick={() => { setActiveTab("students"); setSelectedResultDetails(null); }}
                className={`w-full flex items-center justify-between text-left text-xs font-bold uppercase py-2.5 px-3 rounded-sm transition tracking-wider ${
                  activeTab === "students" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4 shrink-0" />
                  <span>Student Rosters</span>
                </span>
                <span className="text-[10px] bg-slate-950/60 text-indigo-300 font-mono px-1.5 py-0.2 rounded">
                  {students.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab("exams"); setSelectedResultDetails(null); }}
                className={`w-full flex items-center justify-between text-left text-xs font-bold uppercase py-2.5 px-3 rounded-sm transition tracking-wider ${
                  activeTab === "exams" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span>Examinations</span>
                </span>
                <span className="text-[10px] bg-slate-950/60 text-indigo-300 font-mono px-1.5 py-0.2 rounded">
                  {exams.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab("questions"); setSelectedResultDetails(null); }}
                className={`w-full flex items-center justify-between text-left text-xs font-bold uppercase py-2.5 px-3 rounded-sm transition tracking-wider ${
                  activeTab === "questions" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0" />
                  <span>Question Pools</span>
                </span>
                <span className="text-[10px] bg-slate-950/60 text-indigo-300 font-mono px-1.5 py-0.2 rounded">
                  {questions.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab("results"); setSelectedResultDetails(null); }}
                className={`w-full flex items-center justify-between text-left text-xs font-bold uppercase py-2.5 px-3 rounded-sm transition tracking-wider ${
                  activeTab === "results" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Activity className="h-4 w-4 shrink-0" />
                  <span>Grading Logs</span>
                </span>
                <span className="text-[10px] bg-slate-950/60 text-indigo-300 font-mono px-1.5 py-0.2 rounded">
                  {results.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab("logs"); setSelectedResultDetails(null); }}
                className={`w-full flex items-center justify-between text-left text-xs font-bold uppercase py-2.5 px-3 rounded-sm transition tracking-wider ${
                  activeTab === "logs" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 shrink-0" />
                  <span>System Terminals</span>
                </span>
                <span className="text-[10px] bg-slate-950/60 text-emerald-400 font-mono px-1.5 py-0.2 rounded">
                  {logs.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab("architecture"); setSelectedResultDetails(null); }}
                className={`w-full flex items-center justify-between text-left text-xs font-bold uppercase py-2.5 px-3 rounded-sm transition tracking-wider ${
                  activeTab === "architecture" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Code className="h-4 w-4 shrink-0" />
                  <span>Architecture Map</span>
                </span>
              </button>
            </nav>
          </div>

          <div>
            <h4 className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] mb-4">
              Infrastructure Metrics
            </h4>
            <div className="space-y-2.5 text-xs text-slate-350">
              <div className="flex items-center gap-2.5">
                <div className="w-1.5 h-3.5 bg-emerald-400"></div>
                <span className="font-semibold text-slate-300">Server Side PHP: Active</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-1.5 h-3.5 bg-indigo-400"></div>
                <span className="font-semibold text-slate-300">MySQL DB: Connected</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-1.5 h-3.5 bg-amber-400"></div>
                <span className="font-semibold text-slate-300">Proctoring Guard: Standard</span>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 bg-red-950/40 hover:bg-red-900/60 border border-red-900/40 text-red-200 text-xs font-bold uppercase py-2 px-3 rounded-sm transition tracking-wider cursor-pointer font-sans"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Log Out Supervisor</span>
            </button>
          </div>

        </div>

        {/* Footer info lock */}
        <div className="p-4 bg-slate-950 text-[10px] font-mono text-slate-500 border-t border-slate-900">
          <div className="flex items-center justify-between mb-1.5">
            <span>DATABASE ENCRYPTION</span>
            <span className="text-emerald-400 font-bold">SSL_ON</span>
          </div>
          <div className="w-full bg-slate-850 h-1 rounded-sm overflow-hidden">
            <div className="bg-indigo-500 h-full w-[100%]"></div>
          </div>
        </div>
      </aside>

      {/* DETAILED CONTENT AREA REPRESENTED BY GRID BLOCK TILES */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6">
        
        {/* TAB 1: STUDENT ROSTER */}
        {activeTab === "students" && (
          <div className="space-y-6 animate-fadeIn">
            {/* Header / Actions bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
                  Student Record Management Directory
                </h2>
                <p className="text-xs text-slate-500">
                  Register, configure, and inspect student credential profiles enrolled in the system.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Query Student Roster..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="bg-white border border-slate-200 px-3 py-1.5 rounded-sm text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 w-44 font-medium"
                />

                <button
                  onClick={() => {
                    setEditingStudent(null);
                    setStudentName("");
                    setStudentEmail("");
                    setStudentCourse("Bachelors in Computer Application (BCA)");
                    setShowStudentForm(true);
                  }}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase py-2 px-3 rounded-sm tracking-widest inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add New Student</span>
                </button>
              </div>
            </div>

            {/* Registration Form Dropdown */}
            {showStudentForm && (
              <form 
                onSubmit={handleSaveStudent}
                className="bg-white border-l-4 border-indigo-600 border border-slate-200 p-6 rounded-sm space-y-4 max-w-2xl shadow-sm"
              >
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest pb-1 border-b border-slate-100">
                  {editingStudent ? "Modify Student Registration Record" : "Input Student Profile"}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Full Legal Name</label>
                    <input
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g. Nitin Kumar"
                      className="w-full bg-slate-55 border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Institutional Email</label>
                    <input
                      type="email"
                      required
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      placeholder="e.g. nitin.kumar@adc.edu"
                      className="w-full bg-slate-55 border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Academic Enrollment Course</label>
                    <select
                      value={studentCourse}
                      onChange={(e) => setStudentCourse(e.target.value)}
                      className="w-full bg-white border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option>Bachelors in Computer Application (BCA)</option>
                      <option>Masters in Computer Application (MCA)</option>
                      <option>B.Sc. Computer Science (Honors)</option>
                      <option>B.Tech Information Technology</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowStudentForm(false)}
                    className="px-3 py-1.5 border border-slate-250 text-slate-550 text-xs font-bold uppercase tracking-widest hover:bg-slate-50 rounded-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-widest rounded-sm cursor-pointer transition"
                  >
                    Save Record
                  </button>
                </div>
              </form>
            )}

            {/* Students roster table */}
            <div className="bg-white border border-slate-200 rounded-sm overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-400 font-mono uppercase tracking-widest text-[9px] border-b border-slate-200">
                    <th className="py-3 px-4 font-bold">Student Identification</th>
                    <th className="py-3 px-4 font-bold">Academic Course Enrolled</th>
                    <th className="py-3 px-4 font-bold">Authentication Email</th>
                    <th className="py-3 px-4 font-bold text-center">Registration Date</th>
                    <th className="py-3 px-4 font-bold text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students
                    .filter((s) => s.name.toLowerCase().includes(studentSearch.toLowerCase()) || s.id.toLowerCase().includes(studentSearch.toLowerCase()))
                    .map((stu) => (
                      <tr key={stu.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 md:py-3.5 px-4 font-semibold text-slate-800">
                          <div className="font-sans font-bold">{stu.name}</div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">{stu.id}</div>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-600">
                          {stu.course}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500">
                          {stu.email}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-slate-500">
                          {stu.registrationDate}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleEditStudent(stu)}
                              className="p-1 px-1.5 rounded-sm border border-slate-200 text-slate-600 hover:border-indigo-400 hover:text-indigo-600 transition cursor-pointer inline-flex items-center gap-1 text-[10px] font-bold uppercase"
                            >
                              <Edit2 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteStudent(stu.id, stu.name)}
                              className="p-1 px-1.5 rounded-sm border border-slate-200 text-slate-400 hover:border-red-400 hover:text-red-600 transition cursor-pointer inline-flex items-center gap-1 text-[10px] font-bold uppercase"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: EXAMS */}
        {activeTab === "exams" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
                  Active Examination Schedules & Curriculums
                </h2>
                <p className="text-xs text-slate-500">
                  Add, configure, and inspect exam rules (test durations and automated scale passing scores).
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingExam(null);
                  setExamName("");
                  setExamDuration(10);
                  setExamPassingMarks(10);
                  setShowExamForm(true);
                }}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase py-2 px-3 rounded-sm tracking-widest inline-flex items-center gap-1 cursor-pointer transition-colors"
                id="add-exam-schedule-btn"
              >
                <Plus className="h-4 w-4" />
                <span>Schedule New Exam</span>
              </button>
            </div>

            {/* Exam Form */}
            {showExamForm && (
              <form 
                onSubmit={handleSaveExam}
                className="bg-white border-l-4 border-indigo-600 border border-slate-200 p-6 rounded-sm space-y-4 max-w-2xl shadow-sm animate-slideDown"
              >
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest pb-1 border-b border-slate-100">
                  {editingExam ? "Edit Scheduled Examination Configuration" : "Schedule New Examination"}
                </h3>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Exam Identity Header</label>
                    <input
                      type="text"
                      required
                      value={examName}
                      onChange={(e) => setExamName(e.target.value)}
                      placeholder="e.g. BCA-301: Computer Organization"
                      className="w-full bg-slate-55 border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Duration limit (Minutes)</label>
                      <input
                        type="number"
                        min={1}
                        max={180}
                        required
                        value={examDuration}
                        onChange={(e) => setExamDuration(Number(e.target.value))}
                        className="w-full bg-slate-55 border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Passing Threshold Score</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={examPassingMarks}
                        onChange={(e) => setExamPassingMarks(Number(e.target.value))}
                        className="w-full bg-slate-55 border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowExamForm(false)}
                    className="px-3 py-1.5 border border-slate-255 text-slate-550 text-xs font-bold uppercase tracking-widest hover:bg-slate-50 rounded-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-widest rounded-sm cursor-pointer transition"
                  >
                    Commit Schedule
                  </button>
                </div>
              </form>
            )}

            {/* Exams list cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {exams.map((ex) => {
                const exQuestions = questions.filter((q) => q.examId === ex.id);

                return (
                  <div key={ex.id} className="bg-white border border-slate-200 p-5 rounded-sm flex flex-col justify-between gap-4 shadow-sm relative overflow-hidden">
                    {/* Corner layer decoration code */}
                    <div className="absolute right-0 top-0 bg-slate-150 text-[9px] font-mono font-bold py-1 px-2.5 text-slate-500 border-l border-b border-slate-200 uppercase">
                      ID: {ex.id}
                    </div>

                    <div className="space-y-2">
                      <div className="text-[10px] text-indigo-600 font-mono uppercase tracking-widest font-bold pt-1.5 block">
                        Schedule Date: {ex.date}
                      </div>

                      <h4 className="font-bold text-slate-900 tracking-tight text-sm pr-12 line-clamp-2">
                        {ex.name}
                      </h4>

                      <div className="grid grid-cols-3 gap-2 pt-2">
                        <div className="bg-slate-50 p-2.5 border-l-2 border-indigo-500 text-center">
                          <span className="text-[9px] text-slate-400 block uppercase font-bold">Duration</span>
                          <span className="font-mono text-xs font-bold text-slate-750">{ex.duration}m</span>
                        </div>
                        <div className="bg-slate-50 p-2.5 border-l-2 border-emerald-400 text-center">
                          <span className="text-[9px] text-slate-400 block uppercase font-bold">Passing</span>
                          <span className="font-mono text-xs font-bold text-slate-750">{ex.passingMarks} M</span>
                        </div>
                        <div className="bg-slate-50 p-2.5 border-l-2 border-amber-400 text-center">
                          <span className="text-[9px] text-slate-400 block uppercase font-bold">Questions</span>
                          <span className="font-mono text-xs font-bold text-slate-750">{exQuestions.length}</span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-400 font-medium">Total weightage: {exQuestions.reduce((acc, q) => acc + q.marks, 0)} Marks</span>
                      
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          onClick={() => handleEditExam(ex)}
                          className="px-2.5 py-1 text-[10px] font-bold uppercase border border-slate-200 text-slate-600 hover:border-indigo-400 hover:text-indigo-600 rounded-sm cursor-pointer"
                        >
                          Rules
                        </button>
                        <button
                          onClick={() => handleDeleteExam(ex.id, ex.name)}
                          className="px-2.5 py-1 text-[10px] font-bold uppercase border border-slate-200 text-slate-400 hover:border-red-400 hover:text-red-500 rounded-sm cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: QUESTIONS BANK */}
        {activeTab === "questions" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
                  Central Question Bank & Quiz Pools
                </h2>
                <p className="text-xs text-slate-500">
                  Construct questions, design multi-choice options, set marks, and establish grading answers keys.
                </p>
              </div>

              {exams.length > 0 && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] font-bold uppercase text-slate-500 shrink-0 font-mono">Current Exam:</span>
                    <select
                      value={selectedExamId}
                      onChange={(e) => setSelectedExamId(e.target.value)}
                      className="bg-white border border-slate-200 px-3 py-1.5 rounded-sm text-xs font-semibold focus:outline-none w-52 text-indigo-800"
                    >
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>{ex.name}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() => {
                      setEditingQuestion(null);
                      setQuestionText("");
                      setQOptA("");
                      setQOptB("");
                      setQOptC("");
                      setQOptD("");
                      setCorrectAnswer("A");
                      setQuestionMarks(5);
                      setShowQuestionForm(true);
                    }}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase py-2 px-3 rounded-sm tracking-widest inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="h-4.5 w-4.5" />
                    <span>Insert Question</span>
                  </button>
                </div>
              )}
            </div>

            {/* Question Entry Form */}
            {showQuestionForm && (
              <form 
                onSubmit={handleSaveQuestion}
                className="bg-white border-l-4 border-indigo-600 border border-slate-200 p-6 rounded-sm space-y-4 max-w-3xl shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-bold text-indigo-850 uppercase tracking-widest">
                    {editingQuestion ? "Modify Question Text & Keys" : "Append New Question to Bank"}
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500 uppercase bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                    Host Exam: {exams.find((e) => e.id === selectedExamId)?.name}
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Question Text Prompt</label>
                    <textarea
                      required
                      rows={3}
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      placeholder="e.g. In relational databases, what does a transaction's consistency property promise?"
                      className="w-full bg-slate-55 border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1 bg-slate-50/50 p-2.5 rounded-sm border border-slate-200/50">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Option A</span>
                      <input
                        type="text"
                        required
                        value={qOptA}
                        onChange={(e) => setQOptA(e.target.value)}
                        placeholder="Option body text"
                        className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-sm text-xs font-medium"
                      />
                    </div>

                    <div className="space-y-1 bg-slate-50/50 p-2.5 rounded-sm border border-slate-200/50">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Option B</span>
                      <input
                        type="text"
                        required
                        value={qOptB}
                        onChange={(e) => setQOptB(e.target.value)}
                        placeholder="Option body text"
                        className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-sm text-xs font-medium"
                      />
                    </div>

                    <div className="space-y-1 bg-slate-50/50 p-2.5 rounded-sm border border-slate-200/50">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Option C</span>
                      <input
                        type="text"
                        value={qOptC}
                        onChange={(e) => setQOptC(e.target.value)}
                        placeholder="Option body text (optional)"
                        className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-sm text-xs font-medium"
                      />
                    </div>

                    <div className="space-y-1 bg-slate-50/50 p-2.5 rounded-sm border border-slate-200/50">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Option D</span>
                      <input
                        type="text"
                        value={qOptD}
                        onChange={(e) => setQOptD(e.target.value)}
                        placeholder="Option body text (optional)"
                        className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-sm text-xs font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Set Correct Answer</label>
                      <select
                        value={correctAnswer}
                        onChange={(e) => setCorrectAnswer(e.target.value)}
                        className="w-full bg-white border border-slate-200 px-3 py-2 rounded-sm text-xs font-semibold focus:outline-none"
                      >
                        <option value="A">Option A</option>
                        <option value="B">Option B</option>
                        <option value="C">Option C</option>
                        <option value="D">Option D</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Assigned Marks Value</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        required
                        value={questionMarks}
                        onChange={(e) => setQuestionMarks(Number(e.target.value))}
                        className="w-full bg-white border border-slate-200 px-3 py-2 rounded-sm text-xs font-medium focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowQuestionForm(false)}
                    className="px-3 py-1.5 border border-slate-244 text-slate-550 text-xs font-bold uppercase tracking-widest hover:bg-slate-55 rounded-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-widest rounded-sm cursor-pointer transition"
                  >
                    Save Question
                  </button>
                </div>
              </form>
            )}

            {/* Questions Bank details */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-slate-400 border-b border-slate-200 pb-2 flex items-center justify-between">
                <span>Stored Question Bank Items ({questions.filter((q) => q.examId === selectedExamId).length})</span>
                <span className="font-mono text-[10px] font-semibold text-indigo-600">Select Exam above to swap pools</span>
              </h3>

              {questions.filter((q) => q.examId === selectedExamId).length === 0 ? (
                <div className="bg-white border border-slate-200 p-8 rounded-sm text-center text-slate-400 font-medium text-xs">
                  No questions currently scheduled for this examination. Click "Insert Question" to begin.
                </div>
              ) : (
                <div className="space-y-4">
                  {questions
                    .filter((q) => q.examId === selectedExamId)
                    .map((q, qIndex) => (
                      <div key={q.id} className="bg-white border border-slate-200 p-5 rounded-sm space-y-3.5 shadow-sm relative">
                        <div className="flex items-start justify-between gap-4">
                          <span className="font-bold text-slate-900 leading-relaxed text-sm">
                            Q{qIndex + 1}. {q.questionText}
                          </span>
                          <span className="text-[10px] font-bold font-mono text-indigo-750 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded shrink-0 uppercase select-none">
                            {q.marks} Marks
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {q.options.map((opt, oIdx) => {
                            const optCode = ["A", "B", "C", "D"][oIdx];
                            const isCorrect = q.correctAnswer === opt;

                            return (
                              <div 
                                key={oIdx} 
                                className={`p-2.5 rounded-sm border flex items-center justify-between ${
                                  isCorrect 
                                    ? "bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold" 
                                    : "bg-slate-50 border-slate-100 text-slate-500"
                                }`}
                              >
                                <span className="flex items-center gap-1.5">
                                  <span className="font-bold opacity-60">({optCode})</span>
                                  <span>{opt}</span>
                                </span>
                                {isCorrect && (
                                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.2 rounded uppercase font-bold text-[8px] tracking-wider select-none font-mono">
                                    KEY MATCH
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-[10px]">
                          <span className="font-mono text-slate-400">ID: {q.id}</span>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEditQuestion(q)}
                              className="text-indigo-600 hover:text-indigo-800 hover:underline inline-flex items-center gap-1 font-bold uppercase text-[9px] tracking-wider cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              <span>Update</span>
                            </button>
                            <button
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="text-red-500 hover:text-red-700 hover:underline inline-flex items-center gap-1 font-bold uppercase text-[9px] tracking-wider cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: GRADING RESULTS & PROCTORING */}
        {activeTab === "results" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
                Examination Performance Logs & Proctor audits
              </h2>
              <p className="text-xs text-slate-500">
                Oversee student attempt records, check aggregate scores, and view registered proctor focus violations.
              </p>
            </div>

            {/* Results Roster and Warnings Audit */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left 2 Cols: Table list of attempts */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-sm overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-400 font-mono uppercase tracking-widest text-[9px] border-b border-slate-200">
                      <th className="py-3 px-4 font-bold">Student Name</th>
                      <th className="py-3 px-4 font-bold">Exam Session</th>
                      <th className="py-3 px-4 font-bold text-center">Score Result</th>
                      <th className="py-3 px-4 font-bold text-center">Proctor Warnings</th>
                      <th className="py-3 px-3 font-bold text-center">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {results.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 px-4 text-center text-slate-400 font-medium">
                          No attempt results logged in the centralized repository.
                        </td>
                      </tr>
                    ) : (
                      results.map((res) => {
                        const isPass = res.status === "Pass";

                        return (
                          <tr 
                            key={res.id} 
                            onClick={() => setSelectedResultDetails(res)}
                            className={`transition hover:bg-indigo-50/20 cursor-pointer ${
                              selectedResultDetails?.id === res.id ? "bg-indigo-50/40" : ""
                            }`}
                          >
                            <td className="py-3.5 px-4 font-bold text-slate-800">
                              <span>{res.studentName}</span>
                              <span className="text-[9.5px] block font-mono text-slate-400 mt-0.5">{res.studentId}</span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 font-sans leading-tight">
                              <span>{res.examName}</span>
                              <span className="text-[9px] block text-slate-400 font-mono mt-0.5">{res.attemptDate} • Duration: {Math.round(res.durationTaken / 60)} mins</span>
                            </td>
                            <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800">
                              {res.score} / {res.totalScore}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className={`inline-flex items-center gap-1 font-mono text-xs px-2 py-0.5 rounded-sm font-semibold border ${
                                res.tabFocusViolations > 0 
                                  ? "bg-red-50 text-red-700 border-red-100" 
                                  : "bg-emerald-50 text-emerald-700 border-emerald-100"
                              }`}>
                                {res.tabFocusViolations} Warning(s)
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-center">
                              <span className={`font-bold inline-flex items-center gap-1 uppercase tracking-wider text-[10px] ${
                                isPass ? "text-emerald-600" : "text-rose-600"
                              }`}>
                                {isPass ? <CheckCircle className="h-3.5 w-3.5 shrink-0" /> : <XCircle className="h-3.5 w-3.5 shrink-0" />}
                                <span>{res.status}</span>
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Right Col: Details view for the selected record */}
              <div className="lg:col-span-1 bg-white border border-slate-200 rounded-sm p-5 space-y-4 shadow-sm h-fit">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-indigo-100 pb-2">
                  Session Response Review
                </h3>

                {!selectedResultDetails ? (
                  <div className="text-center py-10 space-y-2 text-slate-450 text-xs">
                    <Database className="h-8 w-8 text-slate-200 mx-auto" />
                    <p>Select any student record row on the left to inspect active exam responses & proctor audits.</p>
                  </div>
                ) : (
                  <div className="space-y-4 animate-slideUp">
                    <div className="space-y-1 mt-1 text-xs">
                      <span className="text-[10px] text-slate-400 uppercase block block font-mono">Attempt ID</span>
                      <strong className="text-slate-800 font-serif block text-sm">{selectedResultDetails.id}</strong>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-sm text-xs space-y-3">
                      <div>
                        <span className="text-slate-400 font-mono text-[9px] uppercase block">Assigned Marks Ratio</span>
                        <strong className="text-slate-800 text-sm font-bold block">{selectedResultDetails.score} / {selectedResultDetails.totalScore} ({Math.round((selectedResultDetails.score / selectedResultDetails.totalScore)*100)}%)</strong>
                      </div>

                      <div>
                        <span className="text-slate-400 font-mono text-[9px] uppercase block">Browser/Window blur violations</span>
                        <strong className={`text-xs font-bold block ${
                          selectedResultDetails.tabFocusViolations > 0 ? "text-red-600" : "text-emerald-600"
                        }`}>
                          {selectedResultDetails.tabFocusViolations > 0 ? "⚠️" : "✓" } {selectedResultDetails.tabFocusViolations} Tab Blur Events Caught
                        </strong>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] text-slate-400 uppercase font-mono block">Candidate Responses:</span>
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {questions
                          .filter((q) => q.examId === selectedResultDetails.examId)
                          .map((q, idx) => {
                            const choice = selectedResultDetails.answers[q.id];
                            const correct = !!(choice && q.correctAnswer && choice.trim() === q.correctAnswer.trim());

                            return (
                              <div key={idx} className="border border-slate-150 rounded bg-slate-50/20 p-2.5 text-[11px] font-medium text-slate-700">
                                <div className="flex items-center justify-between gap-1 mb-1 font-semibold text-slate-800 text-xs">
                                  <span>Question {idx + 1}</span>
                                  {correct ? (
                                    <span className="text-emerald-600">✓ Correct (+{q.marks})</span>
                                  ) : (
                                    <span className="text-rose-600">✗ Incorrect (0)</span>
                                  )}
                                </div>
                                <div className="text-slate-550 leading-snug font-sans mb-1.5">{q.questionText}</div>
                                <div className="text-[10px], font-mono">
                                  <span>Choice: </span>
                                  <strong className={correct ? "text-emerald-700" : "text-rose-700"}>{choice || "N/A"}</strong>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* TAB 5: SYSTEM TERMINAL LOGS */}
        {activeTab === "logs" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
                Centralized System Audits & Operations Terminal
              </h2>
              <p className="text-xs text-slate-500">
                Log analysis on user sessions, examination commits, and security telemetry blocks.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-900 rounded-sm p-5 shadow-inner">
              {/* Header simulator */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4 text-[10px] font-mono text-slate-450 uppercase tracking-widest font-bold">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block animate-pulse"></span>
                  <span>ADC-SYS-TERMINAL v7.0G_OFFLINE</span>
                </span>
                <span>Active: MSQL_LINK // PHP_SERVICE 200_OK</span>
              </div>

              {/* Logs area */}
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1 text-xs font-mono">
                {logs.map((log) => {
                  let badgeColor = "bg-slate-900 text-slate-300";
                  if (log.role === "Proctor") badgeColor = "bg-rose-950/80 text-rose-400 border border-red-900/60";
                  else if (log.role === "Admin") badgeColor = "bg-indigo-950/80 text-indigo-400 border border-indigo-900/60";
                  else if (log.role === "Student") badgeColor = "bg-yellow-950/50 text-amber-400 border border-amber-900/50";

                  let txtColor = "text-slate-300";
                  if (log.level === "error") txtColor = "text-red-400 font-semibold";
                  else if (log.level === "warning") txtColor = "text-amber-300";
                  else if (log.level === "success") txtColor = "text-emerald-400";

                  return (
                    <div key={log.id} className="flex flex-col sm:flex-row sm:items-start gap-2 py-1.5 border-b border-slate-900/40 leading-relaxed">
                      <span className="text-[10px] text-slate-500 shrink-0 font-bold tracking-wider">[{log.time}]</span>
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded shrink-0 ${badgeColor}`}>
                        {log.role}
                      </span>
                      <span className={txtColor}>{log.event}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: ARCHITECTURE DIAGRAM MAP */}
        {activeTab === "architecture" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
                3-Tier Structural Architecture & Data Flow Diagram (DFD)
              </h2>
              <p className="text-xs text-slate-500">
                System specification reference maps mapping the PHP controller operations, MySQL schema rules, and presentation models.
              </p>
            </div>

            {/* DFD Level 0 Context model / technical details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Box 1: Visual system flow mock */}
              <div className="bg-white border border-slate-200 p-6 flex flex-col relative overflow-hidden" id="architecture-diagram-section">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Logic Flow & Connectivity</h3>
                <div className="flex-1 flex items-center justify-center p-2 min-h-[220px]">
                  <div className="relative w-full h-full flex flex-col sm:flex-row items-center justify-center gap-3">
                     
                     {/* Client browser */}
                     <div className="w-24 h-24 border border-slate-200 rounded p-2 text-center bg-slate-50 flex flex-col items-center justify-center gap-1 z-10 shrink-0">
                        <div className="w-8 h-1 bg-indigo-600 rounded"></div>
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block font-mono">CLIENT_BROWSER</span>
                        <span className="text-[8px] text-indigo-600 font-mono">React v19 SPA</span>
                     </div>

                     {/* Direction lines */}
                     <div className="h-6 sm:h-1 w-1 sm:w-16 border-t border-dashed border-slate-400 shrink-0"></div>

                     {/* Server Router PHP */}
                     <div className="w-28 h-28 bg-slate-900 text-white border border-slate-950 p-2 rounded text-center flex flex-col items-center justify-center gap-1.5 z-10 shrink-0">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">APPLICATION_L2</span>
                        <div className="w-6 h-6 border rotate-45 border-indigo-400 flex items-center justify-center text-[10px] font-mono">PHP</div>
                        <span className="text-[8px] text-slate-400 font-mono block">mysqli_connect()</span>
                     </div>

                     {/* Direction lines */}
                     <div className="h-6 sm:h-1 w-1 sm:w-16 border-t border-dashed border-slate-400 shrink-0"></div>

                     {/* MySQL DB */}
                     <div className="w-24 h-24 border border-slate-200 rounded p-2 text-center bg-slate-50 flex flex-col items-center justify-center gap-1 z-10 shrink-0">
                        <Database className="h-6 w-6 text-slate-400" />
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block font-mono">MYSQL_STORAGE</span>
                        <span className="text-[8px] text-emerald-600 font-mono">InnoDB Tables</span>
                     </div>

                  </div>
                </div>
                <div className="absolute bottom-0 right-0 p-4">
                  <span className="text-[32px] font-bold text-slate-100 select-none leading-none uppercase">DFD_Level_01</span>
                </div>
              </div>

              {/* Box 2: Tech stack elements list */}
              <div className="bg-white border border-slate-200 p-6 flex flex-col">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Database Schema Specification</h3>
                
                <div className="space-y-3 text-xs flex-1">
                  <div className="p-3 bg-slate-50 border-l-4 border-indigo-500">
                    <p className="text-[9px] text-slate-400 uppercase font-bold mb-0.5">Admin Table Description</p>
                    <p className="font-mono text-slate-800 font-semibold tracking-wide">Admin_ID (PK) | Name | Email | Password</p>
                  </div>
                  <div className="p-3 bg-slate-50 border-l-4 border-slate-350">
                    <p className="text-[9px] text-slate-400 uppercase font-bold mb-0.5">Student Table Description</p>
                    <p className="font-mono text-slate-800 font-semibold tracking-wide">Student_ID (PK) | Name | Email | Course</p>
                  </div>
                  <div className="p-3 bg-slate-50 border-l-4 border-emerald-500">
                    <p className="text-[9px] text-slate-400 uppercase font-bold mb-0.5">Examination Entity Definition</p>
                    <p className="font-mono text-slate-800 font-semibold tracking-wide">Exam_ID (PK) | Exam_Name | Date | Duration</p>
                  </div>
                  <div className="p-3 bg-slate-50 border-l-4 border-amber-500">
                    <p className="text-[9px] text-slate-400 uppercase font-bold mb-0.5">Questions & Results Relations</p>
                    <p className="font-mono text-slate-800 font-semibold tracking-wide">Result_ID (PK) | Student_ID (FK) | Exam_ID (FK) | Score</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* CUSTOM DELETE CONFIRMATION MODAL BYPASSING IFRAME LIMITATIONS */}
      {deleteConfirmation && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 max-w-md w-full p-6 shadow-xl rounded-sm flex flex-col space-y-4">
            <div className="flex items-start gap-3">
              <div className="bg-red-50 p-2 text-red-600 rounded-sm shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-955 uppercase tracking-wider font-sans">
                  Confirm Permanent Removal
                </h4>
                <p className="text-xs text-slate-500 font-medium">
                  Are you absolutely certain you want to delete this {deleteConfirmation.type}?
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border-l-2 border-slate-300 font-mono text-xs text-slate-700 rounded-sm">
              <span className="font-bold text-[10px] text-slate-400 block mb-0.5 uppercase">Target Reference</span>
              <span className="break-all">{deleteConfirmation.name}</span>
            </div>

            {deleteConfirmation.type === "exam" && (
              <p className="text-[10px] text-red-600 font-bold uppercase tracking-wide">
                ⚠️ Warning: Deleting the exam will also remove all associated question pools.
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmation(null)}
                className="bg-slate-100 border border-slate-200 hover:bg-slate-205 text-slate-700 text-xs font-bold uppercase py-1.5 px-3 rounded-sm cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase py-1.5 px-3 rounded-sm cursor-pointer transition inline-flex items-center gap-1.5"
              >
                <Trash2 className="h-4 w-4" />
                <span>Confirm Elimination</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
