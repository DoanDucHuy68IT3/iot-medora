export type RecommendationLevel = 'info' | 'warning' | 'critical';

export interface Recommendation {
  level: RecommendationLevel;
  title: string;
  content: string;
}

export const LEVEL_LABEL: Record<RecommendationLevel, string> = {
  info: 'Thông tin',
  warning: 'Lưu ý',
  critical: 'Khẩn cấp',
};

export const LEVEL_COLOR: Record<RecommendationLevel, string> = {
  info: '#2563eb',
  warning: '#f59e0b',
  critical: '#dc2626',
};

// ===== Khuyến cáo giả: trang "Cảnh báo môi trường" =====
export const MOCK_ENV_RECOMMENDATIONS: Recommendation[] = [
  {
    level: 'critical',
    title: 'Nhiệt độ vượt 35°C',
    content: 'Nhiệt độ quá cao có thể làm thuốc biến chất và gây nguy cơ sốc nhiệt. Hãy chuyển người bệnh và hộp thuốc sang nơi mát, bật quạt hoặc điều hòa, uống đủ nước.',
  },
  {
    level: 'warning',
    title: 'Hạn chế độ ẩm cao',
    content: 'Độ ẩm trên 80% làm viên nén dễ hút ẩm, vón cục và phát sinh nấm mốc. Nên bỏ gói hút ẩm vào hộp thuốc và đậy kín nắp sau mỗi lần lấy thuốc.',
  },
  {
    level: 'warning',
    title: 'Bảo quản thuốc đúng cách',
    content: 'Giữ thuốc ở nơi khô ráo, thoáng mát, dưới 30°C, tránh ánh nắng trực tiếp và xa nguồn nhiệt như bếp, cửa sổ.',
  },
  {
    level: 'info',
    title: 'Thông gió phòng ở',
    content: 'Mở cửa thông gió 15–20 phút mỗi buổi sáng để giảm độ ẩm và giữ không khí trong lành.',
  },
  {
    level: 'info',
    title: 'Lời dặn chung',
    content: 'Uống đủ nước, ăn uống cân đối, ngủ đủ 7–8 tiếng và tái khám định kỳ mỗi 3 tháng.',
  },
];

// ===== Khuyến cáo giả: trang "Theo dõi nhịp tim" =====
export const MOCK_VITAL_RECOMMENDATIONS: Recommendation[] = [
  {
    level: 'critical',
    title: 'Nhịp tim ngoài ngưỡng an toàn',
    content: 'Nhịp tim trên 100 bpm hoặc dưới 50 bpm khi nghỉ ngơi cần được chú ý. Nếu kèm chóng mặt, đau ngực hoặc khó thở, hãy liên hệ bác sĩ hoặc cơ sở y tế gần nhất ngay.',
  },
  {
    level: 'warning',
    title: 'Hạn chế chất kích thích',
    content: 'Giảm cà phê, trà đặc, rượu bia và thuốc lá vì có thể làm nhịp tim tăng nhanh bất thường.',
  },
  {
    level: 'warning',
    title: 'Nghỉ ngơi và kiểm soát căng thẳng',
    content: 'Khi nhịp tim tăng, hãy ngồi nghỉ, hít thở sâu chậm trong 5 phút rồi đo lại. Tránh vận động mạnh cho đến khi ổn định.',
  },
  {
    level: 'info',
    title: 'Uống thuốc đúng giờ',
    content: 'Uống đúng khung giờ đã đặt, không tự ý bỏ liều hoặc uống gấp đôi. Nếu quên liều, uống ngay khi nhớ ra trừ khi gần đến giờ liều kế tiếp.',
  },
  {
    level: 'info',
    title: 'Lời dặn chung',
    content: 'Đi bộ nhẹ 20–30 phút mỗi ngày, ngủ đủ giấc và tái khám tim mạch định kỳ.',
  },
];