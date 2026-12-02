import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService } from '../core/crud.service';
import { Camera, CameraUpdate, Mcu, McuUpdate } from '../models/device.model';

@Injectable({ providedIn: 'root' })
export class McuService extends CrudService<Mcu, Mcu, McuUpdate> {
  constructor() { super('/api/devices-mcu'); }
  getByUser(userId: number): Observable<Mcu[]> { return this.http.get<Mcu[]>(`${this.url}/user/${userId}`); }
}

@Injectable({ providedIn: 'root' })
export class CameraService extends CrudService<Camera, Camera, CameraUpdate> {
  constructor() { super('/api/devices-camera'); }
  getByUser(userId: number): Observable<Camera[]> { return this.http.get<Camera[]>(`${this.url}/user/${userId}`); }
}
