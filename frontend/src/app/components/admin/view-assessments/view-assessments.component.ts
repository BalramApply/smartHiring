// ========== VIEW ASSESSMENTS COMPONENT ==========
// File: src/app/components/admin/view-assessments/view-assessments.component.ts

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../../services/admin.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-view-assessments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './view-assessments.component.html',
  styleUrls: ['./view-assessments.component.css']
})
export class ViewAssessmentsComponent implements OnInit {
  private adminService = inject(AdminService);
  private authService = inject(AuthService);
  router = inject(Router);

  assessments = signal<any[]>([]);
  candidates = signal<any[]>([]);
  loading = signal(true);
  selectedAssessment = signal<any>(null);
  showAssignModal = signal(false);
  selectedCandidate = signal('');

  ngOnInit(): void {
    this.loadAssessments();
    this.loadCandidates();
  }

  loadAssessments(): void {
    this.adminService.getAllAssessments().subscribe({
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

  loadCandidates(): void {
    this.adminService.getAllCandidates().subscribe({
      next: (response) => {
        this.candidates.set(response.candidates);
      },
      error: (err) => console.error('Failed to load candidates:', err)
    });
  }

  openAssignModal(assessment: any): void {
    this.selectedAssessment.set(assessment);
    this.showAssignModal.set(true);
  }

  closeAssignModal(): void {
    this.showAssignModal.set(false);
    this.selectedAssessment.set(null);
    this.selectedCandidate.set('');
  }

  assignAssessment(): void {
    if (!this.selectedCandidate()) return;

    this.adminService.assignAssessment(
      this.selectedAssessment().id,
      this.selectedCandidate()
    ).subscribe({
      next: () => {
        alert('Assessment assigned successfully!');
        this.closeAssignModal();
      },
      error: (err) => {
        alert(err.error?.detail || 'Failed to assign assessment');
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/dashboard']);
  }

  logout(): void {
    this.authService.logout();
  }
}