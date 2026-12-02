import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { LoginComponent } from './pages/login';
import { ShellComponent } from './shared/shell';
import { OverviewComponent } from './pages/overview/overview';
import { AiCameraComponent } from './pages/ai-camera/ai-camera';
import { MedicineComponent } from './pages/medicine/medicine';
import { DiabetesComponent } from './pages/diabetes/diabetes';
import { AlertComponent } from './pages/alert';
import { ServoComponent } from './pages/servo';
import { AccountComponent } from './pages/account/account';
import { ChatboxComponent } from './pages/chatbox';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      { path: 'overview', component: OverviewComponent },
      { path: 'ai', component: AiCameraComponent },
      { path: 'medicine', component: MedicineComponent },
      { path: 'diabetes', component: DiabetesComponent },
      { path: 'environment', component: AlertComponent },
      { path: 'servo', component: ServoComponent },
      { path: 'chat', component: ChatboxComponent },
      { path: 'account', component: AccountComponent },
    ],
  },
  { path: '**', redirectTo: '' },
];
