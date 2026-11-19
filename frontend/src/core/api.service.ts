import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  request<T>(path: string, options: { body?: unknown; token?: string } = {}): Observable<T> {
    let headers = new HttpHeaders({'Content-Type': 'application/json'});
    if (options.token) headers = headers.set('Authorization', `Bearer ${options.token}`);
    return this.http.request<T>(options.body === undefined ? 'GET' : 'POST', `${environment.apiUrl}${path}`, {
      body: options.body,
      headers
    });
  }
}
