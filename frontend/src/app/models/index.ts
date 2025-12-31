// User Models
export interface User {
  id?: string;
  email: string;
  role: 'admin' | 'candidate';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

// Assessment Models
export interface Question {
  question_text: string;
  options: string[];
  correct_answer?: number;
}

export interface Assessment {
  id?: string;
  title: string;
  description: string;
  duration_minutes: number;
  questions: Question[];
  created_by?: string;
  created_at?: Date;
}

export interface AssessmentListItem {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  created_by: string;
  questions?: Question[];
}

// Candidate Assessment Models
export interface CandidateAnswer {
  question_index: number;
  selected_option: number;
}

export interface CandidateAssessment {
  assignment_id: string;
  assessment_id: string;
  title: string;
  description: string;
  duration_minutes: number;
  status: 'pending' | 'in_progress' | 'completed';
  started_at?: Date;
  submitted_at?: Date;
  score?: number;
}

export interface StartAssessmentResponse {
  assignment_id: string;
  title: string;
  description: string;
  duration_minutes: number;
  questions: {
    question_index: number;
    question_text: string;
    options: string[];
  }[];
  started_at: Date;
}

export interface SubmitAssessmentResponse {
  message: string;
  score: number;
  correct_answers: number;
  total_questions: number;
}

export interface AssessmentStatus {
  status: string;
  time_expired: boolean;
  remaining_minutes: number;
  started_at?: Date;
}

// Admin Models
export interface GenerateCandidateResponse {
  email: string;
  password: string;
  message: string;
}

export interface Candidate {
  id: string;
  email: string;
  role: string;
  created_at: Date;
}