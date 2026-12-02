import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

@Injectable({ providedIn: 'root' })
export class ReportPdfService {
  /** Chụp vùng HTML và dựng thành file PDF (chưa lưu) */
  async build(element: HTMLElement): Promise<jsPDF> {
    const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#ffffff' });
    const img = canvas.toDataURL('image/png');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const imgH = (canvas.height * pageW) / canvas.width;

    // Tự cắt trang nếu báo cáo dài hơn 1 trang A4
    let left = imgH;
    let pos = 0;
    pdf.addImage(img, 'PNG', 0, pos, pageW, imgH);
    left -= pageH;
    while (left > 0) {
      pos -= pageH;
      pdf.addPage();
      pdf.addImage(img, 'PNG', 0, pos, pageW, imgH);
      left -= pageH;
    }
    return pdf;
  }

  /** Xuất và tải file PDF về máy */
  async export(element: HTMLElement, fileName = 'bao-cao.pdf') {
    const pdf = await this.build(element);
    pdf.save(fileName);
  }

  /** Chỉ xem: trả về PDF và blob URL để hiển thị, không tải xuống */
  async preview(element: HTMLElement): Promise<{ pdf: jsPDF; url: string }> {
    const pdf = await this.build(element);
    const url = URL.createObjectURL(pdf.output('blob'));
    return { pdf, url };
  }
}