
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, tap } from 'rxjs';
import { FaceRequest } from '../models/face.model';
import { API_URL, API_PYTHON_URL } from '../core/api.config';

@Injectable({
  providedIn: 'root'
})
export class FaceService {
  private http = inject(HttpClient);

  private springUrl = `${API_URL}/api/faces`;
  private pythonUrl = `${API_PYTHON_URL}/api/faces`;

  // Spring giữ nguyên nhận FaceRequest, Python nhận raw images
  registerWithImages(
    body: FaceRequest,
    images: string[]
  ): Observable<unknown[]> {

    console.log('====================================');
    console.log('[FACE] Bắt đầu đăng ký khuôn mặt');
    console.log('[FACE] User ID:', body.userId);
    console.log('[FACE] Số lượng ảnh:', images.length);
    console.log('====================================');

    // ==============================
    // SPRING
    // ==============================

    console.log('[SPRING] URL:', this.springUrl);
    console.log('[SPRING] Request body:', body);

    const springRequest = this.http.post(
      this.springUrl,
      body
    ).pipe(
      tap({
        next: (res) => {
          console.log('[SPRING] Response:', res);
        },
        error: (err) => {
          console.error('[SPRING] Error:', err);
        }
      })
    );

    // ==============================
    // PYTHON
    // ==============================

    console.log('[PYTHON] URL:', this.pythonUrl);
    console.log('[PYTHON] Chuẩn bị gửi images...');

    images.forEach((image, index) => {
      console.log(
        `[PYTHON] Image ${index + 1}:`,
        {
          length: image.length,
          preview: image.substring(0, 50) + '...'
        }
      );
    });

    const pythonRequest = this.http.post(
      this.pythonUrl,
      {
        userId: body.userId,
        images
      }
    ).pipe(
      tap({
        next: (res) => {
          console.log('[PYTHON] Response:', res);
        },
        error: (err) => {
          console.error('[PYTHON] Error:', err);
        }
      })
    );

    // ==============================
    // KẾT QUẢ CHUNG
    // ==============================

    return forkJoin([
      springRequest,
      pythonRequest
    ]).pipe(
      tap({
        next: (res) => {
          console.log('====================================');
          console.log('[FACE] Hoàn tất cả Spring + Python');
          console.log('[FACE] Result:', res);
          console.log('====================================');
        },
        error: (err) => {
          console.error('====================================');
          console.error('[FACE] Đăng ký thất bại:', err);
          console.error('====================================');
        }
      })
    );
  }

  // Đăng ký embedding JSON thủ công
  register(body: FaceRequest): Observable<unknown> {

    console.log('[REGISTER] Gửi embedding JSON');
    console.log('[REGISTER] URL:', this.springUrl);
    console.log('[REGISTER] Body:', body);

    return this.http.post(
      this.springUrl,
      body
    ).pipe(
      tap({
        next: (res) => {
          console.log('[REGISTER] Response:', res);
        },
        error: (err) => {
          console.error('[REGISTER] Error:', err);
        }
      })
    );
  }
}
