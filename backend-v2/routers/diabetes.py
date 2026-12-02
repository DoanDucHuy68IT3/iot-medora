from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Any, Tuple
import torch
import os
import json
import uuid
import traceback

router = APIRouter(tags=["diabetes"])

MODEL_PATH = "models/diabetes.pt"
JSON_DB_PATH = "data/diabetes_records.json"

os.makedirs(os.path.dirname(JSON_DB_PATH), exist_ok=True)

model = None
try:
    if os.path.exists(MODEL_PATH):
        try:
            model = torch.jit.load(MODEL_PATH, map_location=torch.device("cpu"))
        except Exception:
            try:
                model = torch.load(MODEL_PATH, map_location=torch.device("cpu"), weights_only=False)
            except TypeError:
                model = torch.load(MODEL_PATH, map_location=torch.device("cpu"))

        if isinstance(model, dict) or not callable(model):
            print("Lưu ý: diabetes.pt là state_dict (trọng số), không phải full model. Sẽ dùng công thức dự phòng.")
            model = None
        else:
            if hasattr(model, "eval"):
                model.eval()
            print("Đã tải mô hình diabetes.pt thành công!")
except Exception as e:
    print(f"Cảnh báo: Không thể tải mô hình PyTorch: {e}")
    model = None


def load_records() -> List[dict]:
    if not os.path.exists(JSON_DB_PATH):
        return []
    try:
        with open(JSON_DB_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, list):
                return data
            elif isinstance(data, dict):
                return [data]
            return []
    except Exception:
        return []


