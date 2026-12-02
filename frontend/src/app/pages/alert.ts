import { Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { catchError, forkJoin, of } from 'rxjs';
import { Mcu } from '../models/device.model';
import { SensorLog } from '../models/log.model';
import {
  LEVEL_COLOR,
  LEVEL_LABEL,
  MOCK_ENV_RECOMMENDATIONS,
  Recommendation,
} from '../models/recommendation.model';
import { AuthService } from '../services/auth.service';
import { McuService } from '../services/device.service';
import { SensorLogService } from '../services/log.service';
import { ReportPdfService } from '../services/report-pdf.service';
import { IconComponent } from '../shared/icon';
import { SensorChartComponent } from '../shared/sensor-chart';

@Component({
  selector: 'app-alert',
  imports: [IconComponent, SensorChartComponent],
  styles: [`
    .pdf-btn {
      display: inline-flex; align-items: center; gap: 12px;
      padding: 8px 18px 8px 8px; border: 0; border-radius: 14px; cursor: pointer;
      color: #fff; text-align: left;
      background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%);
      box-shadow: 0 6px 16px rgba(37, 99, 235, .35);
      transition: transform .15s ease, box-shadow .15s ease, filter .15s ease;
    }
    .pdf-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 22px rgba(37, 99, 235, .45); }
    .pdf-btn:active:not(:disabled) { transform: translateY(0); }
    .pdf-btn:disabled { cursor: progress; filter: saturate(.8) brightness(.95); }
    .pdf-btn.done { background: linear-gradient(135deg, #059669 0%, #10b981 100%); box-shadow: 0 6px 16px rgba(16, 185, 129, .35); }

    .pdf-icon {
      display: grid; place-items: center; width: 38px; height: 38px; flex: none;
      border-radius: 10px; background: rgba(255, 255, 255, .2); font-size: 18px; font-weight: 700;
    }
    .pdf-text { display: flex; flex-direction: column; line-height: 1.25; }
    .pdf-text b { font-size: 14px; font-weight: 600; }
    .pdf-text small { font-size: 11.5px; opacity: .85; }

    .spinner {
      width: 18px; height: 18px; border-radius: 50%;
      border: 2.5px solid rgba(255, 255, 255, .35); border-top-color: #fff;
      animation: spin .7s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `],
  template: `
  <div class="page-content">
    <section class="page-intro"><div><h2>Cảnh báo môi trường</h2>
      <p>Theo dõi nhiệt độ, độ ẩm (cảnh báo: >35°C hoặc >80%).</p></div>

      <button class="pdf-btn" [class.done]="done()" [disabled]="exporting()" (click)="exportPdf()">
        <span class="pdf-icon">
          @if (exporting()) { <i class="spinner"></i> }
          @else if (done()) { ✓ }
          @else { <app-icon name="download" /> }
        </span>
        <span class="pdf-text">
          <b>{{ exporting() ? 'Đang tạo PDF...' : done() ? 'Đã xuất xong' : 'Xuất báo cáo PDF' }}</b>
          <small>Đồ thị + khuyến cáo</small>
        </span>
      </button>
    </section>

    <div class="summary-row">
      <article class="summary-card"><span>Nhiệt độ hiện tại</span><b>{{ (last()?.temperature ?? '--') + '°C' }}</b><small>Lần đo gần nhất</small></article>
      <article class="summary-card"><span>Độ ẩm hiện tại</span><b>{{ (last()?.humidity ?? '--') + '%' }}</b><small>Lần đo gần nhất</small></article>
      <article class="summary-card"><span>Số lần bất thường</span><b>{{ abnormal().length }}</b><small>trên {{ logs().length }} bản ghi</small></article>
    </div>
    <section class="report-grid">
      <app-sensor-chart [logs]="logs().slice(-30)" />
      <article class="panel ai-solution"><span class="ai-orb"><app-icon name="activity" /></span><p class="eyebrow">TRỢ LÝ AI</p><h2>Khuyến nghị hôm nay</h2>
        <p>{{ abnormal().length ? 'Phát hiện chỉ số vượt ngưỡng. Hãy kiểm tra môi trường và thiết bị bảo quản thuốc nếu tái diễn.' : 'Các chỉ số đang ổn định. Duy trì môi trường thoáng mát.' }}</p></article>
    </section>
    <article class="panel incident-list"><div class="panel-head"><div><h2>Lịch sử bất thường</h2><p>10 bản ghi gần nhất</p></div></div>
      @for (l of abnormal().slice(-10).reverse(); track l.id) {
        <div class="incident"><span class="danger"><app-icon name="alert" /></span>
          <div><b>{{ l.temperature > 35 ? 'Nhiệt độ cao' : 'Độ ẩm cao' }}</b><small>{{ l.createdAt ?? ('#' + l.id) }} · {{ l.mcuId }}</small></div>
          <em>{{ l.temperature + '°C / ' + l.humidity + '%' }}</em><span></span></div>
      }
    </article>

    <!-- Vùng báo cáo PDF (ẩn khỏi màn hình, vẫn chụp được) -->
    <section #reportArea
             style="position:absolute;left:-9999px;top:0;width:800px;background:#fff;padding:28px;color:#111;font-family:sans-serif">
      <h2 style="margin:0 0 4px">BÁO CÁO MÔI TRƯỜNG & KHUYẾN CÁO</h2>
      <p style="margin:0 0 16px;color:#64748b">Ngày xuất: {{ today }}</p>

      <div style="display:flex;gap:12px;margin-bottom:16px">
        <div style="flex:1;padding:12px;background:#f1f5f9;border-radius:8px">
          <small style="color:#64748b">Nhiệt độ hiện tại</small><br />
          <b style="font-size:20px">{{ (last()?.temperature ?? '--') + '°C' }}</b>
        </div>
        <div style="flex:1;padding:12px;background:#f1f5f9;border-radius:8px">
          <small style="color:#64748b">Độ ẩm hiện tại</small><br />
          <b style="font-size:20px">{{ (last()?.humidity ?? '--') + '%' }}</b>
        </div>
        <div style="flex:1;padding:12px;background:#f1f5f9;border-radius:8px">
          <small style="color:#64748b">Số lần bất thường</small><br />
          <b style="font-size:20px">{{ abnormal().length }} / {{ logs().length }}</b>
        </div>
      </div>

      <h3 style="margin:16px 0 8px">Đồ thị thông số</h3>
      <div style="width:744px">
        <app-sensor-chart [logs]="logs().slice(-30)" />
      </div>

      <h3 style="margin:20px 0 8px">Khuyến cáo</h3>
      @for (r of recs; track $index) {
        <div [style.border-left]="'5px solid ' + levelColor[r.level]"
             style="padding:10px 14px;margin:10px 0;background:#f8fafc;border-radius:6px">
          <b>[{{ levelLabel[r.level] }}] {{ r.title }}</b>
          <p style="margin:6px 0 0">{{ r.content }}</p>
        </div>
      }
    </section>
  </div>`,
})
export class AlertComponent {
  private pdfSvc = inject(ReportPdfService);

  @ViewChild('reportArea') reportArea!: ElementRef<HTMLElement>;

  logs = signal<SensorLog[]>([]);
  last = computed(() => this.logs().at(-1));
  abnormal = computed(() => this.logs().filter((l) => l.temperature > 35 || l.humidity > 80));

  // ===== Báo cáo PDF =====
  recs: Recommendation[] = MOCK_ENV_RECOMMENDATIONS;
  levelLabel = LEVEL_LABEL;
  levelColor = LEVEL_COLOR;
  today = new Date().toLocaleDateString('vi-VN');
  exporting = signal(false);
  done = signal(false);

  constructor() {
    const uid = inject(AuthService).userId();
    forkJoin({
      mcus: inject(McuService).getByUser(uid).pipe(catchError(() => of([] as Mcu[]))),
      logs: inject(SensorLogService).getAll().pipe(catchError(() => of([] as SensorLog[]))),
    }).subscribe(({ mcus, logs }) => {
      const ids = new Set(mcus.map((m) => m.mcuId));
      this.logs.set(logs.filter((l) => !ids.size || ids.has(l.mcuId)).sort((a, b) => a.id - b.id));
    });
  }

  async exportPdf() {
    if (this.exporting()) return;
    this.exporting.set(true);
    try {
      await new Promise((r) => setTimeout(r, 700));

      const name = 'bao-cao-moi-truong';
      const date = new Date().toISOString().slice(0, 10);
      await this.pdfSvc.export(this.reportArea.nativeElement, `${name}-${date}.pdf`);

      this.done.set(true);
      setTimeout(() => this.done.set(false), 2000);
    } catch (err) {
      console.error('Lỗi xuất PDF:', err);
    } finally {
      this.exporting.set(false);
    }
  }
}