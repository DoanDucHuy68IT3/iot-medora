import { Component, computed, input } from '@angular/core';
import { SensorLog } from '../models/log.model';

@Component({
  selector: 'app-sensor-chart',
  template: `
  <article class="panel chart-panel">
    <div class="panel-head"><div><h2>Chỉ số sức khỏe</h2><p>Dữ liệu từ cảm biến ({{ logs().length }} bản ghi)</p></div></div>
    <div class="chart-legend"><span><i class="temp"></i>Nhiệt độ</span><span><i class="humid"></i>Độ ẩm</span><span><i class="pulse"></i>Nhịp tim</span></div>
    <div class="main-chart">
      <div class="y-labels"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>
      <svg viewBox="0 0 760 220" preserveAspectRatio="none">
        @for (y of [20, 65, 110, 155, 200]; track y) { <line x1="0" x2="760" [attr.y1]="y" [attr.y2]="y" class="grid-line" /> }
        <polyline [attr.points]="temp()" class="chart-line temperature" />
        <polyline [attr.points]="humid()" class="chart-line humidity" />
        <polyline [attr.points]="heart()" class="chart-line heartbeat" />
      </svg>
    </div>
  </article>`,
})
export class SensorChartComponent {
  logs = input<SensorLog[]>([]);
  private line(sel: (l: SensorLog) => number) {
    const d = this.logs();
    if (d.length < 2) return '';
    return d.map((l, i) => `${(i / (d.length - 1)) * 760},${200 - Math.min(Math.max(sel(l), 0), 100) * 1.8}`).join(' ');
  }
  temp = computed(() => this.line((l) => l.temperature));
  humid = computed(() => this.line((l) => l.humidity));
  heart = computed(() => this.line((l) => l.heart));
}
