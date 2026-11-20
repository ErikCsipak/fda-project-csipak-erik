import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  request<T>(path: string, options: { body?: unknown; token?: string; method?: 'GET' | 'POST' | 'PUT' | 'DELETE' } = {}): Observable<T> {
    let headers = new HttpHeaders({'Content-Type': 'application/json'});
    if (options.token) headers = headers.set('Authorization', `Bearer ${options.token}`);
    const method = options.method ?? (options.body === undefined ? 'GET' : 'POST');
    return this.http.request<T>(method, `${environment.apiUrl}${path}`, {
      body: options.body,
      headers
    });
  }
}
