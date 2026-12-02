import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';

import { Camera, Mcu } from '../../models/device.model';
import { FaceRequest } from '../../models/face.model';

import { AuthService } from '../../services/auth.service';
import { CameraService, McuService } from '../../services/device.service';
import { FaceAiService } from '../../services/face-ai.service';
import { FaceSpringService } from '../../services/face-spring.service';

import { IconComponent } from '../../shared/icon';
import { FaceCameraComponent } from '../face-camera.component';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [
    FormsModule,
    IconComponent,
    FaceCameraComponent
  ],
  templateUrl: './account.html',
  styleUrl: './account.css'
})
export class AccountComponent {
  auth = inject(AuthService);

  private faceAi = inject(FaceAiService);
  private faceSpring = inject(FaceSpringService);
  private mcuApi = inject(McuService);
  private camApi = inject(CameraService);

  mcus = signal<Mcu[]>([]);
  cameras = signal<Camera[]>([]);

  faceMsg = signal('');
  faceJson = '';

  mcuForm: Mcu = {
    mcuId: '',
    userId: this.auth.userId(),
    location: '',
    status: true
  };

  camForm: Camera = {
    cameraId: '',
    userId: this.auth.userId(),
    location: '',
    status: 1
  };

  showCameraModal = signal(false);

  constructor() {
    this.load();
  }

  load() {
    const uid = this.auth.userId();

    this.mcuApi
      .getByUser(uid)
      .pipe(catchError(() => of([] as Mcu[])))
      .subscribe((l) => this.mcus.set(l));

    this.camApi
      .getByUser(uid)
      .pipe(catchError(() => of([] as Camera[])))
      .subscribe((l) => this.cameras.set(l));
  }

  addMcu() {
    if (this.mcuForm.mcuId) {
      this.mcuApi.create({ ...this.mcuForm }).subscribe(() => {
        this.mcuForm.mcuId = '';
        this.load();
      });
    }
  }

  delMcu(m: Mcu) {
    this.mcuApi.delete(m.mcuId).subscribe(() => this.load());
  }

  addCam() {
    if (this.camForm.cameraId) {
      this.camApi.create({ ...this.camForm }).subscribe(() => {
        this.camForm.cameraId = '';
        this.load();
      });
    }
  }

  delCam(c: Camera) {
    this.camApi.delete(c.cameraId).subscribe(() => this.load());
  }

  onCaptureComplete(images: string[]) {
    this.showCameraModal.set(false);

    if (!images || images.length !== 4) {
      this.faceMsg.set('Vui lòng chụp đủ 4 ảnh khuôn mặt.');
      return;
    }

    const userId = this.auth.userId();
    this.faceMsg.set('Đang gửi 4 ảnh sang AI...');

    this.faceAi.registerImages(userId, images).subscribe({
      next: (pythonRes: any) => {
        const embedding = pythonRes?.embedding;

        if (!Array.isArray(embedding) || embedding.length === 0) {
          this.faceMsg.set('AI đã xử lý ảnh nhưng không nhận được embedding.');
          return;
        }

        this.faceMsg.set('AI xử lý thành công. Đang lưu embedding...');

        const springBody: FaceRequest = {
          userId,
          face: embedding
        };

        this.faceSpring.register(springBody).subscribe({
          next: () => {
            this.faceMsg.set('Đăng ký khuôn mặt thành công!');
          },
          error: (err) => {
            this.faceMsg.set(
              err?.error?.message ||
              err?.error?.detail ||
              'AI đã xử lý nhưng lưu embedding vào Spring thất bại.'
            );
          }
        });
      },
      error: (err) => {
        this.faceMsg.set(
          err?.error?.message ||
          err?.error?.detail ||
          'Đăng ký khuôn mặt bằng AI thất bại.'
        );
      }
    });
  }

  registerFace() {
    try {
      if (!this.faceJson.trim()) {
        this.faceMsg.set('Vui lòng nhập hoặc dán dữ liệu JSON.');
        return;
      }

      const v = JSON.parse(this.faceJson);
      const userId = this.auth.userId();

      const body: FaceRequest = Array.isArray(v[0])
        ? { userId, faces: v as number[][] }
        : { userId, face: v as number[] };

      this.faceSpring.register(body).subscribe({
        next: (res: any) => {
          this.faceMsg.set(res?.message || 'Đã gửi thành công.');
        },
        error: (err) => {
          this.faceMsg.set(err?.error?.message || 'Gửi thất bại.');
        }
      });
    } catch {
      this.faceMsg.set('JSON không hợp lệ.');
    }
  }
}