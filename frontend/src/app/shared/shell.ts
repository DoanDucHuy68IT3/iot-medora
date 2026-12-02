import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, filter, map, of } from 'rxjs';
import { Mcu } from '../models/device.model';
import { AuthService } from '../services/auth.service';
import { McuService } from '../services/device.service';
import { IconComponent, IconName } from './icon';

interface NavItem { path: string; label: string; icon: IconName; }

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, DatePipe],
  template: `
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark"><app-icon name="activity" [size]="23" /></span><span>Medora AI</span></div>
      <div class="nav-label">KHÔNG GIAN LÀM VIỆC</div>
      <nav class="nav-list">
        @for (item of nav; track item.path) {
          <a class="nav-item" [routerLink]="'/' + item.path" routerLinkActive="active"><app-icon [name]="item.icon" /><span>{{ item.label }}</span></a>
        }
      </nav>
      <div class="sidebar-status">
        <div class="device-row"><span class="online-dot"></span>
          <div><b>{{ mcu()?.mcuId ?? 'Chưa có thiết bị' }}</b><small>{{ mcu()?.status ? 'Đang kết nối' : 'Ngoại tuyến' }}</small></div></div>
        <div class="signal-bars"><i></i><i></i><i></i><i></i></div>
      </div>
      <button class="profile" (click)="auth.logout()" title="Đăng xuất">
        <span class="avatar">{{ initials() }}</span><span><b>{{ auth.user()?.name }}</b><small>Đăng xuất</small></span><app-icon name="more" />
      </button>
    </aside>
    <main>
      <header class="topbar">
        <div><p class="eyebrow">TRUNG TÂM SỨC KHỎE TẠI NHÀ</p><h1>{{ title() }}</h1></div>
        <div class="top-actions">
          <button class="icon-button" aria-label="Thông báo"><app-icon name="bell" /></button>
          <div class="date-chip"><app-icon name="calendar" /><span>{{ today | date: 'EEEE, dd/MM/yyyy' }}</span></div>
        </div>
      </header>
      <router-outlet />
    </main>
  </div>`,
})
export class ShellComponent {
  auth = inject(AuthService);
  private router = inject(Router);
  today = new Date();
  nav: NavItem[] = [
    { path: 'overview', label: 'Tổng quan', icon: 'grid' },
    { path: 'ai', label: 'Camera AI', icon: 'camera' },
    { path: 'medicine', label: 'Lịch uống thuốc', icon: 'pill' },
    { path: 'diabetes', label: 'Phân tích tiểu đường', icon: 'drop' },
    { path: 'environment', label: 'Cảnh báo môi trường', icon: 'alert' },
    { path: 'servo', label: 'Điều khiển Servo', icon: 'settings' },
    { path: 'chat', label: 'Chat với AI', icon: 'activity' },
    { path: 'account', label: 'Hồ sơ & thiết bị', icon: 'user' },
  ];
  private url = toSignal(this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });
  title = computed(() => this.nav.find((n) => this.url().includes(n.path))?.label ?? 'Medora AI');
  initials = computed(() => (this.auth.user()?.name ?? '?').split(' ').map((w) => w[0]).slice(-2).join('').toUpperCase());
  mcu = signal<Mcu | null>(null);

  constructor() {
    inject(McuService).getByUser(this.auth.userId()).pipe(catchError(() => of([] as Mcu[])))
      .subscribe((l) => this.mcu.set(l[0] ?? null));
  }
}
