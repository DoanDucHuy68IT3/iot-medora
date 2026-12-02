import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService } from '../core/crud.service';
import { Medicine, MedicineDevice, MedicineDeviceRequest, MedicineRequest } from '../models/medicine.model';

@Injectable({ providedIn: 'root' })
export class MedicineService extends CrudService<Medicine, MedicineRequest> {
  constructor() { super('/api/medicines'); }
  getByUser(userId: number): Observable<Medicine[]> { return this.http.get<Medicine[]>(`${this.url}/user/${userId}`); }
}

@Injectable({ providedIn: 'root' })
export class MedicineDeviceService extends CrudService<MedicineDevice, MedicineDeviceRequest> {
  constructor() { super('/api/medicine-devices'); }
  getByMedicine(id: number): Observable<MedicineDevice[]> { return this.http.get<MedicineDevice[]>(`${this.url}/medicine/${id}`); }
  getByDevice(deviceId: string): Observable<MedicineDevice[]> { return this.http.get<MedicineDevice[]>(`${this.url}/device/${deviceId}`); }
}