def save_records(records: List[dict]):
    os.makedirs(os.path.dirname(JSON_DB_PATH), exist_ok=True)
    with open(JSON_DB_PATH, "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, indent=2)


class DiabetesRequest(BaseModel):
    userId: Optional[Any] = "guest_user"
    gender: Optional[str] = "Female"
    age: Optional[float] = 45.0
    hypertension: Optional[bool] = False
    heartDisease: Optional[bool] = False
    smokingHistory: Optional[str] = "never"
    bmiScore: Optional[float] = 24.5
    haemoglobinLevel: Optional[float] = 5.7
    bloodGlucoseLevel: Optional[float] = 110.0
    isDiabetic: Optional[bool] = False
    riskPercentage: Optional[float] = 0.0


class DiabetesResponse(BaseModel):
    id: str
    userId: str
    gender: str
    age: float
    hypertension: bool
    heartDisease: bool
    smokingHistory: str
    bmiScore: float
    haemoglobinLevel: float
    bloodGlucoseLevel: float
    isDiabetic: bool
    riskPercentage: float = 0.0  # Thêm % nguy cơ bị bệnh (0 - 100)


def predict_diabetes(data: DiabetesRequest) -> Tuple[bool, float]:
    """Trả về (is_diabetic, risk_percentage)"""
    if model is not None and callable(model):
        try:
            gender_val = 1.0 if data.gender == "Male" else 0.0
            smoking_map = {"never": 0.0, "former": 1.0, "current": 2.0}
            smoking_val = smoking_map.get(str(data.smokingHistory), 0.0)

            input_tensor = torch.tensor(
                [[
                    gender_val,
                    float(data.age or 0),
                    float(bool(data.hypertension)),
                    float(bool(data.heartDisease)),
                    smoking_val,
                    float(data.bmiScore or 0),
                    float(data.haemoglobinLevel or 0),
                    float(data.bloodGlucoseLevel or 0),
                ]],
                dtype=torch.float32,
            )

            with torch.no_grad():
                output = model(input_tensor)
                if isinstance(output, (tuple, list)):
                    output = output[0]

                # Nếu model trả về 2 cột [class_0, class_1]
                if output.numel() == 2:
                    probs = torch.softmax(output.view(-1), dim=0)
                    prob = probs[1].item()
                else:
                    # Nếu model trả về 1 giá trị duy nhất
                    val = output.view(-1)[0].item()
                    prob = torch.sigmoid(torch.tensor(val)).item() if (val < 0 or val > 1) else val

                risk_pct = round(max(0.0, min(100.0, prob * 100.0)), 1)
                return bool(prob >= 0.5), risk_pct
        except Exception as err:
            print(f"Cảnh báo khi chạy model PyTorch (chuyển sang công thức dự phòng): {err}")

    # Công thức tính % nguy cơ dự phòng dựa theo chỉ số y tế
    glucose = float(data.bloodGlucoseLevel or 0)
    hba1c = float(data.haemoglobinLevel or 0)
    bmi = float(data.bmiScore or 0)
    age = float(data.age or 0)

    score = 0.0
    # Điểm đường huyết (chuẩn tiểu đường >= 126 mg/dL)
    if glucose >= 126:
        score += 45.0 + min(25.0, (glucose - 126) * 0.35)
    elif glucose >= 100:
        score += 15.0 + ((glucose - 100) / 26.0) * 25.0
    else:
        score += max(2.0, (glucose / 100.0) * 12.0)

    # Điểm HbA1c (chuẩn tiểu đường >= 6.5%)
    if hba1c >= 6.5:
        score += 35.0 + min(15.0, (hba1c - 6.5) * 6.0)
    elif hba1c >= 5.7:
        score += 12.0 + ((hba1c - 5.7) / 0.8) * 18.0
    else:
        score += 3.0

    # Các yếu tố cộng thêm
    if bmi >= 25:
        score += min(8.0, (bmi - 25) * 0.8)
    if data.hypertension:
        score += 6.0
    if data.heartDisease:
        score += 6.0
    if age >= 45:
        score += min(5.0, (age - 45) * 0.2)

    risk_pct = round(max(1.0, min(99.0, score)), 1)
    is_diabetic = bool(glucose >= 126 or hba1c >= 6.5 or risk_pct >= 50.0)
    return is_diabetic, risk_pct


def to_dict(data: DiabetesRequest) -> dict:
    d = data.model_dump() if hasattr(data, "model_dump") else data.dict()
    d["userId"] = str(d.get("userId") or "guest_user")
    return d


@router.post("/api/diabetes", response_model=DiabetesResponse)
@router.post("/api/diabetes/", response_model=DiabetesResponse, include_in_schema=False)
@router.post("/diabetes", response_model=DiabetesResponse, include_in_schema=False)
@router.post("/diabetes/", response_model=DiabetesResponse, include_in_schema=False)
def predict_and_save(data: DiabetesRequest):
    try:
        is_diabetic, risk_pct = predict_diabetes(data)
        record_id = f"rec_{uuid.uuid4().hex[:8]}"

        payload = to_dict(data)
        payload.update({
            "id": record_id,
            "isDiabetic": is_diabetic,
            "riskPercentage": risk_pct,
        })

        records = load_records()
        records.append(payload)
        save_records(records)

        return DiabetesResponse(**payload)
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Lỗi dự đoán: {str(e)}")


@router.get("/api/diabetes/{user_id}", response_model=List[DiabetesResponse])
@router.get("/diabetes/{user_id}", response_model=List[DiabetesResponse], include_in_schema=False)
def get_user_records(user_id: str):
    records = load_records()
    user_recs = [r for r in records if str(r.get("userId")) == str(user_id)]
    # Bổ sung riskPercentage mặc định cho các bản ghi cũ trong JSON nếu chưa có
    for r in user_recs:
        if "riskPercentage" not in r:
            r["riskPercentage"] = 80.0 if r.get("isDiabetic") else 15.0
    return user_recs


@router.put("/api/diabetes/{record_id}", response_model=DiabetesResponse)
@router.put("/diabetes/{record_id}", response_model=DiabetesResponse, include_in_schema=False)
def update_record(record_id: str, data: DiabetesRequest):
    try:
        is_diabetic, risk_pct = predict_diabetes(data)
        records = load_records()

        payload = to_dict(data)
        payload.update({
            "id": record_id,
            "isDiabetic": is_diabetic,
            "riskPercentage": risk_pct,
        })

        updated = False
        for i, r in enumerate(records):
            if isinstance(r, dict) and r.get("id") == record_id:
                records[i] = payload
                updated = True
                break

        if not updated:
            records.append(payload)

        save_records(records)
        return DiabetesResponse(**payload)
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Lỗi cập nhật: {str(e)}")