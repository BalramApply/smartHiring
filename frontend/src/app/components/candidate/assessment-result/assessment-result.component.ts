// ========== ASSESSMENT RESULT COMPONENT ==========
// File: src/app/components/candidate/assessment-result/assessment-result.component.ts

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-assessment-result',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './assessment-result.component.html',
  styleUrls: ['./assessment-result.component.css']
})
export class AssessmentResultComponent implements OnInit {
  private router = inject(Router);

  result = signal<any>(null);

  constructor() {
    const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras.state as { result: any };
    if (state?.result) {
      this.result.set(state.result);
    }
  }

  ngOnInit(): void {
    if (!this.result()) {
      this.router.navigate(['/candidate/dashboard']);
    }
  }

  goToDashboard(): void {
    this.router.navigate(['/candidate/dashboard']);
  }
}