import os
import math
from datetime import datetime
from typing import Optional, Any
from fastapi import APIRouter
from pydantic import BaseModel
from utils import (
    SENSOR_LOGS_FILE,
    MCU_FILE,
    read_json,
    write_json,
    next_id,
)

router = APIRouter(tags=["ESP32 Dedicated"])

# Lấy đường dẫn file lưu lịch uống thuốc từ utils (hoặc fallback về các file phổ biến)
try:
    from utils import MEDICINE_FILE
except ImportError:
    MEDICINE_FILE = "data/medicines.json"


# =====================================================================
# 1. NHẬN DỮ LIỆU CẢM BIẾN TỪ ESP32 (Hỗ trợ cả POST() và post_temperature_heart())
# =====================================================================
class Esp32SensorPayload(BaseModel):
    # Chấp nhận cả 2 kiểu đặt tên từ SensorManager::POST() và post_temperature_heart()
    mcuId: Optional[Any] = None
    esp32Mac: Optional[Any] = None
    temperature: Optional[Any] = 0.0
    humidity: Optional[Any] = 0.0
    heartRate: Optional[Any] = 0
    heartSignal: Optional[Any] = 0
    sp02: Optional[Any] = 0


def safe_float(val: Any) -> float:
    try:
        f = float(val)
        return 0.0 if (math.isnan(f) or math.isinf(f)) else round(f, 2)
    except Exception:
        return 0.0


def safe_int(val: Any) -> int:
    try:
        return int(float(val))
    except Exception:
        return 0


# Bắt các đường dẫn mà SERVER_URL trên ESP32 thường cấu hình
@router.post("/api/esp32/sensor-logs", status_code=201)
@router.post("/api/esp32/data", status_code=201, include_in_schema=False)
@router.post("/esp32/sensor-logs", status_code=201, include_in_schema=False)
@router.post("/sensor-logs", status_code=201, include_in_schema=False)
def receive_esp32_sensor_data(payload: Esp32SensorPayload):
    """
    Nhận JSON từ:
    - SensorManager::POST(): {"esp32Mac", "temperature", "humidity", "heartSignal", "sp02"}
    - SensorManager::post_temperature_heart(): {"mcuId", "temperature", "humidity", "heartRate"}
    Và lưu chuẩn hóa vào SENSOR_LOGS_FILE cho Web hiển thị.
    """
    logs = read_json(SENSOR_LOGS_FILE)
    if not isinstance(logs, list):
        logs = []

    mcu_id = str(payload.mcuId or payload.esp32Mac or "1")
    temp = safe_float(payload.temperature)
    hum = safe_float(payload.humidity)
    heart = safe_int(payload.heartRate if payload.heartRate is not None else payload.heartSignal)
    spo2 = safe_int(payload.sp02 if payload.sp02 is not None else heart)

    new_log = {
        "id": next_id(logs),
        "mcuId": mcu_id,
        "temperature": temp,
        "humidity": hum,
        "heartRate": heart,
        "heartSignal": heart,
        "sp02": spo2,
        "createdAt": datetime.now().isoformat(timespec="seconds"),
    }

    logs.append(new_log)
    write_json(SENSOR_LOGS_FILE, logs)
    return {"status": "ok", "data": new_log}


# =====================================================================
# 2. TRẢ LỊCH UỐNG THUỐC CHO ESP32 (Khớp 100% với fetch_schedule_json & apply_schedule_json)
# =====================================================================
def add_30_minutes(time_str: str) -> str:
    """
    Trên ESP32: nếu start == end thì lịch sẽ không kích hoạt.
    Hàm này tự động cộng thêm 30 phút nếu dữ liệu trên Web chỉ lưu 1 mốc giờ.
    """
    try:
        parts = str(time_str).strip().split(":")
        h = int(parts[0])
        m = int(parts[1])
        total = (h * 60 + m + 30) % (24 * 60)
        return f"{total // 60:02d}:{total % 60:02d}"
    except Exception:
        return "23:59"


def format_hhmm(val: Any, default: str = "08:00") -> str:
    """
    Chuyển đổi cả định dạng "18:28:00" hoặc "18:28" về chuẩn "HH:MM" ("18:28")
    """
    if not val or ":" not in str(val):
        return default
    parts = str(val).strip().split(":")
    try:
        return f"{int(parts[0]):02d}:{int(parts[1]):02d}"
    except Exception:
        return default


