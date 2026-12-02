import { Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Medicine as MedicineModel, MedicineRequest } from '../../models/medicine.model';
import { AuthService } from '../../services/auth.service';
import { MedicineService } from '../../services/medicine.service';
import { MedicineAiService } from '../../services/medicine-ai.service';
import { ReportPdfService } from '../../services/report-pdf.service';
import { IconComponent } from '../../shared/icon';

@Component({
  selector: 'app-medicine',
  standalone: true,
  imports: [FormsModule, IconComponent],
  templateUrl: './medicine.html',
  styleUrl: './medicine.css',
})
export class MedicineComponent {
  private api = inject(MedicineService);
  private ai = inject(MedicineAiService);
  private pdfSvc = inject(ReportPdfService);
  private uid = inject(AuthService).userId();

  @ViewChild('reportArea') reportArea!: ElementRef<HTMLElement>;

  meds = signal<MedicineModel[]>([]);
  query = signal('');
  show = signal(false);

  // ===== PDF =====
  today = new Date().toLocaleDateString('vi-VN');
  exporting = signal(false);
  done = signal(false);

  editing: MedicineModel | null = null;
  f: MedicineRequest = this.blank();

  filtered = computed(() =>
    this.meds().filter((m) =>
      m.name.toLowerCase().includes(this.query().toLowerCase())
    )
  );

  // Lịch uống sắp xếp theo giờ
  schedule = computed(() =>
    [...this.meds()].sort((a, b) => a.dosageTime.localeCompare(b.dosageTime))
  );

  expiring = computed(() =>
    this.meds().filter((m) => this.isExpiring(m)).length
  );

  next = computed(() => {
    const now = new Date().toTimeString().slice(0, 5);

    const n = this.meds()
      .map((m) => m.dosageTime.slice(0, 5))
      .sort()
      .find((t) => t >= now);

    return n ?? '--:--';
  });

  constructor() {
    this.load();
  }

  load() {
    this.api.getByUser(this.uid).subscribe({
      next: (l) => this.meds.set(l),
      error: () => this.meds.set([])
    });
  }

  async exportPdf() {
    if (this.exporting() || !this.meds().length) return;
    this.exporting.set(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      await this.pdfSvc.export(
        this.reportArea.nativeElement,
        `lich-uong-thuoc-${date}.pdf`
      );

      this.done.set(true);
      setTimeout(() => this.done.set(false), 2000);
    } catch (err) {
      console.error('Lỗi xuất PDF:', err);
    } finally {
      this.exporting.set(false);
    }
  }

  blank(): MedicineRequest {
    return {
      userId: this.uid,
      name: '',
      dosageQuantity: 1,
      dosageTime: '08:00',
      endTime: '09:00',
      expiryDate: '',
      description: ''
    };
  }

  // Chuẩn hóa "HH:mm" -> "HH:mm:ss"
  private toFullTime(t: string): string {
    return t && t.length === 5 ? t + ':00' : t;
  }

  isExpiring(m: MedicineModel) {
    return (
      !!m.expiryDate &&
      new Date(m.expiryDate).getTime() - Date.now() < 30 * 86400000
    );
  }

  open(m?: MedicineModel) {
    this.editing = m ?? null;

    this.f = m
      ? {
          userId: m.userId,
          name: m.name,
          dosageQuantity: m.dosageQuantity,
          dosageTime: m.dosageTime.slice(0, 5),
          endTime: (m.endTime ?? '').slice(0, 5),
          expiryDate: m.expiryDate,
          description: m.description
        }
      : this.blank();

    this.show.set(true);
  }

  save() {
    const body: MedicineRequest = {
      ...this.f,
      dosageTime: this.toFullTime(this.f.dosageTime),
      endTime: this.toFullTime(this.f.endTime)
    };

    const req = this.editing
      ? this.api.update(this.editing.id, body)
      : this.api.create(body);

    req.subscribe(() => {
      this.show.set(false);
      this.load();

      // Push lịch thuốc sang Python
      this.ai
        .pushSchedule({
          userId: this.uid,
          medicines: [
            {
              medicineId: this.editing?.id ?? 0,
              name: body.name,
              dosageQuantity: body.dosageQuantity,
              dosageTime: body.dosageTime,
              endTime: body.endTime,
              expiryDate: body.expiryDate,
              description: body.description,
              deviceId: '',
              servoPin: 0
            }
          ]
        })
        .subscribe({
          next: (res) => console.log('[PYTHON] Push schedule OK:', res),
          error: (err) => console.error('[PYTHON] Push schedule error:', err)
        });
    });
  }

  remove(m: MedicineModel) {
    if (confirm(`Xóa ${m.name}?`)) {
      this.api.delete(m.id).subscribe(() => this.load());
    }
  }
}