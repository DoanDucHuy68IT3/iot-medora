import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import Hls from 'hls.js';
import { catchError, of } from 'rxjs';

import { Camera } from '../../models/device.model';
import { DetectPersonLog, PersonCountLog } from '../../models/log.model';

import { AuthService } from '../../services/auth.service';
import { CameraService } from '../../services/device.service';
import { PersonCountLogService } from '../../services/log.service';
import { DetectPersonPythonService } from '../../services/detect-person-python.service';

import { IconComponent } from '../../shared/icon';

@Component({
  selector: 'app-ai-camera',
  standalone: true,
  imports: [
    FormsModule,
    IconComponent
  ],
  templateUrl: './ai-camera.html',
  styleUrl: './ai-camera.css'
})
export class AiCameraComponent implements OnInit, OnDestroy {
  @ViewChild('videoPlayer', { static: true })
  videoRef!: ElementRef<HTMLVideoElement>;

  @ViewChild('fileInput')
  fileInput?: ElementRef<HTMLInputElement>;

  private readonly authService = inject(AuthService);
  private readonly cameraApi = inject(CameraService);
  private readonly countApi = inject(PersonCountLogService);
  public readonly detectPythonApi = inject(DetectPersonPythonService);

  private readonly uid = this.authService.userId();

  cameras = signal<Camera[]>([]);
  logs = signal<DetectPersonLog[]>([]);
  counts = signal<PersonCountLog[]>([]);

  cameraId = signal('');
  msg = signal('');
  loadingImages = signal(false);
  imageError = signal('');

  // PAGINATION
  readonly pageSizeOptions = [8, 12, 24, 48];
  pageSize = signal(8);
  currentPage = signal(1);

