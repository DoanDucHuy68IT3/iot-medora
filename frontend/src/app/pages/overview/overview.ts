import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import type { jsPDF } from 'jspdf';
import { catchError, forkJoin, of } from 'rxjs';

import { Mcu } from '../../models/device.model';
import { SensorLog } from '../../models/log.model';
import { Medicine } from '../../models/medicine.model';
import { GuideStep, MOCK_GUIDE } from '../../models/guide.model';
import {
  LEVEL_COLOR,
  LEVEL_LABEL,
  Recommendation,
  RecommendationLevel
} from '../../models/recommendation.model';

import { AuthService } from '../../services/auth.service';
import { McuService } from '../../services/device.service';
import { SensorLogService } from '../../services/log.service';
import { MedicineService } from '../../services/medicine.service';
import { ReportPdfService } from '../../services/report-pdf.service';

import { IconComponent } from '../../shared/icon';
import { MetricCardComponent } from '../../shared/metric-card';
import { SensorChartComponent } from '../../shared/sensor-chart';

const SEVERITY: Record<RecommendationLevel, number> = {
  critical: 0,
  warning: 1,
  info: 2
};

const STATUS_TEXT: Record<RecommendationLevel, string> = {
  info: 'Ổn định',
  warning: 'Cần chú ý',
  critical: 'Khẩn cấp'
};

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [
    IconComponent,
    MetricCardComponent,
    SensorChartComponent,
    RouterLink
  ],
  templateUrl: './overview.html',
  styleUrl: './overview.css'
})
export class OverviewComponent implements OnDestroy {
  auth = inject(AuthService);
  private pdfSvc = inject(ReportPdfService);
  private sanitizer = inject(DomSanitizer);
  private router = inject(Router);

  @ViewChild('reportArea') reportArea!: ElementRef<HTMLElement>;

  mcus = signal<Mcu[]>([]);
  logs = signal<SensorLog[]>([]);
  meds = signal<Medicine[]>([]);

  last = computed(() => this.logs().at(-1));
  t = computed(() => this.logs().map((l) => l.temperature));
  h = computed(() => this.logs().map((l) => l.humidity));

  levelColor = LEVEL_COLOR;
  levelLabel = LEVEL_LABEL;
  tab = signal<'doctor' | 'guide'>('doctor');
  guide: GuideStep[] = MOCK_GUIDE;
  today = new Date().toLocaleDateString('vi-VN');

  // ===== PDF: xem trước / xuất =====
  busy = signal<'export' | 'preview' | null>(null);
  done = signal(false);
  previewUrl = signal<SafeResourceUrl | null>(null);
  private rawUrl: string | null = null;
  private pdf: jsPDF | null = null;

