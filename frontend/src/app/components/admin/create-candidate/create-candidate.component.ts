// ========== CREATE CANDIDATE COMPONENT ==========
// File: src/app/components/admin/create-candidate/create-candidate.component.ts

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../../services/admin.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-create-candidate',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-candidate.component.html',
  styleUrls: ['./create-candidate.component.css']
})
export class CreateCandidateComponent {
  private formBuilder = inject(FormBuilder);
  private adminService = inject(AdminService);
  private authService = inject(AuthService);
  private router = inject(Router);

  candidateForm: FormGroup;
  loading = signal(false);
  submitted = signal(false);
  generatedCredentials = signal<{ email: string; password: string } | null>(null);
  error = signal('');

  constructor() {
    this.candidateForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  get f() {
    return this.candidateForm.controls;
  }

  onSubmit(): void {
    this.submitted.set(true);
    this.error.set('');
    this.generatedCredentials.set(null);

    if (this.candidateForm.invalid) {
      return;
    }

    this.loading.set(true);
    this.adminService
      .generateCandidate(this.f['email'].value)
      .subscribe({
        next: (response) => {
          this.generatedCredentials.set({
            email: response.email,
            password: response.password
          });
          this.loading.set(false);
          this.candidateForm.reset();
          this.submitted.set(false);
        },
        error: (err) => {
          this.error.set(err.error?.detail || 'Failed to create candidate');
          this.loading.set(false);
        }
      });
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text);
  }

  goBack(): void {
    this.router.navigate(['/admin/dashboard']);
  }

  logout(): void {
    this.authService.logout();
  }
}
