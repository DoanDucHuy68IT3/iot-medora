from typing import List
from fastapi import APIRouter, HTTPException
from utils import (
    MEDICINE_FILE, MEDICINE_DEVICE_FILE,
    read_json, write_json, next_id,
    MedicineRequest, MedicineDeviceRequest,
    get_current_user_id, set_current_user_id,
)

router = APIRouter(tags=["Medicines"])


# ==========================================
# 6. MEDICINES (/api/medicines)
# ==========================================
@router.get("/api/medicines", response_model=List[dict])
def get_all_medicines():
    uid = get_current_user_id()
    if uid <= 0:
        return []
    return [m for m in read_json(MEDICINE_FILE) if m.get("userId") == uid]


@router.get("/api/medicines/user/{user_id}", response_model=List[dict])
def get_medicines_by_user(user_id: int):
    set_current_user_id(user_id)
    if user_id <= 0:
        return []
    return [m for m in read_json(MEDICINE_FILE) if m.get("userId") == user_id]


@router.get("/api/medicines/{medicine_id}", response_model=dict)
def get_medicine(medicine_id: int):
    med = next((m for m in read_json(MEDICINE_FILE) if m.get("id") == medicine_id), None)
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    return med


@router.post("/api/medicines", response_model=dict, status_code=201)
def create_medicine(payload: MedicineRequest):
    medicines = read_json(MEDICINE_FILE)
    new_med = {"id": next_id(medicines), **payload.model_dump()}
    medicines.append(new_med)
    write_json(MEDICINE_FILE, medicines)
    return new_med


@router.put("/api/medicines/{medicine_id}", response_model=dict)
def update_medicine(medicine_id: int, payload: MedicineRequest):
    medicines = read_json(MEDICINE_FILE)
    for i, m in enumerate(medicines):
        if m.get("id") == medicine_id:
            updated = {"id": medicine_id, **payload.model_dump()}
            medicines[i] = updated
            write_json(MEDICINE_FILE, medicines)
            return updated
    raise HTTPException(status_code=404, detail="Medicine not found")


@router.delete("/api/medicines/{medicine_id}")
def delete_medicine(medicine_id: int):
    medicines = read_json(MEDICINE_FILE)
    filtered = [m for m in medicines if m.get("id") != medicine_id]
    if len(filtered) == len(medicines):
        raise HTTPException(status_code=404, detail="Medicine not found")
    write_json(MEDICINE_FILE, filtered)

    links = read_json(MEDICINE_DEVICE_FILE)
    write_json(MEDICINE_DEVICE_FILE, [l for l in links if l.get("medicineId") != medicine_id])
    return {"success": True, "message": "Deleted successfully"}


# ==========================================
# 7. MEDICINE DEVICES (/api/medicine-devices)
# ==========================================
@router.get("/api/medicine-devices", response_model=List[dict])
def get_all_medicine_devices():
    return read_json(MEDICINE_DEVICE_FILE)


@router.get("/api/medicine-devices/medicine/{medicine_id}", response_model=List[dict])
def get_medicine_devices_by_medicine(medicine_id: int):
    return [l for l in read_json(MEDICINE_DEVICE_FILE) if l.get("medicineId") == medicine_id]


@router.get("/api/medicine-devices/device/{device_id}", response_model=List[dict])
def get_medicine_devices_by_device(device_id: str):
    return [l for l in read_json(MEDICINE_DEVICE_FILE) if l.get("deviceId") == device_id]


@router.get("/api/medicine-devices/{link_id}", response_model=dict)
def get_medicine_device(link_id: int):
    link = next((l for l in read_json(MEDICINE_DEVICE_FILE) if l.get("id") == link_id), None)
    if not link:
        raise HTTPException(status_code=404, detail="Medicine device not found")
    return link


@router.post("/api/medicine-devices", response_model=dict, status_code=201)
def create_medicine_device(payload: MedicineDeviceRequest):
    links = read_json(MEDICINE_DEVICE_FILE)
    new_link = {"id": next_id(links), **payload.model_dump()}
    links.append(new_link)
    write_json(MEDICINE_DEVICE_FILE, links)
    return new_link


@router.put("/api/medicine-devices/{link_id}", response_model=dict)
def update_medicine_device(link_id: int, payload: MedicineDeviceRequest):
    links = read_json(MEDICINE_DEVICE_FILE)
    for i, l in enumerate(links):
        if l.get("id") == link_id:
            updated = {"id": link_id, **payload.model_dump()}
            links[i] = updated
            write_json(MEDICINE_DEVICE_FILE, links)
            return updated
    raise HTTPException(status_code=404, detail="Medicine device not found")


@router.delete("/api/medicine-devices/{link_id}")
def delete_medicine_device(link_id: int):
    links = read_json(MEDICINE_DEVICE_FILE)
    filtered = [l for l in links if l.get("id") != link_id]
    if len(filtered) == len(links):
        raise HTTPException(status_code=404, detail="Medicine device not found")
    write_json(MEDICINE_DEVICE_FILE, filtered)
    return {"success": True, "message": "Deleted successfully"}