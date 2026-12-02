export interface GuideStep {
  title: string;
  description: string;
  tip?: string;
}

// ===== Dữ liệu giả: hướng dẫn sử dụng phần mềm =====
export const MOCK_GUIDE: GuideStep[] = [
  {
    title: 'Xem tổng quan sức khỏe',
    description: 'Trang Tổng quan hiển thị nhiệt độ, độ ẩm và nhịp tim mới nhất từ thiết bị MCU, kèm đồ thị 30 lần đo gần nhất.',
    tip: 'Số liệu được cập nhật mỗi khi mở lại trang.',
  },
  {
    title: 'Thêm lịch uống thuốc',
    description: 'Vào mục Quản lý thuốc, bấm "Thêm thuốc", nhập tên thuốc, số viên mỗi lần, giờ uống, hạn sử dụng rồi bấm Lưu.',
    tip: 'Lịch sẽ tự động gửi sang thiết bị để nhắc đúng giờ.',
  },
  {
    title: 'Theo dõi cảnh báo môi trường',
    description: 'Mục Cảnh báo môi trường báo khi nhiệt độ trên 35°C hoặc độ ẩm trên 80%. Hãy chuyển thuốc sang nơi khô ráo, thoáng mát khi có cảnh báo.',
  },
  {
    title: 'Theo dõi nhịp tim',
    description: 'Mục Nhịp tim cho biết các lần đo ngoài ngưỡng an toàn 50–100 bpm. Nếu bất thường kéo dài, hãy liên hệ bác sĩ.',
  },
  {
    title: 'Đọc lời khuyên của Bác sĩ AI',
    description: 'Panel Bác sĩ AI phân tích số liệu mới nhất và đưa ra lời khuyên, xếp từ mức khẩn cấp đến thông tin. Đây chỉ là gợi ý tham khảo.',
    tip: 'Huy hiệu màu ở góc panel cho biết tình trạng chung: Ổn định, Cần chú ý hoặc Khẩn cấp.',
  },
  {
    title: 'Xem hoặc xuất báo cáo PDF',
    description: 'Bấm "Xem PDF" để xem trước ngay trên trang mà không tải về, hoặc "Xuất PDF" để lưu file về máy và gửi cho bác sĩ, người thân.',
  },
];