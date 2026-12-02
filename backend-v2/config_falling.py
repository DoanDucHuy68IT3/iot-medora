import os

# Cấu hình đường dẫn Model
YOLO_PERSON_MODEL = "models/yolo11n.pt"
FALLING_MODEL = "models/falling.pt"

# Thư mục lưu ảnh khi phát hiện té ngã thành công
SAVE_DIR = "success_detect/falling"
os.makedirs(SAVE_DIR, exist_ok=True)

# Cấu hình Camera & Ngưỡng nhận diện
CAMERA_INDEX = 0
FRAME_WIDTH = 640
FRAME_HEIGHT = 480

PERSON_CONF = 0.45       # Ngưỡng tin cậy phát hiện người
FALLING_CONF = 0.8     # Ngưỡng tin cậy phát hiện té ngã
REQUIRED_FRAMES = 5      # Số frame liên tiếp xác nhận té ngã
COOLDOWN_SECONDS = 5.0   # Thời gian nghỉ giữa 2 lần chụp lưu ảnh liên tiếp