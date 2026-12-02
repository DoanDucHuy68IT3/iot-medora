import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './api.config';

/** Service CRUD dùng chung: T = thực thể, C = body tạo, U = body cập nhật */
export abstract class CrudService<T, C = Partial<T>, U = C> {
  protected http = inject(HttpClient);
  protected constructor(protected path: string) {}
  protected get url() { return `${API_URL}${this.path}`; }

  getAll(): Observable<T[]> { return this.http.get<T[]>(this.url); }
  getById(id: string | number): Observable<T> { return this.http.get<T>(`${this.url}/${id}`); }
  create(body: C): Observable<T> { return this.http.post<T>(this.url, body); }
  update(id: string | number, body: U): Observable<T> { return this.http.put<T>(`${this.url}/${id}`, body); }
  delete(id: string | number): Observable<void> { return this.http.delete<void>(`${this.url}/${id}`); }
}
