import { Admin, Student, Exam, Question, Result, SystemLog } from "../types";

// Dynamic ID Generation helper
export const generateId = () => Math.random().toString(36).substr(2, 9).toUpperCase();

// Pre-seeded Admin
const DEFAULT_ADMIN: Admin = {
  id: "ADM-99",
  name: "Ms. Sharqua Reyaz",
  email: "sharqua.reyaz@adc.edu",
};

// Pre-seeded Students
const DEFAULT_STUDENTS: Student[] = [
  {
    id: "STU-2311954050001",
    name: "Nitin Kumar",
    email: "nitin.bca23@adc.edu",
    course: "Bachelors in Computer Application (BCA)",
    registrationDate: "2025-08-15"
  },
  {
    id: "STU-2311954050002",
    name: "Ravi Malhotra",
    email: "ravi.malhotra@adc.edu",
    course: "Bachelors in Computer Application (BCA)",
    registrationDate: "2025-08-16"
  },
  {
    id: "STU-2311954050003",
    name: "Priya Sharma",
    email: "priya.sharma@adc.edu",
    course: "Bachelors in Computer Application (BCA)",
    registrationDate: "2025-08-18"
  }
];

// Pre-seeded Exams
const EXAM_1_ID = "EXM-DB-101";
const EXAM_2_ID = "EXM-WEB-102";
const EXAM_3_ID = "EXM-NET-103";

const DEFAULT_EXAMS: Exam[] = [
  {
    id: EXAM_1_ID,
    name: "BCA-301: Database Management Systems (DBMS)",
    date: "2026-06-20",
    duration: 10, // 10 minutes for testing convenience
    totalMarks: 20,
    passingMarks: 12,
    questionCount: 4,
  },
  {
    id: EXAM_2_ID,
    name: "BCA-302: Web Application Engineering",
    date: "2026-06-22",
    duration: 15,
    totalMarks: 20,
    passingMarks: 10,
    questionCount: 4,
  },
  {
    id: EXAM_3_ID,
    name: "BCA-303: Computer Networks & Security",
    date: "2026-06-25",
    duration: 12,
    totalMarks: 20,
    passingMarks: 12,
    questionCount: 4,
  }
];

