import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AssessmentService } from '../../../services/assessment.service';
import { StartAssessmentResponse, CandidateAnswer } from '../../../models';
import { interval, Subscription } from 'rxjs';

@Component({
  selector: 'app-take-assessment',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './take-assessment.component.html',
  styleUrls: ['./take-assessment.component.css']
})
export class TakeAssessmentComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private assessmentService = inject(AssessmentService);

  // Signals for reactive state
  assignmentId = signal('');
  assessment = signal<StartAssessmentResponse | null>(null);
  answers = signal(new Map<number, number>());
  currentQuestionIndex = signal(0);
  loading = signal(true);
  submitting = signal(false);
  error = signal('');
  
  // Timer signals
  remainingMinutes = signal(0);
  remainingSeconds = signal(0);
  startTime = signal<Date | null>(null);
  
  private timerSubscription?: Subscription;

  // Computed values
  progress = computed(() => {
    const assess = this.assessment();
    if (!assess) return 0;
    return (this.answers().size / assess.questions.length) * 100;
  });

  isTimeWarning = computed(() => this.remainingMinutes() < 5);

  ngOnInit(): void {
    this.assignmentId.set(this.route.snapshot.params['id']);
    this.startAssessment();
  }

  ngOnDestroy(): void {
    this.timerSubscription?.unsubscribe();
  }

  startAssessment(): void {
  this.assessmentService.startAssessment(this.assignmentId()).subscribe({
    next: (response) => {
      if (!response.started_at) {
        this.error.set('Assessment start time missing');
        return;
      }

      this.assessment.set(response);
      this.startTime.set(new Date(response.started_at));
      this.calculateRemainingTime();

      // ✅ only start timer if time > 0
      if (this.remainingMinutes() > 0 || this.remainingSeconds() > 0) {
        this.startTimer();
      }

      this.loading.set(false);
    },
    error: (err) => {
      this.error.set(err.error?.detail || 'Failed to start assessment');
      this.loading.set(false);
    }
  });
}


  startTimer(): void {
  this.timerSubscription = interval(1000).subscribe(() => {
    this.calculateRemainingTime();

    if (
      this.remainingMinutes() === 0 &&
      this.remainingSeconds() === 0 &&
      this.assessment()
    ) {
      this.autoSubmit();
    }
  });
}


  calculateRemainingTime(): void {
    const assess = this.assessment();
    const start = this.startTime();
    if (!assess || !start) return;

    const now = new Date();
    const elapsedMs = now.getTime() - start.getTime();
    const totalDurationMs = assess.duration_minutes * 60 * 1000;
    const remainingMs = Math.max(0, totalDurationMs - elapsedMs);

    this.remainingMinutes.set(Math.floor(remainingMs / 60000));
    this.remainingSeconds.set(Math.floor((remainingMs % 60000) / 1000));
  }

  selectOption(questionIndex: number, optionIndex: number): void {
    const newAnswers = new Map(this.answers());
    newAnswers.set(questionIndex, optionIndex);
    this.answers.set(newAnswers);
    
    // Auto-save answer
    const answer: CandidateAnswer = {
      question_index: questionIndex,
      selected_option: optionIndex
    };
    
    this.assessmentService.saveAnswer(this.assignmentId(), answer).subscribe({
      error: (err) => console.error('Failed to save answer:', err)
    });
  }

  isOptionSelected(questionIndex: number, optionIndex: number): boolean {
    return this.answers().get(questionIndex) === optionIndex;
  }

  previousQuestion(): void {
    if (this.currentQuestionIndex() > 0) {
      this.currentQuestionIndex.update(i => i - 1);
    }
  }

  nextQuestion(): void {
    const assess = this.assessment();
    if (assess && this.currentQuestionIndex() < assess.questions.length - 1) {
      this.currentQuestionIndex.update(i => i + 1);
    }
  }

  goToQuestion(index: number): void {
    this.currentQuestionIndex.set(index);
  }

  submitAssessment(): void {
    if (confirm('Are you sure you want to submit? This action cannot be undone.')) {
      this.performSubmit();
    }
  }

  autoSubmit(): void {
    this.timerSubscription?.unsubscribe();
    alert('Time is up! Your assessment will be submitted automatically.');
    this.performSubmit();
  }

  performSubmit(): void {
    this.submitting.set(true);
    
    const answersArray: CandidateAnswer[] = Array.from(this.answers().entries()).map(
      ([question_index, selected_option]) => ({
        question_index,
        selected_option
      })
    );

    this.assessmentService.submitAssessment(this.assignmentId(), answersArray).subscribe({
      next: (response) => {
        this.submitting.set(false);
        this.timerSubscription?.unsubscribe();
        this.router.navigate(['/candidate/result', this.assignmentId()], {
          state: { result: response }
        });
      },
      error: (err) => {
        this.error.set(err.error?.detail || 'Failed to submit assessment');
        this.submitting.set(false);
      }
    });
  }
}