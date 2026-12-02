import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { IconComponent } from '../../shared/icon';

export interface UserHealthRequest {
  userId: string;
  gender: string;
  age: number;
  hypertension: boolean;
  heartDisease: boolean;
  smokingHistory: string;
  bmiScore: number;
  haemoglobinLevel: number;
  bloodGlucoseLevel: number;
  isDiabetic?: boolean;
  riskPercentage?: number;
}

export interface UserHealth extends UserHealthRequest {
  id: string;
  isDiabetic: boolean;
  riskPercentage: number;
  createdAt?: string;
}

@Component({
  selector: 'app-diabetes',
  imports: [FormsModule, IconComponent],
  templateUrl: './diabetes.html',
  styleUrl: './diabetes.css',
})
export class DiabetesComponent {
  private http = inject(HttpClient);

  private endpoints = [
    'http://localhost:8000/api/diabetes',
    'http://localhost:8000/diabetes',
    'http://localhost:8000/api/api/diabetes',
  ];
  private activeUrl = this.endpoints[0];

  private uid = this.getUserIdFromStorage();
  record = signal<UserHealth | null>(null);
  history = signal<UserHealth[]>([]);
  selectedIndex = signal<number>(-1);
  error = signal('');

  gridLines = [
    { label: '100%', y: 25 },
    { label: '75%', y: 65 },
    { label: '50%', y: 105 },
    { label: '25%', y: 145 },
    { label: '0%', y: 185 },
  ];

  f: UserHealthRequest = {
    userId: this.uid,
    gender: 'Female',
    age: 45,
    hypertension: false,
    heartDisease: false,
    smokingHistory: 'never',
    bmiScore: 24.5,
    haemoglobinLevel: 5.7,
    bloodGlucoseLevel: 110,
    isDiabetic: false,
    riskPercentage: 0,
  };

  chartData = computed(() => {
    const list = this.history();
    if (!list.length) {
      return { points: [], riskPolyline: '', glucosePolyline: '', bmiPolyline: '' };
    }

    const leftPad = 65;
    const rightPad = 555;
    const topY = 25;
    const bottomY = 185;
    const height = bottomY - topY;
    const count = list.length;

    const points = list.map((item, index) => {
      const x = count === 1
        ? (leftPad + rightPad) / 2
        : leftPad + (index / (count - 1)) * (rightPad - leftPad);

      const risk = Math.max(0, Math.min(100, Number(item.riskPercentage ?? 0)));
      const riskY = bottomY - (risk / 100) * height;

      const glucoseNorm = Math.max(0, Math.min(100, (Number(item.bloodGlucoseLevel ?? 0) / 250) * 100));
      const glucoseY = bottomY - (glucoseNorm / 100) * height;

      const bmiNorm = Math.max(0, Math.min(100, ((Number(item.bmiScore ?? 0) - 10) / 40) * 100));
      const bmiY = bottomY - (bmiNorm / 100) * height;

      return {
        index,
        x: Math.round(x),
        riskY: Math.round(riskY),
        glucoseY: Math.round(glucoseY),
        bmiY: Math.round(bmiY),
        item,
      };
    });

    return {
      points,
      riskPolyline: points.map((p) => `${p.x},${p.riskY}`).join(' '),
      glucosePolyline: points.map((p) => `${p.x},${p.glucoseY}`).join(' '),
      bmiPolyline: points.map((p) => `${p.x},${p.bmiY}`).join(' '),
    };
  });

  summary = computed(() => {
    const list = this.history();
    if (!list.length) return { avgRisk: 0, avgGlucose: 0, diff: 0 };

    const totalRisk = list.reduce((sum, r) => sum + Number(r.riskPercentage || 0), 0);
    const totalGlucose = list.reduce((sum, r) => sum + Number(r.bloodGlucoseLevel || 0), 0);
    const diff = list.length >= 2
      ? Number((list[list.length - 1].riskPercentage - list[list.length - 2].riskPercentage).toFixed(1))
      : 0;

    return {
      avgRisk: Number((totalRisk / list.length).toFixed(1)),
      avgGlucose: Math.round(totalGlucose / list.length),
      diff,
    };
  });

  constructor() {
    this.loadUserHistory(0);
  }

  private loadUserHistory(index: number) {
    if (index >= this.endpoints.length) return;
    const url = this.endpoints[index];

    this.http.get<UserHealth | UserHealth[]>(`${url}/${this.uid}`).subscribe({
      next: (r) => {
        this.activeUrl = url;
        const list = Array.isArray(r) ? r : r ? [r] : [];
        this.history.set(list);

        const last = list.at(-1);
        if (last) {
          this.record.set(last);
          this.selectedIndex.set(list.length - 1);
          this.f = { ...this.f, ...last };
        }
      },
      error: (err) => {
        if (err.status === 404) {
          this.loadUserHistory(index + 1);
        }
      },
    });
  }

  selectRecord(item: UserHealth, index: number) {
    this.record.set(item);
    this.selectedIndex.set(index);
    this.f = { ...this.f, ...item };
  }

  private getUserIdFromStorage(): string {
    const directId = localStorage.getItem('userId');
    if (directId) return directId;

    const userJson = localStorage.getItem('user') || localStorage.getItem('currentUser');
    if (userJson) {
      try {
        const u = JSON.parse(userJson);
        return String(u.id || u.userId || u._id || 'guest_user');
      } catch {
        return 'guest_user';
      }
    }
    return 'guest_user';
  }

  saveNew() {
    this.error.set('');
    this.f.userId = this.getUserIdFromStorage();

    this.http
      .post<UserHealth>(this.activeUrl, this.f)
      .pipe(
        catchError((err) => {
          if (err.status === 404) {
            return this.http.post<UserHealth>(`${this.activeUrl}/`, this.f);
          }
          return throwError(() => err);
        }),
        catchError((err) => {
          if (err.status === 404) {
            return this.http.post<UserHealth>('http://localhost:8000/diabetes/', this.f);
          }
          return throwError(() => err);
        }),
        catchError((err) => {
          if (err.status === 404) {
            return this.http.post<UserHealth>('http://localhost:8000/api/api/diabetes/', this.f);
          }
          return throwError(() => err);
        })
      )
      .subscribe({
        next: (r) => {
          const updatedList = [...this.history(), r];
          this.history.set(updatedList);
          this.record.set(r);
          this.selectedIndex.set(updatedList.length - 1);
        },
        error: () => this.error.set('Không thể lưu dữ liệu.'),
      });
  }

  updateCurrent() {
    const cur = this.record();
    if (!cur) return;

    this.error.set('');
    this.f.userId = this.getUserIdFromStorage();

    this.http.put<UserHealth>(`${this.activeUrl}/${cur.id}`, this.f).subscribe({
      next: (r) => {
        this.record.set(r);
        const idx = this.selectedIndex();
        if (idx >= 0) {
          const list = [...this.history()];
          list[idx] = r;
          this.history.set(list);
        }
      },
      error: () => this.error.set('Không thể cập nhật dữ liệu.'),
    });
  }
}