  private readonly newestFirst = computed(() => [...this.logs()].reverse());

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.logs().length / this.pageSize()))
  );

  page = computed(() =>
    Math.min(Math.max(1, this.currentPage()), this.totalPages())
  );

  pagedLogs = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.newestFirst().slice(start, start + this.pageSize());
  });

  rangeStart = computed(() =>
    this.logs().length === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1
  );

  rangeEnd = computed(() =>
    Math.min(this.page() * this.pageSize(), this.logs().length)
  );

  pageNumbers = computed<(number | '...')[]>(() => {
    const total = this.totalPages();
    const current = this.page();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const result: (number | '...')[] = [1];
    const from = Math.max(2, current - 1);
    const to = Math.min(total - 1, current + 1);

    if (from > 2) {
      result.push('...');
    }

    for (let i = from; i <= to; i++) {
      result.push(i);
    }

    if (to < total - 1) {
      result.push('...');
    }

    result.push(total);
    return result;
  });

  file: File | null = null;
  latest = computed(() => this.logs().at(-1));

  private hls: Hls | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.loadCameras();
    this.loadLogs();

    this.pollTimer = setInterval(() => this.loadLogs(true), 5000);
  }

  ngOnDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }

    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  goToPage(p: number): void {
    const next = Math.min(Math.max(1, p), this.totalPages());
    this.currentPage.set(next);
  }

  setPageSize(size: number): void {
    this.pageSize.set(Number(size));
    this.currentPage.set(1);
  }

  loadCameras(): void {
    this.cameraApi
      .getByUser(this.uid)
      .pipe(catchError(() => of([] as Camera[])))
      .subscribe((cameras) => {
        this.cameras.set(cameras);
        const firstId = cameras[0]?.cameraId ?? 'imou';

        if (firstId) {
          this.updateCameraSelection(firstId);
        }
      });
  }

  img(log: DetectPersonLog): string {
    return this.detectPythonApi.imageUrl(log.imageUrl ?? log.image ?? '');
  }

  imageLoadError(event: Event, log: DetectPersonLog): void {
    console.error('Không load được ảnh:', this.img(log));
    const image = event.target as HTMLImageElement;
    image.style.display = 'none';
  }

  loadLogs(silent = false): void {
    if (!silent) {
      this.loadingImages.set(true);
    }

    this.imageError.set('');

    this.detectPythonApi.getByUser(this.uid).subscribe({
      next: (logs: DetectPersonLog[]) => {
        const sorted = [...logs].sort((a, b) => a.id - b.id);

        const oldKeys = this.logs().map((x) => x.imageUrl).join('|');
        const newKeys = sorted.map((x) => x.imageUrl).join('|');

        if (oldKeys !== newKeys) {
          this.logs.set(sorted);
        }

        this.loadingImages.set(false);
      },
      error: (error: unknown) => {
        console.error('GET ảnh Python thất bại:', error);

        if (!silent) {
          this.logs.set([]);
        }

        this.imageError.set('Không lấy được ảnh từ Python.');
        this.loadingImages.set(false);
      }
    });
  }

  loadCount(): void {
    const camera = this.cameraId();
    if (!camera) return;

    this.countApi.getByCamera(camera).subscribe({
      next: (logs) => this.counts.set(logs),
      error: () => this.counts.set([])
    });
  }

  initHlsStream(pathName: string): void {
    const videoElement = this.videoRef.nativeElement;
    const hlsUrl = `http://localhost:8888/${pathName}/index.m3u8`;

    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }

    if (videoElement.canPlayType('application/vnd.apple.mpegurl')) {
      videoElement.src = hlsUrl;
      videoElement.addEventListener('loadedmetadata', () => {
        videoElement.play().catch((error) => {
          console.log('Auto-play blocked:', error);
        });
      });
    } else if (Hls.isSupported()) {
      this.hls = new Hls();
      this.hls.loadSource(hlsUrl);
      this.hls.attachMedia(videoElement);

      this.hls.on(Hls.Events.MANIFEST_PARSED, () => {
        videoElement.play().catch((error) => {
          console.log('Auto-play blocked:', error);
        });
      });

      this.hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          console.error('Lỗi luồng HLS:', data);
        }
      });
    } else {
      console.error('Trình duyệt không hỗ trợ HLS.');
    }
  }

  updateCameraSelection(id: string): void {
    this.cameraId.set(id);
    this.loadCount();

    const pathName = id === 'imou' ? 'imou' : id;
    this.initHlsStream(pathName);
  }

  // ==========================================
  // CÁC HÀM NHẢY/CHUYỂN CAMERA MỚI THÊM VÀO
  // ==========================================

  /**
   * Chuyển sang camera tiếp theo trong danh sách
   */
  nextCamera(): void {
    const list = this.cameras();
    if (list.length === 0) return;

    const currentIndex = list.findIndex(c => c.cameraId === this.cameraId());
    const nextIndex = (currentIndex + 1) % list.length;
    const nextCam = list[nextIndex];

    if (nextCam) {
      this.updateCameraSelection(nextCam.cameraId);
    }
  }

  /**
   * Quay lại camera trước đó trong danh sách
   */
  prevCamera(): void {
    const list = this.cameras();
    if (list.length === 0) return;

    const currentIndex = list.findIndex(c => c.cameraId === this.cameraId());
    const prevIndex = (currentIndex - 1 + list.length) % list.length;
    const prevCam = list[prevIndex];

    if (prevCam) {
      this.updateCameraSelection(prevCam.cameraId);
    }
  }

  /**
   * Nhảy trực tiếp đến camera dựa theo chỉ mục (index) trong mảng
   */
  jumpToCameraIndex(index: number): void {
    const list = this.cameras();
    if (index >= 0 && index < list.length) {
      const cam = list[index];
      if (cam) {
        this.updateCameraSelection(cam.cameraId);
      }
    }
  }

  // ==========================================

  pick(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.file = input.files?.[0] ?? null;
    this.msg.set('');
  }

  upload(): void {
    const camera = this.cameraId();
    const selectedFile = this.file;

    if (!camera || !selectedFile) {
      this.msg.set('Vui lòng chọn camera và ảnh.');
      return;
    }

    this.msg.set('Đang tải ảnh...');

    this.detectPythonApi.upload(camera, this.uid, selectedFile).subscribe({
      next: () => {
        this.msg.set('Tải ảnh thành công.');
        this.loadLogs(true);
        this.currentPage.set(1);
        this.file = null;

        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      },
      error: (error: unknown) => {
        console.error('Upload Python thất bại:', error);
        this.msg.set('Tải ảnh thất bại.');
      }
    });
  }
}