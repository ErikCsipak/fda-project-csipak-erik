import { Component, ElementRef, OnDestroy, ViewChild, effect, input } from '@angular/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { Recommendation, Test } from '../../core/models';

Chart.register(...registerables);

@Component({
  selector: 'app-chart',
  standalone: true,
  template: `
    @if (!values.length) {
      <div class="empty-chart">No saved values for this component yet.</div>
    }
    <div class="chart" [hidden]="!values.length"><canvas #canvas></canvas></div>
  `,
  styles: [`
    .chart { height: 230px; }
    canvas { width: 100% !important; height: 100% !important; }
    .empty-chart { height: 180px; display: grid; place-items: center; color: var(--muted); }
  `]
})
export class ChartComponent implements OnDestroy {
  readonly tests = input.required<Test[]>();
  readonly component = input.required<string>();
  readonly recommendation = input<Recommendation>();
  @ViewChild('canvas') canvas?: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;

  get values(): Test[] {
    return this.tests().filter(test => test.values[this.component()] !== undefined).slice().reverse();
  }

  constructor() {
    effect(() => {
      this.tests();
      this.component();
      this.recommendation();
      queueMicrotask(() => this.render());
    });
  }

  private render(): void {
    if (!this.canvas) return;
    this.chart?.destroy();
    if (!this.values.length) return;

    const labels = this.values.map(test => new Date(test.createdAt).toLocaleDateString());
    const numbers = this.values.map(test => test.values[this.component()]);
    const low = this.recommendation()?.minimum;
    const high = this.recommendation()?.maximum;
    const pointColors = numbers.map(value =>
      low !== undefined && high !== undefined && (value < low || value > high) ? '#d9535f' : '#28a98e'
    );

    const config: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: this.component(),
            data: numbers,
            borderColor: '#28a98e',
            backgroundColor: '#28a98e',
            pointBackgroundColor: pointColors,
            pointBorderColor: pointColors,
            pointRadius: 4,
            tension: 0.25
          },
          ...(low !== undefined ? [{
            label: 'Minimum',
            data: labels.map(() => low),
            borderColor: '#9aa8b6',
            borderDash: [5, 5],
            pointRadius: 0
          }] : []),
          ...(high !== undefined ? [{
            label: 'Maximum',
            data: labels.map(() => high),
            borderColor: '#9aa8b6',
            borderDash: [5, 5],
            pointRadius: 0
          }] : [])
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } },
        scales: {
          y: { beginAtZero: false, ticks: { font: { size: 10 } } },
          x: { ticks: { font: { size: 10 }, maxTicksLimit: 6 } }
        }
      }
    };
    this.chart = new Chart(this.canvas.nativeElement, config);
  }

  ngOnDestroy(): void { this.chart?.destroy(); }
}
