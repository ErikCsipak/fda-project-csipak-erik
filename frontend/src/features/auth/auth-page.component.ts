import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavController } from '@ionic/angular/standalone'; // Router helyett NavController
import { IonButton, IonContent, IonIcon, IonInput, IonItem, IonLabel } from '@ionic/angular/standalone';
import { heart, logInOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AuthResponse } from '../../core/models';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [FormsModule, IonButton, IonContent, IonIcon, IonInput, IonItem, IonLabel],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.css'
})
export class AuthPageComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly navCtrl = inject(NavController); // Injectáld a NavController-t

  readonly heart = heart;
  readonly logInOutline = logInOutline;
  register = false;
  email = '';
  password = '';
  error = '';

  constructor() {
    addIcons({ heart, logInOutline });
  }

  submit(): void {
    this.error = '';
    this.api.request<AuthResponse>(`/auth/${this.register ? 'register' : 'login'}`, {
      body: { email: this.email, password: this.password }
    }).subscribe({
      next: async (result) => {
        await this.auth.login(result.token);
        this.navCtrl.navigateRoot('/dashboard', { animated: true, animationDirection: 'forward' });
      },
      error: error => this.error = error.error?.error ?? 'A kérés sikertelen'
    });
  }
}