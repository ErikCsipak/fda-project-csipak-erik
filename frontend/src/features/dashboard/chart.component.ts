import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Recommendation, Test } from '../../core/models';

@Component({
  selector: 'app-chart',
  standalone: true,
  imports: [DatePipe],
  template: `
    @if (!values.length) {
      <div class="empty-chart">Ehhez a komponenshez még nincs elmentett érték.</div>
    } @else {
      <div class="chart">
        <div class="chart-y"><span>{{ max.toFixed(1) }}</span><span>{{ ((max + min) / 2).toFixed(1) }}</span><span>{{ min.toFixed(1) }}</span></div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline [attr.points]="points" fill="none" stroke="#28a98e" stroke-width="1.5" />
          @for (value of values; track value.id; let i = $index) {
            <circle [attr.cx]="x(i)" [attr.cy]="y(value.values[component()])" r="2.2"
              [class.out-range]="recommendation() && (value.values[component()] < low || value.values[component()] > high)" />
          }
        </svg>
        <div class="chart-x"><span>{{ values[0].createdAt | date }}</span><span>{{ values[values.length - 1].createdAt | date }}</span></div>
      </div>
    }
  `,
  styles: [`
    .chart { height: 230px; display: grid; grid-template-columns: 40px 1fr; grid-template-rows: 1fr 24px; gap: 0 10px; }
    svg { width: 100%; height: 100%; background: linear-gradient(#eaf8f4 0 1px, transparent 1px) 0 0/100% 33.33%; overflow: visible; }
    circle { fill: #fff; stroke: var(--mint-dark); stroke-width: 1.3; }
    circle.out-range { fill: #d9535f; stroke: #d9535f; }
    .chart-y, .chart-x { display: flex; justify-content: space-between; color: #9aa8b6; font-size: 10px; }
    .chart-y { flex-direction: column; align-items: end; }
    .chart-x { grid-column: 2; }
    .empty-chart { height: 180px; display: grid; place-items: center; color: var(--muted); }
  `]
})
export class ChartComponent {
  readonly tests = input.required<Test[]>();
  readonly component = input.required<string>();
  readonly recommendation = input<Recommendation>();

  get values(): Test[] {
    return this.tests().filter(test => test.values[this.component()] !== undefined).slice().reverse();
  }
  get min(): number { return Math.min(...this.values.map(test => test.values[this.component()])); }
  get max(): number { return Math.max(...this.values.map(test => test.values[this.component()])); }
  get low(): number { return this.recommendation()?.minimum ?? this.min; }
  get high(): number { return this.recommendation()?.maximum ?? this.max; }
  get range(): number { return Math.max(this.max, this.high) - Math.min(this.min, this.low) || 1; }
  x(index: number): number { return index / Math.max(this.values.length - 1, 1) * 100; }
  y(value: number): number { return 100 - (value - Math.min(this.min, this.low)) / this.range * 100; }
  get points(): string { return this.values.map((test, index) => `${this.x(index)},${this.y(test.values[this.component()])}`).join(' '); }
}
