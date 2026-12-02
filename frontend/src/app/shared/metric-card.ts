import { Component, computed, input } from '@angular/core';
import { IconComponent, IconName } from './icon';

@Component({
  selector: 'app-metric-card',
  imports: [IconComponent],
  template: `
  <article class="metric-card">
    <div class="metric-head"><span class="metric-icon" [class]="'metric-icon ' + color()"><app-icon [name]="icon()" /></span><span class="status-chip"><i></i>{{ status() }}</span></div>
    <p>{{ title() }}</p>
    <div class="metric-value">{{ value() ?? '--' }}<small>{{ unit() }}</small></div>
    <div class="mini-chart">
      <svg viewBox="0 0 180 42" preserveAspectRatio="none">
        <polygon [attr.points]="pts() + ' 180,42 0,42'" [class]="'area ' + color()" />
        <polyline [attr.points]="pts()" [class]="'line ' + color()" vector-effect="non-scaling-stroke" />
      </svg>
    </div>
    <div class="metric-foot"><span>{{ series().length }} lần đo gần nhất</span></div>
  </article>`,
})
export class MetricCardComponent {
  title = input(''); value = input<string | number | null>(null); unit = input('');
  status = input('Bình thường'); icon = input<IconName>('activity'); color = input('blue');
  series = input<number[]>([]);
  pts = computed(() => {
    const s = this.series();
    if (s.length < 2) return '';
    const mn = Math.min(...s), r = Math.max(...s) - mn || 1;
    return s.map((v, i) => `${(i / (s.length - 1)) * 180},${36 - ((v - mn) / r) * 30}`).join(' ');
  });
}
