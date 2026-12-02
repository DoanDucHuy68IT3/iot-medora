
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { FaceRequest } from '../models/face.model';
import { API_URL } from '../core/api.config';

@Injectable({
  providedIn: 'root'
})
export class FaceSpringService {

  private http = inject(HttpClient);

  private url = `${API_URL}/api/faces`;

  // Đăng ký 1 embedding
  register(body: FaceRequest): Observable<unknown> {

    console.log('====================================');
    console.log('[FACE SPRING] Đăng ký 1 embedding');
    console.log('[FACE SPRING] URL:', this.url);
    console.log('[FACE SPRING] Body:', body);
    console.log('====================================');

    return this.http.post(
      this.url,
      body
    ).pipe(
      tap({
        next: (res) => {
          console.log('[FACE SPRING] Response:', res);
        },
        error: (err) => {
          console.error('[FACE SPRING] Error:', err);
        }
      })
    );
  }

  // Đăng ký 4 embedding
  registerFaces(
    userId: number,
    faces: number[][]
  ): Observable<unknown> {

    const body: FaceRequest = {
      userId,
      faces
    };

    console.log('====================================');
    console.log('[FACE SPRING] Đăng ký 4 embedding');
    console.log('[FACE SPRING] URL:', this.url);
    console.log('[FACE SPRING] User ID:', userId);
    console.log('[FACE SPRING] Số embedding:', faces.length);
    console.log('====================================');

    return this.http.post(
      this.url,
      body
    ).pipe(
      tap({
        next: (res) => {
          console.log('[FACE SPRING] Response:', res);
        },
        error: (err) => {
          console.error('[FACE SPRING] Error:', err);
        }
      })
    );
  }
}
