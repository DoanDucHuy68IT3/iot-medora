import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_PYTHON_URL } from '../core/api.config';

export interface PythonMedicine {
  medicineId: number;
  name: string;
  dosageQuantity: number;
  dosageTime: string;
  endTime: string;
  expiryDate: string;
  description: string;
  deviceId: string;
  servoPin: number;
}

export interface PythonScheduleRequest {
  userId: number;
  medicines: PythonMedicine[];
}

@Injectable({ providedIn: 'root' })
export class MedicineAiService {

  private url = `${API_PYTHON_URL}/api/medicine`;

  constructor(private http: HttpClient) {}

  pushSchedule(
    data: PythonScheduleRequest
  ): Observable<any> {
    return this.http.post(
      `${this.url}/schedule`,
      data
    );
  }
}