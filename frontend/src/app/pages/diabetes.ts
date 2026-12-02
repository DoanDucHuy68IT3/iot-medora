import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { IconComponent } from '../shared/icon';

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
  styles: [`
    .history-section {
      margin-top: 24px;
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 20px;
    }
    @media (max-width: 960px) {
      .history-section { grid-template-columns: 1fr; }
    }
    .chart-card, .history-card {
      padding: 20px;
      border-radius: 16px;
      background: var(--surface, #ffffff);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
      border: 1px solid rgba(0, 0, 0, 0.06);
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      flex-wrap: wrap;
      gap: 8px;
    }
    .card-header h3 {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 700;
    }
    .legend {
      display: flex;
      gap: 14px;
      font-size: 0.82rem;
    }
    .legend-item {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      display: inline-block;
    }
    .dot.risk { background: #ef4444; }
    .dot.glucose { background: #3b82f6; }
    .dot.bmi { background: #10b981; }

    .svg-chart-wrap {
      width: 100%;
      overflow-x: auto;
    }
    svg.trend-chart {
      width: 100%;
      height: 250px;
      display: block;
      overflow: visible;
    }
    .grid-line {
      stroke: rgba(148, 163, 184, 0.25);
      stroke-dasharray: 4 4;
      stroke-width: 1;
    }
    .threshold-line {
      stroke: rgba(239, 68, 68, 0.45);
      stroke-dasharray: 6 4;
      stroke-width: 1.5;
    }
    .axis-text {
      font-size: 11px;
      fill: #64748b;
    }
    .point-label {
      font-size: 11px;
      font-weight: 600;
    }
    .stats-summary {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid rgba(148, 163, 184, 0.2);
    }
    .stat-box {
      background: rgba(241, 245, 249, 0.6);
      padding: 10px 12px;
      border-radius: 10px;
      text-align: center;
    }
    .stat-box small {
      display: block;
      color: #64748b;
      font-size: 0.75rem;
      margin-bottom: 4px;
    }
    .stat-box b {
      font-size: 1.05rem;
      color: #0f172a;
    }

    .history-list {
      max-height: 310px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .history-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 14px;
      border-radius: 12px;
      background: rgba(248, 250, 252, 0.9);
      border: 1px solid rgba(226, 232, 240, 0.9);
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .history-item:hover {
      border-color: #3b82f6;
      transform: translateY(-1px);
    }
    .history-item.active {
      border-color: #2563eb;
      background: rgba(59, 130, 246, 0.06);
    }
    .history-meta b {
      display: block;
      font-size: 0.92rem;
      margin-bottom: 3px;
    }
    .history-meta span {
      font-size: 0.8rem;
      color: #64748b;
    }
    .badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .badge.high {
      background: rgba(239, 68, 68, 0.12);
      color: #dc2626;
    }
    .badge.low {
      background: rgba(16, 185, 129, 0.12);
      color: #059669;
    }
    .btn-group {
      display: flex;
      gap: 10px;
      margin-top: 12px;
    }
    .secondary-button {
      padding: 10px 16px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: transparent;
      cursor: pointer;
      font-weight: 600;
    }
    .empty-state {
      text-align: center;
      padding: 36px 16px;
      color: #64748b;
      font-size: 0.9rem;
    }
  `],
  template: `
  <div class="page-content">
    <section class="page-intro">
      <div>
        <h2>Phân tích nguy cơ tiểu đường</h2>
        <p>Nhập hồ sơ sức khỏe, hệ thống lưu lịch sử và vẽ biểu đồ phân tích qua từng lần kiểm tra.</p>
      </div>
    </section>

    <section class="form-layout">
      <article class="panel health-form">
        <div class="form-grid">
          <label class="field"><span>Giới tính</span>
            <select [(ngModel)]="f.gender">
              <option value="Female">Nữ</option>
              <option value="Male">Nam</option>
            </select>
          </label>
          <label class="field"><span>Tuổi</span><input type="number" [(ngModel)]="f.age" /></label>
          <label class="field"><span>Tăng huyết áp</span>
            <select [(ngModel)]="f.hypertension">
              <option [ngValue]="false">Không</option>
              <option [ngValue]="true">Có</option>
            </select>
          </label>
          <label class="field"><span>Bệnh tim</span>
            <select [(ngModel)]="f.heartDisease">
              <option [ngValue]="false">Không</option>
              <option [ngValue]="true">Có</option>
            </select>
          </label>
          <label class="field"><span>Tiền sử hút thuốc</span>
            <select [(ngModel)]="f.smokingHistory">
              <option value="never">Chưa từng</option>
              <option value="former">Đã từng</option>
              <option value="current">Hiện tại</option>
            </select>
          </label>
          <label class="field"><span>Chỉ số BMI</span><input type="number" step="0.1" [(ngModel)]="f.bmiScore" /></label>
          <label class="field"><span>Haemoglobin (HbA1c)</span><input type="number" step="0.1" [(ngModel)]="f.haemoglobinLevel" /></label>
          <label class="field"><span>Đường huyết (mg/dL)</span><input type="number" step="0.1" [(ngModel)]="f.bloodGlucoseLevel" /></label>
        </div>

        <div class="btn-group">
          <button class="primary-button analyze" (click)="saveNew()">
            <app-icon name="activity" /> Lưu & phân tích mới
          </button>
          @if (record()) {
            <button class="secondary-button" (click)="updateCurrent()" title="Ghi đè lên lần đo đang chọn">
              Cập nhật lần đo #{{ selectedIndex() + 1 }}
            </button>
          }
        </div>
        @if (error()) { <p class="error">{{ error() }}</p> }
      </article>

      <article class="panel result-card">
        <span class="result-ring" [style.--risk]="(record()?.riskPercentage ?? 0) + '%'">
          <b>{{ record() ? (record()!.riskPercentage + '%') : '--' }}</b>
          <small>Nguy cơ</small>
        </span>
        <h2>
          {{ record() ? (record()!.isDiabetic ? 'Có nguy cơ cao (' + record()!.riskPercentage + '%)' : 'Nguy cơ thấp (' + record()!.riskPercentage + '%)') : 'Chờ phân tích' }}
        </h2>
        <p>
          {{ record() ? 'Kết quả do hệ thống AI trả về. Hãy duy trì vận động và kiểm tra định kỳ.' : 'Kết quả và khuyến nghị sẽ xuất hiện tại đây.' }}
        </p>
      </article>
    </section>

    <!-- PHẦN BIỂU ĐỒ & LỊCH SỬ QUA TỪNG LẦN HỎI -->
    <section class="history-section">
      <!-- ĐỒ THỊ XU HƯỚNG -->
      <article class="panel chart-card">
        <div class="card-header">
          <h3>Biểu đồ biến thiên qua các lần kiểm tra ({{ history().length }} lần)</h3>
          <div class="legend">
            <span class="legend-item"><i class="dot risk"></i> Nguy cơ (%)</span>
            <span class="legend-item"><i class="dot glucose"></i> Đường huyết (mg/dL)</span>
            <span class="legend-item"><i class="dot bmi"></i> BMI</span>
          </div>
        </div>

        @if (history().length > 0) {
          <div class="svg-chart-wrap">
            <svg class="trend-chart" viewBox="0 0 600 230">
              <!-- Lưới ngang mốc 0%, 25%, 50%, 75%, 100% -->
              @for (g of gridLines; track g.y) {
                <line x1="40" [attr.y1]="g.y" x2="575" [attr.y2]="g.y" class="grid-line" />
                <text x="8" [attr.y]="g.y + 4" class="axis-text">{{ g.label }}</text>
              }

              <!-- Ngưỡng cảnh báo 50% nguy cơ -->
              <line x1="40" y1="105" x2="575" y2="105" class="threshold-line" />

              <!-- Đường biểu diễn Đường huyết (quy đổi tỷ lệ) -->
              @if (chartData().glucosePolyline) {
                <polyline
                  fill="none"
                  stroke="#3b82f6"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  [attr.points]="chartData().glucosePolyline"
                />
              }

              <!-- Đường biểu diễn BMI -->
              @if (chartData().bmiPolyline) {
                <polyline
                  fill="none"
                  stroke="#10b981"
                  stroke-width="2"
                  stroke-dasharray="4 3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  [attr.points]="chartData().bmiPolyline"
                />
              }

              <!-- Đường biểu diễn % Nguy cơ chính -->
              @if (chartData().riskPolyline) {
                <polyline
                  fill="none"
                  stroke="#ef4444"
                  stroke-width="3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  [attr.points]="chartData().riskPolyline"
                />
              }

              <!-- Các điểm mốc từng lần hỏi -->
              @for (pt of chartData().points; track pt.index) {
                <!-- Điểm Đường huyết -->
                <circle
                  [attr.cx]="pt.x"
                  [attr.cy]="pt.glucoseY"
                  r="4"
                  fill="#3b82f6"
                />

                <!-- Điểm BMI -->
                <circle
                  [attr.cx]="pt.x"
                  [attr.cy]="pt.bmiY"
                  r="3.5"
                  fill="#10b981"
                />

                <!-- Điểm % Nguy cơ -->
                <circle
                  [attr.cx]="pt.x"
                  [attr.cy]="pt.riskY"
                  [attr.r]="selectedIndex() === pt.index ? 7 : 5"
                  fill="#ef4444"
                  stroke="#fff"
                  stroke-width="2"
                  style="cursor: pointer"
                  (click)="selectRecord(pt.item, pt.index)"
                />
                <text
                  [attr.x]="pt.x"
                  [attr.y]="pt.riskY - 10"
                  text-anchor="middle"
                  fill="#dc2626"
                  class="point-label"
                >
                  {{ pt.item.riskPercentage }}%
                </text>

                <!-- Nhãn trục X (Lần 1, Lần 2...) -->
                <text
                  [attr.x]="pt.x"
                  y="218"
                  text-anchor="middle"
                  class="axis-text"
                >
                  Lần {{ pt.index + 1 }}
                </text>
              }
            </svg>
          </div>

          <div class="stats-summary">
            <div class="stat-box">
              <small>Nguy cơ trung bình</small>
              <b>{{ summary().avgRisk }}%</b>
            </div>
            <div class="stat-box">
              <small>Đường huyết TB</small>
              <b>{{ summary().avgGlucose }} mg/dL</b>
            </div>
            <div class="stat-box">
              <small>Biến thiên gần nhất</small>
              <b [style.color]="summary().diff > 0 ? '#dc2626' : '#059669'">
                {{ summary().diff > 0 ? '+' : '' }}{{ summary().diff }}%
              </b>
            </div>
          </div>
        } @else {
          <div class="empty-state">
            Chưa có dữ liệu lịch sử. Hãy bấm <b>"Lưu & phân tích mới"</b> để bắt đầu vẽ đồ thị theo dõi.
          </div>
        }
      </article>

      <!-- DANH SÁCH LỊCH SỬ CÁC LẦN HỎI -->
      <article class="panel history-card">
        <div class="card-header">
          <h3>Lịch sử các lần phân tích</h3>
        </div>

        @if (history().length > 0) {
          <div class="history-list">
            @for (item of history(); track item.id; let idx = $index) {
              <div
                class="history-item"
                [class.active]="selectedIndex() === idx"
                (click)="selectRecord(item, idx)"
              >
                <div class="history-meta">
                  <b>Lần kiểm tra #{{ idx + 1 }} ({{ item.gender === 'Male' ? 'Nam' : 'Nữ' }}, {{ item.age }} tuổi)</b>
                  <span>
                    Đường huyết: {{ item.bloodGlucoseLevel }} mg/dL • HbA1c: {{ item.haemoglobinLevel }}% • BMI: {{ item.bmiScore }}
                  </span>
                </div>
                <span class="badge" [class.high]="item.isDiabetic" [class.low]="!item.isDiabetic">
                  {{ item.riskPercentage }}% ({{ item.isDiabetic ? 'Cao' : 'Thấp' }})
                </span>
              </div>
            }
          </div>
        } @else {
          <div class="empty-state">
            Chưa có bản ghi nào được lưu cho người dùng này.
          </div>
        }
      </article>
    </section>
  </div>`,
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

  // Các mốc toạ độ Y trên SVG (từ y=25 ứng với 100% xuống y=185 ứng với 0%)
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

  // Tính toán tọa độ đường vẽ SVG tự động mỗi khi history() thay đổi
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

      // Quy đổi Đường huyết (0 -> 250 mg/dL) sang thang 0 -> 100% của biểu đồ
      const glucoseNorm = Math.max(0, Math.min(100, (Number(item.bloodGlucoseLevel ?? 0) / 250) * 100));
      const glucoseY = bottomY - (glucoseNorm / 100) * height;

      // Quy đổi BMI (10 -> 50) sang thang 0 -> 100%
      const bmiNorm = Math.max(0, Math.min(100, ((Number(item.bmiScore ?? 0) - 10) / 40) * 100));
      const bmiY = bottomY - (bmiNorm / 100) * height;

      return { index, x: Math.round(x), riskY: Math.round(riskY), glucoseY: Math.round(glucoseY), bmiY: Math.round(bmiY), item };
    });

    return {
      points,
      riskPolyline: points.map((p) => `${p.x},${p.riskY}`).join(' '),
      glucosePolyline: points.map((p) => `${p.x},${p.glucoseY}`).join(' '),
      bmiPolyline: points.map((p) => `${p.x},${p.bmiY}`).join(' '),
    };
  });

  // Thống kê tổng hợp qua các lần hỏi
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

  // Lấy toàn bộ danh sách lịch sử của user từ FastAPI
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

  // Chọn 1 lần hỏi trong lịch sử để xem lại trên form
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

  // Tạo bản ghi mới (Mỗi lần bấm sẽ thêm 1 điểm mới lên đồ thị)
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

  // Cập nhật bản ghi đang chọn nếu người dùng muốn sửa lại số liệu của lần đo đó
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