// Pre-seeded Questions
const DEFAULT_QUESTIONS: Question[] = [
  // DBMS Questions
  {
    id: "Q1",
    examId: EXAM_1_ID,
    questionText: "Which normal form is specifically concerned with removing multi-valued dependencies?",
    options: ["First Normal Form (1NF)", "Second Normal Form (2NF)", "Third Normal Form (3NF)", "Fourth Normal Form (4NF)"],
    correctAnswer: "Fourth Normal Form (4NF)",
    marks: 5
  },
  {
    id: "Q2",
    examId: EXAM_1_ID,
    questionText: "What does the 'I' in ACID properties of a database transaction stand for?",
    options: ["Integrity", "Isolation", "Immutability", "Inconsistency"],
    correctAnswer: "Isolation",
    marks: 5
  },
  {
    id: "Q3",
    examId: EXAM_1_ID,
    questionText: "In SQL, which join returns all rows from the left table, and the matched rows from the right table?",
    options: ["INNER JOIN", "FULL OUTER JOIN", "LEFT JOIN", "RIGHT JOIN"],
    correctAnswer: "LEFT JOIN",
    marks: 5
  },
  {
    id: "Q4",
    examId: EXAM_1_ID,
    questionText: "Which of the following is NOT a NoSQL database category?",
    options: ["Document-oriented", "Relational-structured", "Key-value pair", "Wide-column store"],
    correctAnswer: "Relational-structured",
    marks: 5
  },

  // Web Engineering Questions
  {
    id: "Q5",
    examId: EXAM_2_ID,
    questionText: "Which HTTP status code represents 'Internal Server Error'?",
    options: ["400 Bad Request", "401 Unauthorized", "403 Forbidden", "500 Internal Server Error"],
    correctAnswer: "500 Internal Server Error",
    marks: 5
  },
  {
    id: "Q6",
    examId: EXAM_2_ID,
    questionText: "What does OWASP stand for in the context of web application security?",
    options: [
      "Open Web Application Security Project",
      "Official Web Alliance for System Protocols",
      "Object Web Access Security Portal",
      "Optimum Web Application Safeguard Policy"
    ],
    correctAnswer: "Open Web Application Security Project",
    marks: 5
  },
  {
    id: "Q7",
    examId: EXAM_2_ID,
    questionText: "Which CSS display property renders an element as a block-level flex container?",
    options: ["display: flex", "display: inline-flex", "display: block-flex", "display: grid"],
    correctAnswer: "display: flex",
    marks: 5
  },
  {
    id: "Q8",
    examId: EXAM_2_ID,
    questionText: "Which client-side security vulnerability allows attackers to inject malicious HTML scripts into web pages viewed by other users?",
    options: ["SQL Injection", "Cross-Site Scripting (XSS)", "Cross-Site Request Forgery (CSRF)", "Man-in-the-Middle (MitM)"],
    correctAnswer: "Cross-Site Scripting (XSS)",
    marks: 5
  },

  // Networks & Security Questions
  {
    id: "Q9",
    examId: EXAM_3_ID,
    questionText: "Which OSI model layer is responsible for routing packets across network boundaries?",
    options: ["Data Link Layer", "Network Layer", "Transport Layer", "Session Layer"],
    correctAnswer: "Network Layer",
    marks: 5
  },
  {
    id: "Q10",
    examId: EXAM_3_ID,
    questionText: "In cryptography, asymmetric encryption is also known by which name?",
    options: ["Symmetric key cryptography", "Public key cryptography", "Block cipher encryption", "Stream security cipher"],
    correctAnswer: "Public key cryptography",
    marks: 5
  },
  {
    id: "Q11",
    examId: EXAM_3_ID,
    questionText: "What protocol operates over TCP Port 443 by default?",
    options: ["HTTP", "HTTPS", "FTP", "SSH"],
    correctAnswer: "HTTPS",
    marks: 5
  },
  {
    id: "Q12",
    examId: EXAM_3_ID,
    questionText: "Which utility sends ICMP Echo Request packets to test host reachability over an IP network?",
    options: ["traceroute", "nslookup", "netstat", "ping"],
    correctAnswer: "ping",
    marks: 5
  }
];

// Pre-seeded Results
const DEFAULT_RESULTS: Result[] = [
  {
    id: "RST-001",
    studentId: "STU-2311954050002",
    studentName: "Ravi Malhotra",
    examId: EXAM_1_ID,
    examName: "BCA-301: Database Management Systems (DBMS)",
    score: 15,
    totalScore: 20,
    status: "Pass",
    attemptDate: "2026-06-16 14:32",
    durationTaken: 340,
    answers: {
      "Q1": "Fourth Normal Form (4NF)",
      "Q2": "Isolation",
      "Q3": "LEFT JOIN",
      "Q4": "Document-oriented" // Incorrect (Correct is Relational-structured)
    },
    tabFocusViolations: 0,
  },
  {
    id: "RST-002",
    studentId: "STU-2311954050003",
    studentName: "Priya Sharma",
    examId: EXAM_1_ID,
    examName: "BCA-301: Database Management Systems (DBMS)",
    score: 20,
    totalScore: 20,
    status: "Pass",
    attemptDate: "2026-06-16 16:11",
    durationTaken: 215,
    answers: {
      "Q1": "Fourth Normal Form (4NF)",
      "Q2": "Isolation",
      "Q3": "LEFT JOIN",
      "Q4": "Relational-structured"
    },
    tabFocusViolations: 0,
  },
  {
    id: "RST-003",
    studentId: "STU-2311954050001",
    studentName: "Nitin Kumar",
    examId: EXAM_2_ID,
    examName: "BCA-302: Web Application Engineering",
    score: 5,
    totalScore: 20,
    status: "Fail",
    attemptDate: "2026-06-17 10:05",
    durationTaken: 450,
    answers: {
      "Q5": "500 Internal Server Error",
      "Q6": "Official Web Alliance for System Protocols", // Incorrect
      "Q7": "display: inline-flex", // Incorrect
      "Q8": "SQL Injection" // Incorrect
    },
    tabFocusViolations: 3, // Received 3 tab-loss warnings during the exam
  }
];

