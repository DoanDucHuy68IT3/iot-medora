import uuid
from typing import List
from fastapi import APIRouter, HTTPException
from utils import (
    MCU_FILE, CAMERA_FILE,
    read_json, write_json,
    get_current_user_id, set_current_user_id,
)

router = APIRouter(tags=["Devices"])


# ==========================================
# 1. MCU DEVICES (/api/devices-mcu)
# ==========================================
@router.get("/api/devices-mcu", response_model=List[dict])
def get_mcus():
    uid = get_current_user_id()
    if uid <= 0:
        return []
    return [m for m in read_json(MCU_FILE) if m.get("userId") == uid]


@router.get("/api/devices-mcu/user/{user_id}", response_model=List[dict])
def get_mcus_by_user(user_id: int):
    set_current_user_id(user_id)
    if user_id <= 0:
        return []
    return [m for m in read_json(MCU_FILE) if m.get("userId") == user_id]


@router.get("/api/devices-mcu/{mcu_id}", response_model=dict)
def get_mcu(mcu_id: str):
    mcu = next((m for m in read_json(MCU_FILE) if m.get("mcuId") == mcu_id), None)
    if not mcu:
        raise HTTPException(status_code=404, detail="MCU not found")
    return mcu


@router.post("/api/devices-mcu", response_model=dict, status_code=201)
def create_mcu(data: dict):
    mcus = read_json(MCU_FILE)
    uid = get_current_user_id()
    if not data.get("mcuId"):
        data["mcuId"] = str(uuid.uuid4())[:8]
    if not data.get("userId") and uid > 0:
        data["userId"] = uid
    mcus.append(data)
    write_json(MCU_FILE, mcus)
    return data


@router.put("/api/devices-mcu/{mcu_id}", response_model=dict)
def update_mcu(mcu_id: str, data: dict):
    mcus = read_json(MCU_FILE)
    for i, m in enumerate(mcus):
        if m.get("mcuId") == mcu_id:
            data["mcuId"] = mcu_id
            mcus[i] = data
            write_json(MCU_FILE, mcus)
            return data
    raise HTTPException(status_code=404, detail="MCU not found")


@router.delete("/api/devices-mcu/{mcu_id}")
def delete_mcu(mcu_id: str):
    mcus = read_json(MCU_FILE)
    filtered = [m for m in mcus if m.get("mcuId") != mcu_id]
    if len(filtered) == len(mcus):
        raise HTTPException(status_code=404, detail="MCU not found")
    write_json(MCU_FILE, filtered)
    return {"success": True, "message": "Deleted successfully"}


# ==========================================
# 2. CAMERA DEVICES (/api/devices-camera)
# ==========================================
@router.get("/api/devices-camera", response_model=List[dict])
def get_cameras():
    uid = get_current_user_id()
    if uid <= 0:
        return []
    return [c for c in read_json(CAMERA_FILE) if c.get("userId") == uid]


@router.get("/api/devices-camera/user/{user_id}", response_model=List[dict])
def get_cameras_by_user(user_id: int):
    set_current_user_id(user_id)
    if user_id <= 0:
        return []
    return [c for c in read_json(CAMERA_FILE) if c.get("userId") == user_id]


@router.get("/api/devices-camera/{camera_id}", response_model=dict)
def get_camera(camera_id: str):
    cam = next((c for c in read_json(CAMERA_FILE) if c.get("cameraId") == camera_id), None)
    if not cam:
        raise HTTPException(status_code=404, detail="Camera not found")
    return cam


@router.post("/api/devices-camera", response_model=dict, status_code=201)
def create_camera(data: dict):
    cameras = read_json(CAMERA_FILE)
    uid = get_current_user_id()
    if not data.get("cameraId"):
        data["cameraId"] = str(uuid.uuid4())[:8]
    if not data.get("userId") and uid > 0:
        data["userId"] = uid
    cameras.append(data)
    write_json(CAMERA_FILE, cameras)
    return data


@router.put("/api/devices-camera/{camera_id}", response_model=dict)
def update_camera(camera_id: str, data: dict):
    cameras = read_json(CAMERA_FILE)
    for i, c in enumerate(cameras):
        if c.get("cameraId") == camera_id:
            data["cameraId"] = camera_id
            cameras[i] = data
            write_json(CAMERA_FILE, cameras)
            return data
    raise HTTPException(status_code=404, detail="Camera not found")


@router.delete("/api/devices-camera/{camera_id}")
def delete_camera(camera_id: str):
    cameras = read_json(CAMERA_FILE)
    filtered = [c for c in cameras if c.get("cameraId") != camera_id]
    if len(filtered) == len(cameras):
        raise HTTPException(status_code=404, detail="Camera not found")
    write_json(CAMERA_FILE, filtered)
    return {"success": True, "message": "Deleted successfully"}