import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CandidateAssessment,
  CandidateAnswer,
  StartAssessmentResponse,
  SubmitAssessmentResponse,
  AssessmentStatus
} from '../models';

@Injectable({
  providedIn: 'root'
})
export class AssessmentService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/candidate`;

  getAssignedAssessments(): Observable<{ assessments: CandidateAssessment[] }> {
    return this.http.get<{ assessments: CandidateAssessment[] }>(
      `${this.apiUrl}/assessments`
    );
  }

  startAssessment(assignmentId: string): Observable<StartAssessmentResponse> {
    return this.http.get<StartAssessmentResponse>(
      `${this.apiUrl}/assessments/${assignmentId}/start`
    );
  }

  saveAnswer(assignmentId: string, answer: CandidateAnswer): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/assessments/${assignmentId}/save-answer`,
      answer
    );
  }

  submitAssessment(
    assignmentId: string,
    answers: CandidateAnswer[]
  ): Observable<SubmitAssessmentResponse> {
    return this.http.post<SubmitAssessmentResponse>(
      `${this.apiUrl}/assessments/${assignmentId}/submit`,
      answers
    );
  }

  getAssessmentStatus(assignmentId: string): Observable<AssessmentStatus> {
    return this.http.get<AssessmentStatus>(
      `${this.apiUrl}/assessments/${assignmentId}/status`
    );
  }
}