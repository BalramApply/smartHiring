import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Assessment,
  GenerateCandidateResponse,
  Candidate,
  AssessmentListItem
} from '../models';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/admin`;

  // ---------- Generate Candidate ----------
  generateCandidate(email: string): Observable<GenerateCandidateResponse> {
    return this.http.post<GenerateCandidateResponse>(
      `${this.apiUrl}/generate-candidate`,
      { email }
    );
  }

  // ---------- Create Assessment ----------
  createAssessment(assessment: Assessment): Observable<any> {
    return this.http.post(`${this.apiUrl}/assessments`, assessment);
  }

  // ---------- Get All Assessments ----------
  getAllAssessments(): Observable<{ assessments: AssessmentListItem[] }> {
    return this.http.get<{ assessments: AssessmentListItem[] }>(
      `${this.apiUrl}/assessments`
    );
  }

  // ---------- Get All Candidates ----------
  getAllCandidates(): Observable<{ candidates: Candidate[] }> {
    return this.http.get<{ candidates: Candidate[] }>(
      `${this.apiUrl}/candidates`
    );
  }

  // ✅ ---------- FIXED: Assign Assessment ----------
  assignAssessment(
    assessmentId: string,
    candidateEmail: string
  ): Observable<any> {

    const token = localStorage.getItem('token');

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });

    const body = {
      assessment_id: assessmentId,        // ✅ exact backend key
      candidate_email: candidateEmail     // ✅ exact backend key
    };

    return this.http.post(
      `${this.apiUrl}/assign-assessment`,
      body,
      { headers }
    );
  }

  // ---------- Get Assessment Candidates ----------
  getAssessmentCandidates(assessmentId: string): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/assessments/${assessmentId}/candidates`
    );
  }
}
