import os
import shutil
import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from utils import (
    UPLOAD_DIR,
    MCU_FILE, CAMERA_FILE,
    SENSOR_LOGS_FILE, PERSON_COUNT_FILE, DETECT_PERSON_FILE,
    read_json, write_json, next_id,
    SensorLogCreate, PersonCountCreate,
    get_current_user_id, set_current_user_id,
)

router = APIRouter(tags=["Logs"])


# ==========================================
# 3. SENSOR LOGS (/api/sensor-logs)
# ==========================================
@router.get("/api/sensor-logs", response_model=List[dict])
def get_all_sensor_logs():
    uid = get_current_user_id()
    if uid <= 0:
        return []

    user_mcu_ids = {
        m.get("mcuId")
        for m in read_json(MCU_FILE)
        if m.get("userId") == uid and m.get("mcuId")
    }
    if not user_mcu_ids:
        return []

    return [
        l for l in read_json(SENSOR_LOGS_FILE)
        if l.get("mcuId") in user_mcu_ids
    ]


@router.get("/api/sensor-logs/mcu/{mcu_id}", response_model=List[dict])
def get_sensor_logs_by_mcu(mcu_id: str):
    return [l for l in read_json(SENSOR_LOGS_FILE) if l.get("mcuId") == mcu_id]


@router.get("/api/sensor-logs/{log_id}", response_model=dict)
def get_sensor_log_by_id(log_id: int):
    log = next((l for l in read_json(SENSOR_LOGS_FILE) if l.get("id") == log_id), None)
    if not log:
        raise HTTPException(status_code=404, detail="Sensor log not found")
    return log


@router.post("/api/sensor-logs", response_model=dict, status_code=201)
def create_sensor_log(payload: SensorLogCreate):
    logs = read_json(SENSOR_LOGS_FILE)
    new_log = {
        "id": next_id(logs),
        "mcuId": payload.mcuId,
        "temperature": payload.temperature,
        "humidity": payload.humidity,
    }
    logs.append(new_log)
    write_json(SENSOR_LOGS_FILE, logs)
    return new_log


@router.delete("/api/sensor-logs/{log_id}")
def delete_sensor_log(log_id: int):
    logs = read_json(SENSOR_LOGS_FILE)
    filtered = [l for l in logs if l.get("id") != log_id]
    if len(filtered) == len(logs):
        raise HTTPException(status_code=404, detail="Sensor log not found")
    write_json(SENSOR_LOGS_FILE, filtered)
    return {"success": True, "message": "Deleted successfully"}


# ==========================================
# 4. PERSON COUNT LOGS (/api/person-count-logs)
# ==========================================
@router.get("/api/person-count-logs", response_model=List[dict])
def get_all_person_count_logs():
    uid = get_current_user_id()
    if uid <= 0:
        return []
    user_cam_ids = {
        c.get("cameraId")
        for c in read_json(CAMERA_FILE)
        if c.get("userId") == uid and c.get("cameraId")
    }
    if not user_cam_ids:
        return []
    return [l for l in read_json(PERSON_COUNT_FILE) if l.get("cameraId") in user_cam_ids]


@router.get("/api/person-count-logs/camera/{camera_id}", response_model=List[dict])
def get_person_count_by_camera(camera_id: str):
    return [l for l in read_json(PERSON_COUNT_FILE) if l.get("cameraId") == camera_id]


@router.post("/api/person-count-logs", response_model=dict, status_code=201)
def create_person_count_log(payload: PersonCountCreate):
    logs = read_json(PERSON_COUNT_FILE)
    new_log = {
        "id": next_id(logs),
        "cameraId": payload.cameraId,
        "count": payload.count,
    }
    logs.append(new_log)
    write_json(PERSON_COUNT_FILE, logs)
    return new_log


@router.delete("/api/person-count-logs/{log_id}")
def delete_person_count_log(log_id: int):
    logs = read_json(PERSON_COUNT_FILE)
    filtered = [l for l in logs if l.get("id") != log_id]
    if len(filtered) == len(logs):
        raise HTTPException(status_code=404, detail="Person count log not found")
    write_json(PERSON_COUNT_FILE, filtered)
    return {"success": True, "message": "Deleted successfully"}


# ==========================================
# 5. DETECT PERSON LOGS (/api/detect-person-logs)
# ==========================================
@router.get("/api/detect-person-logs", response_model=List[dict])
def get_all_detect_person_logs():
    uid = get_current_user_id()
    if uid <= 0:
        return []
    return [l for l in read_json(DETECT_PERSON_FILE) if l.get("userId") == uid]


@router.get("/api/detect-person-logs/camera/{camera_id}", response_model=List[dict])
def get_detect_person_by_camera(camera_id: str):
    return [l for l in read_json(DETECT_PERSON_FILE) if l.get("cameraId") == camera_id]


@router.get("/api/detect-person-logs/user/{user_id}", response_model=List[dict])
def get_detect_person_by_user(user_id: int):
    set_current_user_id(user_id)
    if user_id <= 0:
        return []
    return [l for l in read_json(DETECT_PERSON_FILE) if l.get("userId") == user_id]


@router.post("/api/detect-person-logs", response_model=dict, status_code=201)
async def create_detect_person_log(
    cameraId: str = Form(...),
    userId: int = Form(...),
    image: UploadFile = File(...),
):
    logs = read_json(DETECT_PERSON_FILE)

    file_extension = os.path.splitext(image.filename or "")[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)

    new_log = {
        "id": next_id(logs),
        "cameraId": cameraId,
        "userId": userId,
        "imageUrl": f"/uploads/{unique_filename}",
        "detectedAt": datetime.now().isoformat(timespec="seconds"),
    }
    logs.append(new_log)
    write_json(DETECT_PERSON_FILE, logs)
    return new_log


@router.delete("/api/detect-person-logs/{log_id}")
def delete_detect_person_log(log_id: int):
    logs = read_json(DETECT_PERSON_FILE)
    filtered = [l for l in logs if l.get("id") != log_id]
    if len(filtered) == len(logs):
        raise HTTPException(status_code=404, detail="Detect person log not found")
    write_json(DETECT_PERSON_FILE, filtered)
    return {"success": True, "message": "Deleted successfully"}