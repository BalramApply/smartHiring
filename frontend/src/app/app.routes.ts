import { Routes } from '@angular/router';
import { authGuard, adminGuard, candidateGuard } from './guards/auth.guards';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent)
  },
  
  // Admin Routes
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./components/admin/dashboard/dashboard.component').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'create-assessment',
        loadComponent: () => import('./components/admin/create-assessment/create-assessment.component').then(m => m.CreateAssessmentComponent)
      },
      {
        path: 'create-candidate',
        loadComponent: () => import('./components/admin/create-candidate/create-candidate.component').then(m => m.CreateCandidateComponent)
      },
      {
        path: 'view-assessments',
        loadComponent: () => import('./components/admin/view-assessments/view-assessments.component').then(m => m.ViewAssessmentsComponent)
      }
    ]
  },
  
  // Candidate Routes
  {
    path: 'candidate',
    canActivate: [authGuard, candidateGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./components/candidate/dashboard/dashboard.component').then(m => m.CandidateDashboardComponent)
      },
      {
        path: 'assessment/:id',
        loadComponent: () => import('./components/candidate/take-assessment/take-assessment.component').then(m => m.TakeAssessmentComponent)
      },
      {
        path: 'result/:id',
        loadComponent: () => import('./components/candidate/assessment-result/assessment-result.component').then(m => m.AssessmentResultComponent)
      }
    ]
  },
  
  {
    path: '**',
    redirectTo: '/login'
  }
];