// Pre-seeded Logs
const DEFAULT_LOGS: SystemLog[] = [
  {
    id: "LOG-01",
    event: "Online Examination System Initialized successfully",
    time: "2026-06-17 08:00",
    role: "System",
    level: "success"
  },
  {
    id: "LOG-02",
    event: "Database seeded with default study courses, student rosters, and question pools",
    time: "2026-06-17 08:05",
    role: "System",
    level: "info"
  },
  {
    id: "LOG-03",
    event: "Nitin Kumar (STU-2311954050001) registered for BCA department exams",
    time: "2026-06-17 09:20",
    role: "Student",
    level: "info"
  },
  {
    id: "LOG-04",
    event: "Student Nitin Kumar finished Web Application Engineering Exam - Grade: Fail",
    time: "2026-06-17 10:05",
    role: "Student",
    level: "warning"
  },
  {
    id: "LOG-05",
    event: "Proctor Alert: Nitin Kumar triggered tab switch / browser window blur during Web App Exam (3 violations logged)",
    time: "2026-06-17 09:55",
    role: "Proctor",
    level: "error"
  }
];

// Functions for LocalStorage retrieval and updates
export const getDatabase = () => {
  if (!localStorage.getItem("exam_system_initialized")) {
    localStorage.setItem("admin", JSON.stringify(DEFAULT_ADMIN));
    localStorage.setItem("students", JSON.stringify(DEFAULT_STUDENTS));
    localStorage.setItem("exams", JSON.stringify(DEFAULT_EXAMS));
    localStorage.setItem("questions", JSON.stringify(DEFAULT_QUESTIONS));
    localStorage.setItem("results", JSON.stringify(DEFAULT_RESULTS));
    localStorage.setItem("logs", JSON.stringify(DEFAULT_LOGS));
    localStorage.setItem("exam_system_initialized", "true");
  }

  return {
    admin: JSON.parse(localStorage.getItem("admin") || "{}") as Admin,
    students: JSON.parse(localStorage.getItem("students") || "[]") as Student[],
    exams: JSON.parse(localStorage.getItem("exams") || "[]") as Exam[],
    questions: JSON.parse(localStorage.getItem("questions") || "[]") as Question[],
    results: JSON.parse(localStorage.getItem("results") || "[]") as Result[],
    logs: JSON.parse(localStorage.getItem("logs") || "[]") as SystemLog[]
  };
};

export const saveAdmin = (admin: Admin) => {
  localStorage.setItem("admin", JSON.stringify(admin));
};

export const saveStudents = (students: Student[]) => {
  localStorage.setItem("students", JSON.stringify(students));
};

export const saveExams = (exams: Exam[]) => {
  localStorage.setItem("exams", JSON.stringify(exams));
};

export const saveQuestions = (questions: Question[]) => {
  localStorage.setItem("questions", JSON.stringify(questions));
};

export const saveResults = (results: Result[]) => {
  localStorage.setItem("results", JSON.stringify(results));
};

export const logEvent = (event: string, role: SystemLog["role"], level: SystemLog["level"]) => {
  const log: SystemLog = {
    id: "LOG-" + generateId(),
    event,
    time: new Date().toISOString().replace('T', ' ').substring(0, 16),
    role,
    level
  };
  const logs = JSON.parse(localStorage.getItem("logs") || "[]") as SystemLog[];
  logs.unshift(log); // newest first
  localStorage.setItem("logs", JSON.stringify(logs.slice(0, 100))); // Cap at 100 logs
};

export const clearDatabase = () => {
  localStorage.removeItem("exam_system_initialized");
  localStorage.removeItem("admin");
  localStorage.removeItem("students");
  localStorage.removeItem("exams");
  localStorage.removeItem("questions");
  localStorage.removeItem("results");
  localStorage.removeItem("logs");
};