# Trong ESP32: url = String(SCHEDULE_URL) + mac + "/schedule" (với mac = "1")
# Đăng ký mọi biến thể SCHEDULE_URL có thể có trên ESP32 để không bao giờ bị 404
@router.get("/api/esp32/{mac}/schedule")
@router.get("/esp32/{mac}/schedule", include_in_schema=False)
@router.get("/api/device/{mac}/schedule", include_in_schema=False)
@router.get("/api/devices/{mac}/schedule", include_in_schema=False)
@router.get("/api/mcu/{mac}/schedule", include_in_schema=False)
@router.get("/api/mcus/{mac}/schedule", include_in_schema=False)
@router.get("/api/medicine/{mac}/schedule", include_in_schema=False)
@router.get("/api/medicines/{mac}/schedule", include_in_schema=False)
@router.get("/device/{mac}/schedule", include_in_schema=False)
@router.get("/mcu/{mac}/schedule", include_in_schema=False)
@router.get("/{mac}/schedule", include_in_schema=False)
def get_esp32_schedule(mac: str):
    """
    Trả về đúng cấu trúc JSON mà ESP32 cần:
    {
      "schedule": [
        {
          "start_time": "18:28",
          "end_time": "18:29",
          "servo": 1
        }
      ]
    }
    """
    # 1. Tìm userId sở hữu thiết bị có mcuId == mac (nếu mac khác "1")
    owner_user_id = None
    if str(mac) != "1":
        try:
            mcus = read_json(MCU_FILE)
            for m in mcus:
                if str(m.get("mcuId")) == str(mac) or str(m.get("id")) == str(mac):
                    owner_user_id = m.get("userId")
                    break
        except Exception:
            pass

    # 2. Đọc dữ liệu từ file thuốc/lịch (hỗ trợ nhiều tên file nếu dự án đặt khác nhau)
    candidate_files = [
        MEDICINE_FILE,
        "data/medicines.json",
        "data/medicine.json",
        "data/schedules.json",
        "data/schedule.json",
    ]
    raw_items = []
    for path in candidate_files:
        if path and os.path.exists(path):
            data = read_json(path)
            if isinstance(data, list) and len(data) > 0:
                raw_items = data
                break
            elif isinstance(data, dict) and isinstance(data.get("schedule"), list):
                raw_items = data.get("schedule")
                break

    schedule_result = []

    for item in raw_items:
        if not isinstance(item, dict):
            continue

        # Bỏ qua nếu bản ghi bị tắt (active == False / enabled == False)
        if item.get("active") is False or item.get("enabled") is False:
            continue

        # Lọc theo mcuId nếu trong bản ghi thuốc có chỉ định mcuId cụ thể (và mac != "1")
        item_mcu = item.get("mcuId") or item.get("deviceId") or item.get("mac")
        if item_mcu is not None and str(item_mcu) != str(mac) and str(mac) != "1":
            continue

        # Chỉ lọc theo owner_user_id khi mac != "1" (Khi mac == "1" thì lấy tất cả lịch trên Web)
        if owner_user_id is not None and item.get("userId") is not None:
            if str(item.get("userId")) != str(owner_user_id):
                continue

        # Hỗ trợ trường hợp bên trong bản ghi thuốc có mảng con "schedules" / "times"
        sub_list = (
            item.get("schedule")
            or item.get("schedules")
            or item.get("times")
        )

        if isinstance(sub_list, list):
            for sub in sub_list:
                if isinstance(sub, dict):
                    st = format_hhmm(
                        sub.get("dosageTime")
                        or sub.get("start_time")
                        or sub.get("startTime")
                        or sub.get("time")
                        or sub.get("reminderTime"),
                        "08:00",
                    )
                    et_raw = sub.get("end_time") or sub.get("endTime")
                    et = format_hhmm(et_raw, add_30_minutes(st))
                    if st == et:
                        et = add_30_minutes(st)

                    servo_ch = safe_int(
                        sub.get("servo")
                        or sub.get("servoChannel")
                        or sub.get("compartment")
                        or item.get("servo")
                        or item.get("servoChannel")
                        or item.get("compartment")
                        or item.get("dosageQuantity")
                        or 1
                    )
                    if servo_ch <= 0:
                        servo_ch = 1

                    schedule_result.append({
                        "start_time": st,
                        "end_time": et,
                        "servo": servo_ch,
                    })
                elif isinstance(sub, str):
                    # Trường hợp times: ["08:00", "12:00"]
                    st = format_hhmm(sub, "08:00")
                    et = add_30_minutes(st)
                    servo_ch = safe_int(
                        item.get("servo")
                        or item.get("servoChannel")
                        or item.get("compartment")
                        or item.get("dosageQuantity")
                        or 1
                    )
                    if servo_ch <= 0:
                        servo_ch = 1

                    schedule_result.append({
                        "start_time": st,
                        "end_time": et,
                        "servo": servo_ch,
                    })
        else:
            # Trường hợp mỗi object trong file JSON là 1 lịch trực tiếp
            # Khớp với cấu trúc: {"dosageTime": "18:28:00", "endTime": "18:29:00", "dosageQuantity": 1}
            st = format_hhmm(
                item.get("dosageTime")
                or item.get("start_time")
                or item.get("startTime")
                or item.get("time")
                or item.get("reminderTime"),
                "08:00",
            )
            et_raw = item.get("end_time") or item.get("endTime")
            et = format_hhmm(et_raw, add_30_minutes(st))
            if st == et:
                et = add_30_minutes(st)

            servo_ch = safe_int(
                item.get("servo")
                or item.get("servoChannel")
                or item.get("compartment")
                or item.get("slot")
                or item.get("dosageQuantity")
                or 1
            )
            if servo_ch <= 0:
                servo_ch = 1

            schedule_result.append({
                "start_time": st,
                "end_time": et,
                "servo": servo_ch,
            })

    return {"schedule": schedule_result}