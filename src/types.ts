export interface Admin {
  id: string;
  name: string;
  email: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  course: string;
  registrationDate: string;
}

export interface Exam {
  id: string;
  name: string;
  date: string;
  duration: number; // in minutes
  totalMarks: number;
  passingMarks: number;
  questionCount: number;
}

export interface Question {
  id: string;
  examId: string;
  questionText: string;
  options: string[]; // typically 4 options
  correctAnswer: string; // e.g., option A, B, C or D
  marks: number;
}

export interface Result {
  id: string;
  studentId: string;
  studentName: string;
  examId: string;
  examName: string;
  score: number;
  totalScore: number;
  status: "Pass" | "Fail";
  attemptDate: string;
  durationTaken: number; // in seconds
  answers: { [questionId: string]: string }; // maps questionId to selected option
  tabFocusViolations: number; // Proctor violation counter
}

export interface SystemLog {
  id: string;
  event: string;
  time: string;
  role: "Admin" | "Student" | "System" | "Proctor";
  level: "info" | "warning" | "success" | "error";
}