  /** Bác sĩ AI: sinh lời khuyên từ số liệu cảm biến mới nhất + lịch thuốc */
  advice = computed<Recommendation[]>(() => {
    const l = this.last();
    if (!l) {
      return [
        {
          level: 'info',
          title: 'Chưa có dữ liệu',
          content:
            'Chưa nhận được số liệu từ cảm biến. Hãy kiểm tra thiết bị MCU đã bật và kết nối mạng.'
        }
      ];
    }

    const out: Recommendation[] = [];

    // --- Nhiệt độ ---
    if (l.temperature > 35) {
      out.push({
        level: 'critical',
        title: 'Nhiệt độ quá cao',
        content: `Nhiệt độ ${l.temperature}°C có thể gây sốc nhiệt và làm thuốc biến chất. Hãy chuyển sang nơi mát, uống đủ nước và để thuốc xa nguồn nhiệt.`
      });
    } else if (l.temperature > 30) {
      out.push({
        level: 'warning',
        title: 'Nhiệt độ hơi cao',
        content: `Nhiệt độ ${l.temperature}°C. Nên bật quạt hoặc điều hòa và uống nhiều nước hơn.`
      });
    } else if (l.temperature > 0 && l.temperature < 15) {
      out.push({
        level: 'info',
        title: 'Trời lạnh',
        content: `Nhiệt độ ${l.temperature}°C. Hãy giữ ấm cơ thể, nhất là người lớn tuổi.`
      });
    }

    // --- Độ ẩm ---
    if (l.humidity > 80) {
      out.push({
        level: 'warning',
        title: 'Độ ẩm cao',
        content: `Độ ẩm ${l.humidity}% dễ làm thuốc hút ẩm, vón cục. Nên bỏ gói hút ẩm vào hộp thuốc và đậy kín nắp.`
      });
    } else if (l.humidity > 0 && l.humidity < 30) {
      out.push({
        level: 'info',
        title: 'Không khí khô',
        content: `Độ ẩm ${l.humidity}% khá thấp. Hãy uống đủ nước, có thể dùng máy tạo ẩm.`
      });
    }

    // --- Thuốc ---
    const soon = this.meds().filter(
      (m) =>
        m.expiryDate &&
        new Date(m.expiryDate).getTime() - Date.now() < 30 * 86400000
    );
    if (soon.length) {
      out.push({
        level: 'warning',
        title: 'Thuốc sắp hết hạn',
        content: `${soon.map((m) => m.name).join(', ')} sắp hết hạn. Không dùng thuốc quá hạn, hãy mua bổ sung kịp thời.`
      });
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const nextMed = this.meds().find(
      (m) => m.dosageTime.slice(0, 5) >= nowTime
    );
    if (nextMed) {
      out.push({
        level: 'info',
        title: `Liều kế tiếp lúc ${nextMed.dosageTime.slice(0, 5)}`,
        content: `Đừng quên uống ${nextMed.name} (${nextMed.dosageQuantity} viên) đúng giờ.`
      });
    }

    // Nặng nhất lên đầu
    return out.sort((a, b) => SEVERITY[a.level] - SEVERITY[b.level]);
  });

  private worst = computed<RecommendationLevel>(
    () => this.advice()[0]?.level ?? 'info'
  );
  statusText = computed(() => STATUS_TEXT[this.worst()]);
  statusColor = computed(() => LEVEL_COLOR[this.worst()]);

  constructor() {
    const uid = this.auth.userId();
    forkJoin({
      mcus: inject(McuService)
        .getByUser(uid)
        .pipe(catchError(() => of([] as Mcu[]))),
      logs: inject(SensorLogService)
        .getAll()
        .pipe(catchError(() => of([] as SensorLog[]))),
      meds: inject(MedicineService)
        .getByUser(uid)
        .pipe(catchError(() => of([] as Medicine[])))
    }).subscribe((r) => {
      const ids = new Set(r.mcus.map((m) => m.mcuId));

      this.mcus.set(r.mcus);

      this.logs.set(
        r.logs
          .filter((l) => !ids.size || ids.has(l.mcuId))
          .sort((a, b) => a.id - b.id)
          .slice(-30)
      );

      this.meds.set(
        [...r.meds].sort((a, b) => a.dosageTime.localeCompare(b.dosageTime))
      );
    });
  }

  private fileName() {
    return `huong-dan-su-dung-${new Date().toISOString().slice(0, 10)}.pdf`;
  }

  // chờ Angular render xong vùng báo cáo rồi mới chụp
  private waitRender() {
    return new Promise((r) => setTimeout(r, 100));
  }

  /** Xem trước PDF trong cửa sổ, không tải xuống */
  async openPreview() {
    if (this.busy()) return;
    this.busy.set('preview');
    try {
      await this.waitRender();
      const { pdf, url } = await this.pdfSvc.preview(
        this.reportArea.nativeElement
      );
      this.releaseUrl();
      this.pdf = pdf;
      this.rawUrl = url;
      this.previewUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
    } catch (err) {
      console.error('Lỗi tạo bản xem trước:', err);
    } finally {
      this.busy.set(null);
    }
  }

  /** Tải PDF đang xem về máy */
  downloadPreview() {
    this.pdf?.save(this.fileName());
  }

  closePreview() {
    this.releaseUrl();
    this.previewUrl.set(null);
    this.pdf = null;
  }

  /** Xuất thẳng PDF về máy */
  async exportPdf() {
    if (this.busy()) return;
    this.busy.set('export');
    try {
      await this.waitRender();
      await this.pdfSvc.export(this.reportArea.nativeElement, this.fileName());
      this.done.set(true);
      setTimeout(() => this.done.set(false), 2000);
    } catch (err) {
      console.error('Lỗi xuất PDF:', err);
    } finally {
      this.busy.set(null);
    }
  }

  private releaseUrl() {
    if (this.rawUrl) {
      URL.revokeObjectURL(this.rawUrl);
      this.rawUrl = null;
    }
  }

  ngOnDestroy() {
    this.releaseUrl();
  }
}