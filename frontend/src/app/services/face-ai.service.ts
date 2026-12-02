
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_PYTHON_URL } from '../core/api.config';

export interface FaceAiRequest {
  userId: number;
  images: string[];
}

@Injectable({
  providedIn: 'root'
})
export class FaceAiService {

  private http = inject(HttpClient);

  private url = `${API_PYTHON_URL}/api/faces`;

  registerImages(
    userId: number,
    images: string[]
  ): Observable<any> {

    const body: FaceAiRequest = {
      userId,
      images
    };

    console.log('====================================');
    console.log('[FACE AI] Gửi ảnh sang Python');
    console.log('[FACE AI] URL:', this.url);
    console.log('[FACE AI] User ID:', userId);
    console.log('[FACE AI] Số lượng ảnh:', images.length);
    console.log('====================================');

    images.forEach((image, index) => {
      console.log(
        `[FACE AI] Image ${index + 1}:`,
        {
          length: image.length,
          preview: image.substring(0, 50) + '...'
        }
      );
    });

    return this.http.post(
      this.url,
      body
    ).pipe(
      tap({
        next: (res) => {
          console.log('[FACE AI] Response:', res);
        },
        error: (err) => {
          console.error('[FACE AI] Error:', err);
        }
      })
    );
  }
}
