import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
  <div class="login-wrap"><article class="panel login-card">
    <h2>{{ signup() ? 'Đăng ký tài khoản' : 'Đăng nhập Medora AI' }}</h2>
    <p>Hệ thống theo dõi sức khỏe tại nhà</p>
    @if (signup()) { <label class="field"><span>Họ tên</span><input [(ngModel)]="name" name="name" /></label> }
    <label class="field"><span>Email</span><input type="email" [(ngModel)]="email" name="email" /></label>
    <label class="field"><span>Mật khẩu</span><input type="password" [(ngModel)]="password" name="password" (keyup.enter)="submit()" /></label>
    @if (error()) { <p class="error">{{ error() }}</p> }
    <button class="primary-button" (click)="submit()" [disabled]="loading()">{{ signup() ? 'Đăng ký' : 'Đăng nhập' }}</button>
    <button class="text-button" (click)="signup.set(!signup()); error.set('')">{{ signup() ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký' }}</button>
  </article></div>`,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  signup = signal(false); loading = signal(false); error = signal('');
  name = ''; email = ''; password = '';

  submit() {
    this.loading.set(true); this.error.set('');
    const fail = () => { this.loading.set(false); this.error.set('Thao tác thất bại, vui lòng kiểm tra lại thông tin.'); };
    const doLogin = () => this.auth.login({ email: this.email, password: this.password })
      .subscribe({ next: () => this.router.navigate(['/']), error: fail });
    if (this.signup()) {
      this.auth.signup({ name: this.name, email: this.email, password: this.password }).subscribe({ next: doLogin, error: fail });
    } else doLogin();
  }
}
