import json
import os
from typing import Any, List, Optional
from pydantic import BaseModel

# ==========================================
# ĐƯỜNG DẪN THƯ MỤC & FILE DỮ LIỆU JSON
# ==========================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(UPLOAD_DIR, exist_ok=True)

USERS_FILE = os.path.join(DATA_DIR, "users.json")
MCU_FILE = os.path.join(DATA_DIR, "mcus.json")
CAMERA_FILE = os.path.join(DATA_DIR, "cameras.json")
SENSOR_LOGS_FILE = os.path.join(DATA_DIR, "sensor_logs.json")
PERSON_COUNT_FILE = os.path.join(DATA_DIR, "person_count_logs.json")
DETECT_PERSON_FILE = os.path.join(DATA_DIR, "detect_person_logs.json")
MEDICINE_FILE = os.path.join(DATA_DIR, "medicines.json")
MEDICINE_DEVICE_FILE = os.path.join(DATA_DIR, "medicine_devices.json")


# ==========================================
# HÀM TIỆN ÍCH ĐỌC / GHI JSON
# ==========================================
def read_json(file_path: str) -> List[dict]:
    if not os.path.exists(file_path):
        return []
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def write_json(file_path: str, data: Any) -> None:
    os.makedirs(os.path.dirname(file_path), exist_ok=True)
    with open(file_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def next_id(items: List[dict]) -> int:
    if not items:
        return 1
    return max((int(item.get("id", 0)) for item in items), default=0) + 1


# ==========================================
# PYDANTIC MODELS
# ==========================================

# 0. Auth Models (Không dùng token)
class SignupRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class UserData(BaseModel):
    id: int
    name: str
    email: str


class AuthResponse(BaseModel):
    success: bool
    message: str
    data: UserData


# 3. Sensor Log Model
class SensorLogCreate(BaseModel):
    mcuId: str
    temperature: float
    humidity: float


# 4. Person Count Model
class PersonCountCreate(BaseModel):
    cameraId: str
    count: int


# 6. Medicine Model
class MedicineRequest(BaseModel):
    userId: int
    name: str
    dosageQuantity: int
    dosageTime: str
    endTime: Optional[str] = ""
    expiryDate: str
    description: Optional[str] = ""


# 7. Medicine Device Model
class MedicineDeviceRequest(BaseModel):
    medicineId: int
    deviceId: str
    servoPin: Optional[int] = 0

_CURRENT_USER_ID: int = 0


def get_current_user_id() -> int:
    return _CURRENT_USER_ID


def set_current_user_id(user_id: int) -> None:
    global _CURRENT_USER_ID
    _CURRENT_USER_ID = int(user_id)