import base64
import json
from pathlib import Path
from typing import Dict, List, Optional, Union

import cv2
import numpy as np
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

router = APIRouter(tags=["Face Registration"])

# =========================================================
# ĐƯỜNG DẪN LƯU FILE face_database.json & ẢNH GỐC
# =========================================================
BASE_DIR = Path(__file__).resolve().parent.parent
FACE_DB_FILE = BASE_DIR / "face_database.json"
FACE_IMAGES_DIR = BASE_DIR / "face_dataset"
FACE_IMAGES_DIR.mkdir(parents=True, exist_ok=True)


# =========================================================
# KHỞI TẠO INSIGHTFACE (Lazy load)
# =========================================================
_face_app = None


def get_face_app():
    global _face_app
    if _face_app is None:
        from insightface.app import FaceAnalysis

        _face_app = FaceAnalysis(
            name="buffalo_l",
            providers=["CUDAExecutionProvider", "CPUExecutionProvider"],
        )
        _face_app.prepare(ctx_id=0, det_size=(640, 640))
    return _face_app


# =========================================================
# JSON HELPERS
# =========================================================
def read_face_db() -> Dict[str, dict]:
    if not FACE_DB_FILE.exists():
        return {}
    try:
        with open(FACE_DB_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def write_face_db(data: Dict[str, dict]) -> None:
    with open(FACE_DB_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=4)


def save_user_embedding(user_id: Union[int, str], embedding: List[float]) -> None:
    db = read_face_db()
    db[str(user_id)] = {"embedding": [float(x) for x in embedding]}
    write_face_db(db)


# =========================================================
# XỬ LÝ ẢNH & TRÍCH XUẤT EMBEDDING
# =========================================================
def decode_base64_image(b64_str: str) -> Optional[np.ndarray]:
    try:
        if "," in b64_str:
            b64_str = b64_str.split(",", 1)[1]
        img_bytes = base64.b64decode(b64_str)
        np_arr = np.frombuffer(img_bytes, dtype=np.uint8)
        return cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    except Exception:
        return None


def extract_average_embedding(images_bgr: List[np.ndarray]) -> List[float]:
    app = get_face_app()
    embeddings = []

    for img in images_bgr:
        if img is None:
            continue
        faces = app.get(img)
        if not faces:
            continue

        largest_face = max(
            faces,
            key=lambda f: (f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1]),
        )
        if largest_face.normed_embedding is not None:
            embeddings.append(largest_face.normed_embedding)

    if not embeddings:
        raise HTTPException(
            status_code=400,
            detail="Không phát hiện được khuôn mặt trong ảnh. Vui lòng thử lại!",
        )

    mean_emb = np.mean(embeddings, axis=0)
    norm = np.linalg.norm(mean_emb)
    if norm > 0:
        mean_emb = mean_emb / norm

    return mean_emb.astype(float).tolist()


# =========================================================
# MODEL LINH HOẠT (Hỗ trợ cả gửi ảnh lẫn gửi embedding)
# =========================================================
class FlexibleFacePayload(BaseModel):
    userId: Union[int, str]
    # Trường hợp Angular FaceAiService gửi 4 ảnh (có thể là chuỗi base64 hoặc object chứa preview/base64)
    images: Optional[List[Union[str, dict]]] = None
    # Trường hợp gửi vector embedding sẵn
    face: Optional[List[float]] = None
    faces: Optional[List[List[float]]] = None


# =========================================================
# API CHÍNH: /api/faces (Khớp hoàn toàn với FaceAiService hiện tại)
# =========================================================
@router.post("/api/faces")
@router.post("/api/face/register")
def handle_face_request(payload: FlexibleFacePayload):
    """
    Endpoint linh hoạt:
    1. Nếu có 'images': Giải mã ảnh base64, chạy InsightFace trích xuất vector 512 chiều.
    2. Nếu có 'face' hoặc 'faces': Lưu trực tiếp vector embedding nhận được.
    """
    user_id = payload.userId

    # TRƯỜNG HỢP 1: Nhận danh sách ảnh từ FaceAiService
    if payload.images and len(payload.images) > 0:
        user_dir = FACE_IMAGES_DIR / str(user_id)
        user_dir.mkdir(parents=True, exist_ok=True)

        bgr_images: List[np.ndarray] = []
        for idx, item in enumerate(payload.images):
            b64_str = ""
            if isinstance(item, str):
                b64_str = item
            elif isinstance(item, dict):
                # Đề phòng object có dạng { preview: "data:image/...", length: ... } hoặc { base64: "..." }
                b64_str = item.get("preview") or item.get("base64") or item.get("data") or ""

            if b64_str:
                img = decode_base64_image(b64_str)
                if img is not None:
                    bgr_images.append(img)
                    cv2.imwrite(str(user_dir / f"{idx + 1}.jpg"), img)

        if not bgr_images:
            raise HTTPException(status_code=400, detail="Không thể giải mã được dữ liệu ảnh gửi lên.")

        # Trích xuất embedding từ ảnh
        embedding = extract_average_embedding(bgr_images)
        save_user_embedding(user_id, embedding)

        return {
            "success": True,
            "message": "Đăng ký khuôn mặt bằng AI thành công!",
            "userId": user_id,
            "embedding": embedding,
        }

    # TRƯỜNG HỢP 2: Nhận vector embedding thủ công hoặc từ Spring
    elif payload.face or payload.faces:
        embedding: List[float] = []
        if payload.face:
            embedding = payload.face
        elif payload.faces:
            arr = np.array(payload.faces, dtype=float)
            mean_vec = np.mean(arr, axis=0)
            norm = np.linalg.norm(mean_vec)
            if norm > 0:
                mean_vec = mean_vec / norm
            embedding = mean_vec.tolist()

        save_user_embedding(user_id, embedding)
        return {
            "success": True,
            "message": "Lưu embedding khuôn mặt thành công!",
            "userId": user_id,
            "dimension": len(embedding),
        }

    else:
        raise HTTPException(
            status_code=400,
            detail="Dữ liệu gửi lên không hợp lệ (cần có 'images', 'face' hoặc 'faces').",
        )


# =========================================================
# CÁC API PHỤ TRỢ KHÁC
# =========================================================
@router.get("/api/faces")
def get_all_faces():
    return read_face_db()


@router.get("/api/faces/user/{user_id}")
def get_face_by_user(user_id: int):
    db = read_face_db()
    user_face = db.get(str(user_id))
    if not user_face:
        raise HTTPException(status_code=404, detail="User chưa đăng ký khuôn mặt")
    return {
        "userId": user_id,
        "embedding": user_face.get("embedding", []),
    }