import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService } from '../core/crud.service';
import { UserHealth, UserHealthRequest } from '../models/user-health.model';

@Injectable({ providedIn: 'root' })
export class UserHealthService extends CrudService<UserHealth, UserHealthRequest> {
  constructor() { super('/api/user-health'); }
  getByUser(userId: number): Observable<UserHealth | UserHealth[]> {
    return this.http.get<UserHealth | UserHealth[]>(`${this.url}/user/${userId}`);
  }
}
