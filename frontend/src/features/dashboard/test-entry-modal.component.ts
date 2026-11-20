import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonContent, IonHeader, IonIcon, IonInput, IonModal, IonSelect, IonSelectOption, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { trashOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';
import { componentLabel } from '../../core/constants';
import { Recommendation, TestRow } from '../../core/models';

@Component({
  selector: 'app-test-entry-modal',
  standalone: true,
  imports: [FormsModule, IonButton, IonContent, IonHeader, IonIcon, IonInput, IonModal, IonSelect, IonSelectOption, IonTitle, IonToolbar],
  template: `
    <ion-modal [isOpen]="open()" (didDismiss)="close.emit()">
      <ng-template>
        <ion-header><ion-toolbar><ion-title>{{ editing() ? 'Edit blood test' : 'New blood test' }}</ion-title><ion-button slot="end" fill="clear" (click)="close.emit()">Close</ion-button></ion-toolbar></ion-header>
        <ion-content class="modal-content">
          <p class="muted">Select the components and enter the measured values.</p>
          @for (row of rows(); track $index; let i = $index) {
            <div class="value-row">
              <ion-select [value]="row.component" interface="popover" (ionChange)="change(i, 'component', $event.detail.value)">
                @for (recommendation of recommendations(); track recommendation.component) {
                  <ion-select-option [disabled]="isUsed(i, recommendation.component)" [value]="recommendation.component">{{ label(recommendation.component) }}</ion-select-option>
                }
              </ion-select>
              <ion-input type="number" placeholder="Value" [value]="row.value" (ionInput)="change(i, 'value', $event.detail.value ?? '')" />
              <span>{{ unit(row.component) }}</span>
              @if (rows().length > 1) {
                <ion-button class="remove-line" fill="clear" aria-label="Remove line" (click)="removeRow.emit(i)">
                  <ion-icon slot="icon-only" [icon]="trashOutline"></ion-icon>
                </ion-button>
              }
            </div>
            @if (description(row.component); as text) {
              <p class="row-description">{{ text }}</p>
            }
          }
          <div class="modal-actions">
            <ion-button fill="outline" [disabled]="rows().length >= recommendations().length" (click)="addRow.emit()">+ Add line</ion-button>
            <ion-button (click)="save.emit()">{{ editing() ? 'Save changes' : 'Save bloodtest' }}</ion-button>
          </div>
        </ion-content>
      </ng-template>
    </ion-modal>
  `,
  styles: [`.modal-content {
    --background: #f8fafb;
    padding: 24px;
  }

  .modal-content::part(scroll) {
    margin: 16px;
  }

  .value-row {
    display: grid;
    grid-template-columns: 1fr 110px 65px 44px;
    gap: 9px;
    align-items: center;
    margin-bottom: 4px;
  }

  .value-row > span {
    color: var(--muted);
    font-size: 11px;
  }

  .remove-line {
    --padding-start: 8px;
    --padding-end: 8px;
    color: #d9535f;
    margin: 0;
  }

  .row-description {
    margin: 0 0 14px;
    font-size: 11px;
    color: var(--muted);
  }

  .modal-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 8px;
  }

  .modal-actions ion-button {
    margin: 0;
  }`]
})
export class TestEntryModalComponent {
  readonly open = input(false);
  readonly editing = input(false);
  readonly rows = input.required<TestRow[]>();
  readonly recommendations = input.required<Recommendation[]>();
  readonly close = output<void>();
  readonly addRow = output<void>();
  readonly save = output<void>();
  readonly removeRow = output<number>();
  readonly label = componentLabel;
  readonly trashOutline = trashOutline;

  constructor() { addIcons({trashOutline}); }

  change(index: number, property: keyof TestRow, value: string): void {
    const next = this.rows().map((row, i) => i === index ? {...row, [property]: value} : row);
    this.rowsChange.emit(next);
  }
  readonly rowsChange = output<TestRow[]>();
  unit(component: string): string | undefined { return this.recommendations().find(item => item.component === component)?.unit; }
  description(component: string): string | undefined { return this.recommendations().find(item => item.component === component)?.description; }
  isUsed(index: number, component: string): boolean { return this.rows().some((row, rowIndex) => rowIndex !== index && row.component === component); }
}
