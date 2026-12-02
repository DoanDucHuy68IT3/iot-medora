import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/**
 * ⚠️ Chỉ dùng để thử nghiệm: key đặt ở frontend sẽ bị lộ cho bất kỳ ai mở DevTools.
 * Khi chạy thật: đặt GEMINI_URL = '/api/ai/chat' (backend của bạn giữ key và gọi Gemini),
 * rồi bỏ header x-goog-api-key.
 */
const GEMINI_API_KEY = '';
const GEMINI_MODEL = 'gemini-2.5-flash'; // đổi sang model Gemini bạn muốn dùng
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export interface GeminiTurn {
  role: 'user' | 'model';
  text: string;
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}

@Injectable({ providedIn: 'root' })
export class GeminiService {
  private http = inject(HttpClient);

  async chat(system: string, turns: GeminiTurn[]): Promise<string> {
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
      generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
    };

    const res = await firstValueFrom(
      this.http.post<GeminiResponse>(GEMINI_URL, body, {
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      }),
    );

    if (res.promptFeedback?.blockReason) {
      return 'Câu hỏi này bị Gemini từ chối xử lý. Bạn thử diễn đạt lại nhé.';
    }
    const text = res.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
    return text || 'Gemini không trả về nội dung. Bạn thử hỏi lại nhé.';
  }
}