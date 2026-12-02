import { Component, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { Mcu } from '../models/device.model';
import { SensorLog } from '../models/log.model';
import { Medicine, MedicineDevice } from '../models/medicine.model';
import { AuthService } from '../services/auth.service';
import { McuService } from '../services/device.service';
import { GeminiService, GeminiTurn } from '../services/germini.service';
import { SensorLogService } from '../services/log.service';
import { MedicineDeviceService, MedicineService } from '../services/medicine.service';
import { IconComponent } from '../shared/icon';

interface ChatMessage {
  id: number;
  role: 'user' | 'ai';
  text: string;
  time: string;
}

@Component({
  selector: 'app-chatbox',
  imports: [IconComponent, FormsModule],
  styles: [`
    :host { display: block; height: 100%; }
    .chat { display: flex; flex-direction: column; height: 100%; max-height: calc(100vh - 96px);
      background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }

    .chat-head { display: flex; align-items: center; gap: 12px; padding: 14px 18px; border-bottom: 1px solid #e2e8f0; }
    .avatar { display: grid; place-items: center; width: 38px; height: 38px; flex: none; border-radius: 50%; background: #0f766e; color: #fff; }
    .chat-head h2 { margin: 0; font-size: 15px; font-weight: 600; }
    .chat-head p { margin: 0; font-size: 12px; color: #64748b; }
    .clear { margin-left: auto; border: 0; background: transparent; color: #64748b; font-size: 12.5px; cursor: pointer; padding: 6px 10px; border-radius: 8px; }
    .clear:hover { background: #f1f5f9; color: #0f172a; }

    .stats { display: flex; align-items: center; gap: 8px; padding: 10px 18px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; overflow-x: auto; }
    .stat { flex: none; padding: 6px 12px; border-radius: 999px; background: #fff; border: 1px solid #e2e8f0; font-size: 12.5px; color: #475569; }
    .stat b { color: #0f172a; margin-left: 4px; }
    .pick { flex: none; padding: 6px 10px; border: 1px solid #cbd5e1; border-radius: 999px; font: inherit; font-size: 12.5px; background: #fff; max-width: 220px; }
    .pick:focus-visible { outline: 2px solid #0f766e; outline-offset: 2px; }

    .messages { flex: 1; overflow-y: auto; padding: 20px 18px; display: flex; flex-direction: column; gap: 14px; scroll-behavior: smooth; }
    .row { display: flex; gap: 10px; max-width: 78%; }
    .row.user { align-self: flex-end; flex-direction: row-reverse; }
    .row.ai { align-self: flex-start; }
    .bubble { padding: 10px 14px; border-radius: 16px; font-size: 14px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
    .ai .bubble { background: #f1f5f9; color: #0f172a; border-top-left-radius: 4px; }
    .user .bubble { background: #0f766e; color: #fff; border-top-right-radius: 4px; }
    .time { display: block; margin-top: 4px; font-size: 11px; color: #94a3b8; }
    .user .time { text-align: right; }
    .mini-avatar { width: 28px; height: 28px; flex: none; border-radius: 50%; display: grid; place-items: center; background: #0f766e; color: #fff; }

    .typing { display: inline-flex; gap: 4px; padding: 14px; }
    .typing i { width: 6px; height: 6px; border-radius: 50%; background: #94a3b8; animation: blink 1.1s infinite ease-in-out; }
    .typing i:nth-child(2) { animation-delay: .15s; }
    .typing i:nth-child(3) { animation-delay: .3s; }
    @keyframes blink { 0%, 80%, 100% { opacity: .25; } 40% { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .typing i { animation: none; opacity: .6; } .messages { scroll-behavior: auto; } }

    .suggestions { display: flex; flex-wrap: wrap; gap: 8px; padding: 0 18px 12px; }
    .suggestions button { border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 999px; padding: 7px 14px; font-size: 13px; cursor: pointer; }
    .suggestions button:hover { border-color: #0f766e; color: #0f766e; background: #f0fdfa; }

    .composer { display: flex; align-items: flex-end; gap: 10px; padding: 12px 18px 16px; border-top: 1px solid #e2e8f0; }
    .composer textarea { flex: 1; resize: none; max-height: 120px; min-height: 42px; padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 14px; font: inherit; font-size: 14px; line-height: 1.4; outline: none; }
    .composer textarea:focus-visible { border-color: #0f766e; box-shadow: 0 0 0 3px rgba(15, 118, 110, .18); }
    .send { display: grid; place-items: center; width: 42px; height: 42px; flex: none; border: 0; border-radius: 50%; background: #0f766e; color: #fff; cursor: pointer; }
    .send:disabled { background: #cbd5e1; cursor: not-allowed; }
    .send:focus-visible, .clear:focus-visible, .suggestions button:focus-visible { outline: 2px solid #0f766e; outline-offset: 2px; }
    @media (max-width: 640px) { .row { max-width: 92%; } }
  `],
  template: `
  <div class="page-content">
    <section class="chat">
      <header class="chat-head">
        <span class="avatar"><app-icon name="activity" /></span>
        <div>
          <h2>Trợ lý bảo quản thuốc</h2>
          <p>Hỏi Gemini về nhiệt độ, độ ẩm và cách bảo quản thuốc</p>
        </div>
        <button class="clear" type="button" (click)="reset()">Cuộc trò chuyện mới</button>
      </header>

      <div class="stats">
        <select class="pick" [ngModel]="medicineId()" (ngModelChange)="selectMedicine($event)" aria-label="Chọn thuốc">
          <option [ngValue]="null">Chọn thuốc (tuỳ chọn)</option>
          @for (m of medicines(); track m.id) {
            <option [ngValue]="m.id">{{ medicineName(m) }}</option>
          }
        </select>
        <span class="stat">Nhiệt độ<b>{{ last()?.temperature ?? '--' }}°C</b></span>
        <span class="stat">Độ ẩm<b>{{ last()?.humidity ?? '--' }}%</b></span>
        <span class="stat">Số bản ghi<b>{{ scopedLogs().length }}</b></span>
      </div>

      <div class="messages" #scroller>
        @for (m of messages(); track m.id) {
          <div class="row" [class.user]="m.role === 'user'" [class.ai]="m.role === 'ai'">
            @if (m.role === 'ai') { <span class="mini-avatar"><app-icon name="activity" /></span> }
            <div>
              <div class="bubble">{{ m.text }}</div>
              <small class="time">{{ m.time }}</small>
            </div>
          </div>
        }
        @if (thinking()) {
          <div class="row ai">
            <span class="mini-avatar"><app-icon name="activity" /></span>
            <div class="bubble typing" aria-label="AI đang trả lời"><i></i><i></i><i></i></div>
          </div>
        }
      </div>

      @if (messages().length <= 1 && !thinking()) {
        <div class="suggestions">
          @for (s of suggestions; track s) {
            <button type="button" (click)="send(s)">{{ s }}</button>
          }
        </div>
      }

      <div class="composer">
        <textarea rows="1" [(ngModel)]="draft" placeholder="Ví dụ: Thuốc này cần bảo quản như thế nào?"
                  (keydown.enter)="onEnter($event)" aria-label="Nhập câu hỏi cho trợ lý"></textarea>
        <button class="send" type="button" [disabled]="!draft.trim() || thinking()" (click)="send()" aria-label="Gửi">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4 20-7Z" />
          </svg>
        </button>
      </div>
    </section>
  </div>`,
})
export class ChatboxComponent {
  private gemini = inject(GeminiService);
  private medicineDevSvc = inject(MedicineDeviceService);

  @ViewChild('scroller') scroller!: ElementRef<HTMLElement>;

  // ===== Dữ liệu =====
  logs = signal<SensorLog[]>([]);
  medicines = signal<Medicine[]>([]);
  medicineId = signal<number | null>(null);
  /** id thiết bị (mcu) gắn với thuốc đang chọn; rỗng = dùng toàn bộ bản ghi */
  linkedDeviceIds = signal<Set<string>>(new Set());

  scopedLogs = computed(() => {
    const ids = this.linkedDeviceIds();
    const all = this.logs();
    return ids.size ? all.filter((l) => ids.has(String(l.mcuId))) : all;
  });
  last = computed(() => this.scopedLogs().at(-1));
  selectedMedicine = computed(() => this.medicines().find((m) => m.id === this.medicineId()) ?? null);

  // ===== Chat =====
  messages = signal<ChatMessage[]>([]);
  thinking = signal(false);
  draft = '';
  private nextId = 1;

  suggestions = [
    'Nhiệt độ, độ ẩm hiện tại có ổn cho thuốc không?',
    'Thuốc này cần bảo quản như thế nào?',
    'Nếu thuốc để quá nóng/ẩm thì có dùng được không?',
  ];

  constructor() {
    const uid = inject(AuthService).userId();
    forkJoin({
      mcus: inject(McuService).getByUser(uid).pipe(catchError(() => of([] as Mcu[]))),
      logs: inject(SensorLogService).getAll().pipe(catchError(() => of([] as SensorLog[]))),
      medicines: inject(MedicineService).getByUser(uid).pipe(catchError(() => of([] as Medicine[]))),
    }).subscribe(({ mcus, logs, medicines }) => {
      const ids = new Set(mcus.map((m) => m.mcuId));
      this.logs.set(logs.filter((l) => !ids.size || ids.has(l.mcuId)).sort((a, b) => a.id - b.id));
      this.medicines.set(medicines);
      this.greet();
    });

    effect(() => {
      this.messages();
      this.thinking();
      queueMicrotask(() => {
        const el = this.scroller?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      });
    });
  }

  /** Lấy tên thuốc; đổi 'name' nếu model của bạn đặt tên field khác */
  medicineName(m: Medicine): string {
    const r = m as unknown as Record<string, unknown>;
    return String(r['name'] ?? r['medicineName'] ?? `Thuốc #${m.id}`);
  }

  selectMedicine(id: number | null) {
    this.medicineId.set(id);
    this.linkedDeviceIds.set(new Set());
    if (id == null) return;
    this.medicineDevSvc.getByMedicine(id).pipe(catchError(() => of([] as MedicineDevice[]))).subscribe((links) => {
      // Đổi 'deviceId' / 'mcuId' cho khớp model MedicineDevice của bạn
      const ids = links
        .map((l) => (l as unknown as Record<string, unknown>))
        .map((l) => l['mcuId'] ?? l['deviceId'])
        .filter((v) => v != null)
        .map(String);
      this.linkedDeviceIds.set(new Set(ids));
    });
  }

  private greet() {
    this.messages.set([
      this.make('ai', 'Xin chào! Chọn thuốc ở phía trên (hoặc nhập tên thuốc trong câu hỏi), mình sẽ dựa vào nhiệt độ, độ ẩm từ cảm biến để cho bạn biết điều kiện bảo quản có phù hợp không.'),
    ]);
  }

  reset() {
    this.nextId = 1;
    this.draft = '';
    this.thinking.set(false);
    this.greet();
  }

  onEnter(e: Event) {
    const ev = e as KeyboardEvent;
    if (ev.shiftKey) return;
    ev.preventDefault();
    this.send();
  }

  async send(text?: string) {
    const q = (text ?? this.draft).trim();
    if (!q || this.thinking()) return;

    this.draft = '';
    this.messages.update((m) => [...m, this.make('user', q)]);
    this.thinking.set(true);

    try {
      const reply = await this.gemini.chat(this.buildSystemPrompt(), this.buildTurns());
      this.messages.update((m) => [...m, this.make('ai', reply)]);
    } catch (err) {
      console.error('Lỗi gọi Gemini:', err);
      this.messages.update((m) => [...m, this.make('ai', 'Không kết nối được tới Gemini. Hãy kiểm tra API key, mạng hoặc thử lại sau.')]);
    } finally {
      this.thinking.set(false);
    }
  }

  // ===== Ngữ cảnh gửi cho Gemini =====
  private buildTurns(): GeminiTurn[] {
    const turns: GeminiTurn[] = this.messages().map((m) => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text }));
    // Gemini yêu cầu hội thoại bắt đầu bằng lượt của user -> bỏ lời chào đầu
    while (turns.length && turns[0].role === 'model') turns.shift();
    return turns;
  }

  private buildSystemPrompt(): string {
    const logs = this.scopedLogs();
    const temps = logs.map((l) => l.temperature);
    const hums = logs.map((l) => l.humidity);
    const stat = (a: number[]) => a.length
      ? { min: Math.min(...a), max: Math.max(...a), avg: Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 10) / 10 }
      : null;

    const data = {
      thuocDangChon: this.selectedMedicine(),
      docGanNhat: this.last() ?? null,
      thongKeNhietDo: stat(temps),
      thongKeDoAm: stat(hums),
      tongSoBanGhi: logs.length,
      docGanNhat20: logs.slice(-20).map((l) => ({ t: l.temperature, h: l.humidity, luc: l.createdAt })),
    };

    return [
      'Bạn là trợ lý về bảo quản thuốc trong hệ thống giám sát kho thuốc bằng cảm biến IoT.',
      'Trả lời bằng tiếng Việt, ngắn gọn, rõ ràng, dễ hiểu cho người không chuyên.',
      'Nhiệm vụ: (1) đánh giá nhiệt độ/độ ẩm hiện tại có phù hợp để bảo quản thuốc không, (2) hướng dẫn cách bảo quản thuốc người dùng hỏi.',
      'Quy tắc:',
      '- Dựa vào số liệu cảm biến bên dưới để nhận xét; nêu rõ con số bạn dùng.',
      '- Điều kiện bảo quản phổ biến: nhiệt độ phòng 15–30°C (nhiều thuốc yêu cầu dưới 25°C), tủ lạnh 2–8°C, tránh ánh sáng, độ ẩm nên dưới khoảng 60–75%. Nhưng mỗi thuốc có thể khác.',
      '- Nếu chưa biết tên thuốc hoặc hoạt chất, hãy hỏi lại. Không bịa điều kiện bảo quản riêng của một thuốc khi bạn không chắc.',
      '- Luôn nhắc người dùng đối chiếu nhãn/tờ hướng dẫn sử dụng và hỏi dược sĩ khi thuốc đã bị để ngoài điều kiện khuyến cáo (đặc biệt insulin, vắc-xin, thuốc nhỏ mắt, kháng sinh dạng hỗn dịch).',
      '- Không chẩn đoán bệnh, không kê đơn hay chỉnh liều.',
      '',
      'Dữ liệu cảm biến và thuốc hiện tại (JSON):',
      JSON.stringify(data),
    ].join('\n');
  }

  private make(role: 'user' | 'ai', text: string): ChatMessage {
    return {
      id: this.nextId++,
      role,
      text,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
  }
}