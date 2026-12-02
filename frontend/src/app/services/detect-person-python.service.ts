import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DetectPersonLog } from '../models/log.model';

@Injectable({
  providedIn: 'root'
})
export class DetectPersonPythonService {

  private readonly API_URL =
    'http://localhost:9000/api/detect-person-logs';

  private readonly PYTHON_URL =
    'http://localhost:9000';

  constructor(private http: HttpClient) {}

  getByUser(userId: number): Observable<DetectPersonLog[]> {
    return this.http.get<DetectPersonLog[]>(
      `${this.API_URL}/user/${userId}`
    );
  }

  upload(
    cameraId: string,
    userId: number,
    image: File
  ): Observable<DetectPersonLog> {

    const form = new FormData();
    form.append('cameraId', cameraId);
    form.append('userId', String(userId));
    form.append('image', image);

    return this.http.post<DetectPersonLog>(this.API_URL, form);
  }

  imageUrl(path?: string | null): string {
    if (!path) {
      return '';
    }

    if (
      path.startsWith('http://') ||
      path.startsWith('https://') ||
      path.startsWith('data:')
    ) {
      return path;
    }

    return `${this.PYTHON_URL}/${path.replace(/^\/+/, '')}`;
  }
}