import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loginForm!: FormGroup;
  loading = signal(false);
  submitted = signal(false);
  error = signal('');

  constructor() {}

  private redirectByRole(user: any) {
  if (user?.role === 'admin') {
    this.router.navigateByUrl('/admin/dashboard');
  } else {
    this.router.navigateByUrl('/candidate/dashboard');
  }
}

  ngOnInit(): void {
  if (this.authService.isLoggedIn()) {
    const user = this.authService.currentUser();
    this.redirectByRole(user);
    return;
  }

  this.loginForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });
}


  get f() {
    return this.loginForm.controls;
  }

  onSubmit(): void {
  this.submitted.set(true);
  this.error.set('');

  if (this.loginForm.invalid) return;

  this.loading.set(true);

  this.authService
    .login(this.f['email'].value, this.f['password'].value)
    .subscribe({
      next: () => {
        // 🔥 WAIT for user info, then navigate
        this.authService.getCurrentUserInfo().subscribe({
          next: (user) => {
            this.redirectByRole(user);
          },
          error: () => {
            this.error.set('Failed to load user info');
            this.loading.set(false);
          }
        });
      },
      error: () => {
        this.error.set('Invalid email or password');
        this.loading.set(false);
      }
    });
}

}