import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { Mcu } from '../models/device.model';
import { Medicine, MedicineDevice } from '../models/medicine.model';
import { AuthService } from '../services/auth.service';
import { McuService } from '../services/device.service';
import { MedicineDeviceService, MedicineService } from '../services/medicine.service';
import { IconComponent } from '../shared/icon';

@Component({
  selector: 'app-servo',
  imports: [FormsModule, IconComponent],
  template: `
  <div class="page-content">
    <section class="page-intro"><div><h2>Điều khiển hộp thuốc</h2><p>Gán thuốc vào kênh servo (PCA9685) của từng thiết bị MCU.</p></div></section>
    <section class="servo-grid">
      <article class="panel"><div class="panel-head"><div><h2>Bộ điều khiển 16 kênh</h2><p>Chọn kênh để gán thuốc</p></div>
        <select [ngModel]="device()" (ngModelChange)="device.set($event); load()">@for (m of mcus(); track m.mcuId) { <option [value]="m.mcuId">{{ m.mcuId }} · {{ m.location }}</option> }</select></div>
        <div class="channel-grid">
          @for (i of pins; track i) {
            <button (click)="pin.set(i)" [class.selected]="pin() === i"><small>CH</small><b>{{ i < 10 ? '0' + i : i }}</b><span>{{ assigned(i) ? 'Đã gán' : 'Trống' }}</span></button>
          }
        </div></article>
      <article class="panel servo-control"><h2>Kênh CH{{ pin() }}</h2><p>Chọn thuốc để gán</p>
        <label class="field"><select [(ngModel)]="medicineId">@for (m of meds(); track m.id) { <option [ngValue]="m.id">{{ m.name }}</option> }</select></label><br />
        <button class="primary-button" (click)="assign()" [disabled]="!device() || !medicineId">Gán thuốc vào kênh</button></article>
    </section>
    <article class="panel table-panel"><div class="panel-head" style="padding:17px 17px 0"><div><h2>Lịch đã thiết lập</h2><p>{{ items().length }} cấu hình</p></div></div>
      <div class="servo-schedules">
        @for (it of items(); track it.id) {
          <div><time>CH{{ it.servoPin }}</time><span><i><app-icon name="pill" /></i><b>{{ medName(it.medicineId) }}</b></span><em>{{ it.deviceId }}</em><small></small>
            <button (click)="remove(it)"><app-icon name="trash" /></button></div>
        }
      </div></article>
  </div>`,
})
export class ServoComponent {
  private api = inject(MedicineDeviceService);
  private uid = inject(AuthService).userId();
  pins = Array.from({ length: 16 }, (_, i) => i);
  mcus = signal<Mcu[]>([]); meds = signal<Medicine[]>([]); items = signal<MedicineDevice[]>([]);
  device = signal(''); pin = signal(0); medicineId: number | null = null;
  assignedPins = computed(() => new Set(this.items().map((i) => i.servoPin)));

  constructor() {
    forkJoin({
      mcus: inject(McuService).getByUser(this.uid).pipe(catchError(() => of([] as Mcu[]))),
      meds: inject(MedicineService).getByUser(this.uid).pipe(catchError(() => of([] as Medicine[]))),
    }).subscribe(({ mcus, meds }) => {
      this.mcus.set(mcus); this.meds.set(meds);
      this.device.set(mcus[0]?.mcuId ?? ''); this.medicineId = meds[0]?.id ?? null;
      this.load();
    });
  }
  assigned(i: number) { return this.assignedPins().has(i); }
  medName(id: number) { return this.meds().find((m) => m.id === id)?.name ?? '#' + id; }
  load() {
    if (!this.device()) return;
    this.api.getByDevice(this.device()).subscribe({ next: (l) => this.items.set(l), error: () => this.items.set([]) });
  }
  assign() {
    this.api.create({ medicineId: this.medicineId!, deviceId: this.device(), servoPin: this.pin() }).subscribe(() => this.load());
  }
  remove(it: MedicineDevice) { this.api.delete(it.id).subscribe(() => this.load()); }
}
