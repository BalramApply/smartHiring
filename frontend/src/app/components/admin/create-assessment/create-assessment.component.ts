// ========== CREATE ASSESSMENT COMPONENT ==========
// File: src/app/components/admin/create-assessment/create-assessment.component.ts

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../../services/admin.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-create-assessment',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-assessment.component.html',
  styleUrls: ['./create-assessment.component.css']
})
export class CreateAssessmentComponent {
  private formBuilder = inject(FormBuilder);
  private adminService = inject(AdminService);
  private authService = inject(AuthService);
  private router = inject(Router);

  assessmentForm: FormGroup;
  loading = signal(false);
  submitted = signal(false);
  success = signal(false);
  error = signal('');

  constructor() {
    this.assessmentForm = this.formBuilder.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      duration_minutes: [30, [Validators.required, Validators.min(1)]],
      questions: this.formBuilder.array([])
    });

    this.addQuestion();
  }

  get f() {
    return this.assessmentForm.controls;
  }

  get questions(): FormArray {
    return this.assessmentForm.get('questions') as FormArray;
  }

  createQuestion(): FormGroup {
    return this.formBuilder.group({
      question_text: ['', Validators.required],
      options: this.formBuilder.array([
        this.formBuilder.control('', Validators.required),
        this.formBuilder.control('', Validators.required),
        this.formBuilder.control('', Validators.required),
        this.formBuilder.control('', Validators.required)
      ]),
      correct_answer: [0, [Validators.required, Validators.min(0), Validators.max(3)]]
    });
  }

  addQuestion(): void {
    this.questions.push(this.createQuestion());
  }

  removeQuestion(index: number): void {
    if (this.questions.length > 1) {
      this.questions.removeAt(index);
    }
  }

  getOptions(questionIndex: number): FormArray {
    return this.questions.at(questionIndex).get('options') as FormArray;
  }

  onSubmit(): void {
    this.submitted.set(true);
    this.error.set('');
    this.success.set(false);

    if (this.assessmentForm.invalid) {
      return;
    }

    this.loading.set(true);
    this.adminService.createAssessment(this.assessmentForm.value).subscribe({
      next: () => {
        this.success.set(true);
        this.loading.set(false);
        setTimeout(() => {
          this.router.navigate(['/admin/view-assessments']);
        }, 2000);
      },
      error: (err) => {
        this.error.set(err.error?.detail || 'Failed to create assessment');
        this.loading.set(false);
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
