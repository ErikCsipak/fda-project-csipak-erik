import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonContent, IonHeader, IonInput, IonModal, IonSelect, IonSelectOption, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { COMPONENTS, COMPONENT_NAMES } from '../../core/constants';
import { Recommendation, TestRow } from '../../core/models';

@Component({
  selector: 'app-test-entry-modal',
  standalone: true,
  imports: [FormsModule, IonButton, IonContent, IonHeader, IonInput, IonModal, IonSelect, IonSelectOption, IonTitle, IonToolbar],
  template: `
    <ion-modal [isOpen]="open()" (didDismiss)="close.emit()">
      <ng-template>
        <ion-header><ion-toolbar><ion-title>Új vérteszt</ion-title><ion-button slot="end" fill="clear" (click)="close.emit()">Bezárás</ion-button></ion-toolbar></ion-header>
        <ion-content class="modal-content">
          <p class="muted">Válaszd ki a komponenseket és add meg a mért értékeket.</p>
          @for (row of rows(); track $index; let i = $index) {
            <div class="value-row">
              <ion-select [value]="row.component" interface="popover" (ionChange)="change(i, 'component', $event.detail.value)">
                @for (component of components; track component) {
                  <ion-select-option [disabled]="isUsed(i, component)" [value]="component">{{ names[component] }}</ion-select-option>
                }
              </ion-select>
              <ion-input type="number" placeholder="Érték" [value]="row.value" (ionInput)="change(i, 'value', $event.detail.value ?? '')" />
              <span>{{ unit(row.component) }}</span>
            </div>
          }
          <ion-button fill="clear" [disabled]="rows().length >= 10" (click)="addRow.emit()">+ Add line</ion-button>
          <ion-button expand="block" (click)="save.emit()">Save bloodtest</ion-button>
        </ion-content>
      </ng-template>
    </ion-modal>
  `,
  styles: [`.modal-content { --background: #f8fafb; padding: 24px; } .value-row { display: grid; grid-template-columns: 1fr 110px 65px; gap: 9px; align-items: center; margin-bottom: 10px; } .value-row ion-select, .value-row ion-input { background: #fff; border: 1px solid var(--line); border-radius: 7px; min-height: 44px; } .value-row > span { color: var(--muted); font-size: 11px; }`]
})
export class TestEntryModalComponent {
  readonly open = input(false);
  readonly rows = input.required<TestRow[]>();
  readonly recommendations = input.required<Recommendation[]>();
  readonly close = output<void>();
  readonly addRow = output<void>();
  readonly save = output<void>();
  readonly components = COMPONENTS;
  readonly names = COMPONENT_NAMES;

  change(index: number, property: keyof TestRow, value: string): void {
    const next = this.rows().map((row, i) => i === index ? {...row, [property]: value} : row);
    this.rowsChange.emit(next);
  }
  readonly rowsChange = output<TestRow[]>();
  unit(component: string): string | undefined { return this.recommendations().find(item => item.component === component)?.unit; }
  isUsed(index: number, component: string): boolean { return this.rows().some((row, rowIndex) => rowIndex !== index && row.component === component); }
}
