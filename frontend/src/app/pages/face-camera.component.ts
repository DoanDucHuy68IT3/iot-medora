  import { Component, ElementRef, output, signal, viewChild, OnDestroy } from '@angular/core';
  import { CommonModule } from '@angular/common';

  @Component({
    selector: 'app-face-camera',
    standalone: true,
    imports: [CommonModule],
    template: `
      <div class="face-camera-overlay">
        <div class="camera-modal">
          <h3>{{ currentStepTitle() }}</h3>
          <p class="instruction">{{ currentInstruction() }}</p>

          <!-- Khung hiển thị camera với tỉ lệ cân đối -->
          <div class="video-wrapper">
            <video #videoElement autoplay playsinline></video>
            <!-- Khung định vị khuôn mặt (Overlay) -->
            <div class="face-guide-frame"></div>
          </div>

          <div class="progress-indicator">
            Ảnh đã chụp: {{ capturedImages.length }}/4
          </div>

          <div class="modal-actions">
            <button class="primary-button" (click)="captureNextStep()" [disabled]="isCapturing">
              {{ capturedImages.length === 3 ? 'Hoàn tất' : 'Chụp góc này' }}
            </button>
            <button class="secondary-button" (click)="close.emit()">Hủy</button>
          </div>
          
          <canvas #canvasElement style="display: none;"></canvas>
        </div>
      </div>
    `,
    styles: [`
      .face-camera-overlay {
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.7); display: flex; justify-content: center; align-items: center; z-index: 1000;
      }
      .camera-modal {
        background: #fff; padding: 24px; border-radius: 12px; width: 360px; text-align: center;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
      }
      .video-wrapper {
        width: 100%; height: 260px; background: #000; border-radius: 8px; overflow: hidden;
        position: relative; margin: 12px 0; display: flex; justify-content: center; align-items: center;
      }
      video {
        width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1);
      }
      .face-guide-frame {
        position: absolute; width: 160px; height: 210px; border: 2px dashed rgba(255,255,255,0.7);
        border-radius: 50%; pointer-events: none;
      }
      .instruction { font-size: 14px; color: #666; margin-bottom: 8px; }
      .progress-indicator { font-weight: bold; color: #007bff; margin-bottom: 12px; }
      .modal-actions { display: flex; gap: 8px; justify-content: center; }
      .secondary-button { background: #e0e0e0; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; }
    `]
  })
  export class FaceCameraComponent implements OnDestroy {
    // Output trả về danh sách 4 ảnh dạng Base64 khi chụp xong
    complete = output<string[]>();
    close = output<void>();

    videoElement = viewChild.required<ElementRef<HTMLVideoElement>>('videoElement');
    canvasElement = viewChild.required<ElementRef<HTMLCanvasElement>>('canvasElement');

    private mediaStream: MediaStream | null = null;
    isCapturing = false;
    capturedImages: string[] = [];

    steps = [
      { title: 'Bước 1/4: Nhìn thẳng', desc: 'Giữ khuôn mặt ở chính giữa khung hình và nhìn thẳng.' },
      { title: 'Bước 2/4: Quay sang trái', desc: 'Từ từ quay mặt nhẹ sang bên trái.' },
      { title: 'Bước 3/4: Quay sang phải', desc: 'Từ từ quay mặt nhẹ sang bên phải.' },
      { title: 'Bước 4/4: Ngẩng lên / Cúi xuống', desc: 'Hơi ngẩng cằm lên hoặc cúi xuống một chút.' }
    ];

    currentStepIndex = signal(0);
    currentStepTitle = signal(this.steps[0].title);
    currentInstruction = signal(this.steps[0].desc);

    constructor() {
      this.startCamera();
    }

    async startCamera() {
      try {
        this.mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
        });
        setTimeout(() => {
          const video = this.videoElement().nativeElement;
          if (video) video.srcObject = this.mediaStream;
        }, 50);
      } catch (err) {
        console.error('Không mở được camera:', err);
        alert('Không thể truy cập camera.');
        this.close.emit();
      }
    }

    captureNextStep() {
      const video = this.videoElement().nativeElement;
      const canvas = this.canvasElement().nativeElement;

      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const base64Img = canvas.toDataURL('image/jpeg', 0.9);
        this.capturedImages.push(base64Img);

        const nextIndex = this.capturedImages.length;
        if (nextIndex < 4) {
          this.currentStepIndex.set(nextIndex);
          this.currentStepTitle.set(this.steps[nextIndex].title);
          this.currentInstruction.set(this.steps[nextIndex].desc);
        } else {
          // Đã đủ 4 ảnh -> Dừng camera và trả kết quả về component cha
          this.stopCamera();
          this.complete.emit(this.capturedImages);
        }
      }
    }

    stopCamera() {
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach(track => track.stop());
        this.mediaStream = null;
      }
    }

    ngOnDestroy() {
      this.stopCamera();
    }
  }