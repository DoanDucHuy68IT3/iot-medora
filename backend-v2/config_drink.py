"""Cấu hình MEDISENSE - Camera phát hiện uống nước và nhận diện khuôn mặt."""
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

# Đường dẫn model và thông số YOLO
MODEL_DRINK = "models/drink.pt"
CONF_DRINK = 0.6
IMG_SIZE = 640
DEVICE = "cuda"
CAMERA_ID = 0          # Đặt là 0 để dùng webcam tích hợp trên máy tính
REQUIRED_DRINK_FRAMES = 2  # Giảm còn 5 khung hình

# Lưu ảnh kết quả
SAVE_IMAGE = True
SAVE_DIR = "success_detect"
SAVE_INTERVAL = 5

# Ngưỡng nhận diện khuôn mặt (Cosine similarity)
FACE_THRESHOLD = 0.45

# Cấu hình Telegram
TELEGRAM_BOT_TOKEN = "8865162159:AAGfbbjNjqfDBDBCeNUn65i-0D4mQmagWA0"
TELEGRAM_CHAT_ID = "8503689211"

# Cấu hình Web Server
WEB_HOST = "0.0.0.0"
WEB_PORT = 5000