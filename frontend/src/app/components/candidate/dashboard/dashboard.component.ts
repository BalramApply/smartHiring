// ========== CANDIDATE DASHBOARD COMPONENT ==========
// File: src/app/components/candidate/dashboard/dashboard.component.ts

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AssessmentService } from '../../../services/assessment.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-candidate-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class CandidateDashboardComponent implements OnInit {
  private assessmentService = inject(AssessmentService);
  private authService = inject(AuthService);
  private router = inject(Router);

  assessments = signal<any[]>([]);
  loading = signal(true);
  userEmail = signal('');

  ngOnInit(): void {
    const user = this.authService.currentUser();
    this.userEmail.set(user?.email || '');
    this.loadAssessments();
  }

  loadAssessments(): void {
    this.assessmentService.getAssignedAssessments().subscribe({
      next: (response) => {
        this.assessments.set(response.assessments);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load assessments:', err);
        this.loading.set(false);
      }
    });
  }

  startAssessment(assignmentId: string): void {
    this.router.navigate(['/candidate/assessment', assignmentId]);
  }

  viewResult(assignmentId: string): void {
    this.router.navigate(['/candidate/result', assignmentId]);
  }

  logout(): void {
    this.authService.logout();
  }
}
