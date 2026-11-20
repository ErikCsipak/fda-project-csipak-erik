import { Component, inject, OnInit } from '@angular/core';
import { DatePipe, KeyValuePipe } from '@angular/common';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList, IonSelect, IonSelectOption, IonTitle, IonToolbar, NavController } from '@ionic/angular/standalone';
import { add, createOutline, heart, logOutOutline, trashOutline } from 'ionicons/icons';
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
  editingId: number | null = null;
  error = '';
  readonly label = componentLabel;
  readonly add = add;
  readonly heart = heart;
  readonly logOutOutline = logOutOutline;
  readonly createOutline = createOutline;
  readonly trashOutline = trashOutline;

  constructor() { addIcons({add, heart, logOutOutline, createOutline, trashOutline}); }

  ngOnInit(): void { this.load(); }
  get current(): Test | undefined { return this.selected ?? this.tests[0]; }
  get activeRecommendation(): Recommendation | undefined { return this.recommendations.find(item => item.component === this.chartComponent); }
  recommendationFor(component: string): Recommendation | undefined { return this.recommendations.find(item => item.component === component); }
  objectKeys(values: Record<string, number>): string[] { return Object.keys(values); }
  isUsed(index: number, component: string): boolean { return this.rows.some((row, rowIndex) => rowIndex !== index && row.component === component); }
  load(): void {
    const token = this.auth.token()!;
    this.api.request<Test[]>('/tests', {token}).subscribe({
      next: value => {
        this.tests = value;
        if (this.selected) this.selected = value.find(test => test.id === this.selected?.id) ?? value[0] ?? null;
        else if (value.length) this.selected = value[0];
      },
      error: e => this.error = e.error?.error ?? 'Request failed'
    });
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
  removeRow(index: number): void {
    this.rows = this.rows.filter((_, rowIndex) => rowIndex !== index);
  }
  save(): void {
    const values: Record<string, number> = {};
    this.rows.forEach(row => { if (row.value !== '') values[row.component] = Number(row.value); });
    const editing = this.editingId !== null;
    const path = editing ? `/tests/${this.editingId}` : '/tests';
    this.api.request(path, {token: this.auth.token()!, method: editing ? 'PUT' : 'POST', body: {values}}).subscribe({
      next: () => {
        this.open = false;
        this.editingId = null;
        this.rows = this.recommendations.length ? [{component: this.recommendations[0].component, value: ''}] : [];
        this.load();
      },
      error: e => this.error = e.error?.error ?? 'Request failed'
    });
  }
  openAdd(): void {
    this.editingId = null;
    this.rows = this.recommendations.length ? [{component: this.recommendations[0].component, value: ''}] : [];
    this.open = true;
  }
  openEdit(test: Test): void {
    this.editingId = test.id;
    this.rows = Object.entries(test.values).map(([component, value]) => ({component, value: String(value)}));
    this.open = true;
  }
  closeModal(): void {
    this.open = false;
    this.editingId = null;
  }
  deleteTest(test: Test): void {
    if (!window.confirm('Do you really want to delete this bloodtest?')) return;
    this.api.request(`/tests/${test.id}`, {token: this.auth.token()!, method: 'DELETE'}).subscribe({
      next: () => {
        if (this.selected?.id === test.id) this.selected = null;
        this.load();
      },
      error: e => this.error = e.error?.error ?? 'Request failed'
    });
  }
}
