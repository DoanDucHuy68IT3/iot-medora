import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService } from '../core/crud.service';
import { DetectPersonLog, PersonCountLog, PersonCountRequest, SensorLog, SensorLogRequest } from '../models/log.model';

@Injectable({ providedIn: 'root' })
export class SensorLogService extends CrudService<SensorLog, SensorLogRequest> {
  constructor() { super('/api/sensor-logs'); }
  getByMcu(mcuId: string): Observable<SensorLog[]> { return this.http.get<SensorLog[]>(`${this.url}/mcu/${mcuId}`); }
}

@Injectable({ providedIn: 'root' })
export class PersonCountLogService extends CrudService<PersonCountLog, PersonCountRequest> {
  constructor() { super('/api/person-count-logs'); }
  getByCamera(cameraId: string): Observable<PersonCountLog[]> { return this.http.get<PersonCountLog[]>(`${this.url}/camera/${cameraId}`); }
}

@Injectable({ providedIn: 'root' })
export class DetectPersonLogService extends CrudService<DetectPersonLog, FormData> {
  constructor() { super('/api/detect-person-logs'); }
  getByCamera(cameraId: string): Observable<DetectPersonLog[]> { return this.http.get<DetectPersonLog[]>(`${this.url}/camera/${cameraId}`); }
  getByUser(userId: number): Observable<DetectPersonLog[]> { return this.http.get<DetectPersonLog[]>(`${this.url}/user/${userId}`); }

  /** multipart/form-data: cameraId, userId, image */
  upload(cameraId: string, userId: number, image: File): Observable<DetectPersonLog> {
    const fd = new FormData();
    fd.append('cameraId', cameraId);
    fd.append('userId', String(userId));
    fd.append('image', image);
    return this.create(fd);
  }
}
