import { Component, inject, OnInit } from '@angular/core';
import { DatePipe, KeyValuePipe } from '@angular/common';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList, IonSelect, IonSelectOption, IonTitle, IonToolbar, NavController } from '@ionic/angular/standalone';
import { add, heart, logOutOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { componentLabel } from '../../core/constants';
import { Recommendation, Test, TestRow } from '../../core/models';
import { ChartComponent } from './chart.component';
import { TestEntryModalComponent } from './test-entry-modal.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [DatePipe, KeyValuePipe, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList, IonSelect, IonSelectOption, IonTitle, IonToolbar, ChartComponent, TestEntryModalComponent],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.css'
})
export class DashboardPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly navCtrl = inject(NavController);
  tests: Test[] = [];
  recommendations: Recommendation[] = [];
  rows: TestRow[] = [];
  selected: Test | null = null;
  chartComponent = '';
  open = false;
  error = '';
  readonly label = componentLabel;
  readonly add = add;
  readonly heart = heart;
  readonly logOutOutline = logOutOutline;

  constructor() { addIcons({add, heart, logOutOutline}); }

  ngOnInit(): void { this.load(); }
  get current(): Test | undefined { return this.selected ?? this.tests[0]; }
  get activeRecommendation(): Recommendation | undefined { return this.recommendations.find(item => item.component === this.chartComponent); }
  recommendationFor(component: string): Recommendation | undefined { return this.recommendations.find(item => item.component === component); }
  objectKeys(values: Record<string, number>): string[] { return Object.keys(values); }
  isUsed(index: number, component: string): boolean { return this.rows.some((row, rowIndex) => rowIndex !== index && row.component === component); }
  load(): void {
    const token = this.auth.token()!;
    this.api.request<Test[]>('/tests', {token}).subscribe({next: value => this.tests = value, error: e => this.error = e.error?.error ?? 'Request failed'});
    this.api.request<Recommendation[]>('/recommendations').subscribe({
      next: value => {
        this.recommendations = value;
        if (!this.chartComponent && value.length) this.chartComponent = value[0].component;
        if (!this.rows.length && value.length) this.rows = [{component: value[0].component, value: ''}];
      }
    });
  }
  logout(): void {
    this.auth.logout();
    this.navCtrl.navigateRoot('/login', { animated: true, animationDirection: 'back' });
  }
  addRow(): void {
    const next = this.recommendations.map(r => r.component).find(component => !this.rows.some(row => row.component === component));
    if (next) this.rows = [...this.rows, {component: next, value: ''}];
  }
  updateRows(rows: TestRow[]): void { this.rows = rows; }
  save(): void {
    const values: Record<string, number> = {};
    this.rows.forEach(row => { if (row.value !== '') values[row.component] = Number(row.value); });
    this.api.request('/tests', {token: this.auth.token()!, body: {values}}).subscribe({
      next: () => {
        this.open = false;
        this.rows = this.recommendations.length ? [{component: this.recommendations[0].component, value: ''}] : [];
        this.load();
      },
      error: e => this.error = e.error?.error ?? 'Request failed'
    });
  }
}


