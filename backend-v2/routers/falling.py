import os
import time
import glob
from datetime import datetime
import cv2
from fastapi import APIRouter
from fastapi.responses import HTMLResponse, StreamingResponse, FileResponse, JSONResponse
from ultralytics import YOLO
from camera_manager import cam_manager

router = APIRouter(prefix="/api/falling", tags=["Falling Detection"])

PERSON_MODEL = "models/yolo11n.pt"
FALLING_MODEL = "models/falling.pt"
SAVE_DIR = "success_detect/falling"
os.makedirs(SAVE_DIR, exist_ok=True)

person_model = YOLO(PERSON_MODEL) if os.path.exists(PERSON_MODEL) else None
falling_model = YOLO(FALLING_MODEL) if os.path.exists(FALLING_MODEL) else None

fall_state = {
    "consec_frames": 0,
    "required_frames": 5,
    "detected": False,
    "last_saved_time": 0.0,
    "last_saved_image": None,
    "total_alerts": 0,
}

def generate_frames():
    cam_manager.acquire("falling")
    while cam_manager.active_mode == "falling":
        success, frame = cam_manager.read_frame("falling")
        if not success or frame is None:
            time.sleep(0.03)
            continue

        fall_in_frame = False

        if person_model is not None:
            p_res = person_model(frame, classes=[0], conf=0.45, verbose=False)
            for r in p_res:
                for box in r.boxes:
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    conf = float(box.conf[0])
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (14, 165, 233), 2)
                    cv2.putText(frame, f"Person {conf:.2f}", (x1, max(20, y1 - 8)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (14, 165, 233), 2)

        if falling_model is not None:
            f_res = falling_model(frame, conf=0.50, verbose=False)
            for r in f_res:
                for box in r.boxes:
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    conf = float(box.conf[0])
                    fall_in_frame = True
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (239, 68, 68), 3)
                    cv2.putText(frame, f"Fall {conf:.2f}", (x1, max(25, y1 - 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (239, 68, 68), 2)

        if fall_in_frame:
            fall_state["consec_frames"] += 1
        else:
            fall_state["consec_frames"] = max(0, fall_state["consec_frames"] - 1)
            if fall_state["consec_frames"] == 0:
                fall_state["detected"] = False

        if fall_state["consec_frames"] >= fall_state["required_frames"]:
            fall_state["detected"] = True
            now = time.time()
            if now - fall_state["last_saved_time"] >= 4.0:
                ts = datetime.now().strftime("%Y%m%d_%H%M%S")
                fname = f"fall_{ts}.jpg"
                fpath = os.path.join(SAVE_DIR, fname)
                cv2.imwrite(fpath, frame)
                fall_state["last_saved_time"] = now
                fall_state["last_saved_image"] = f"/api/falling/image/{fname}"
                fall_state["total_alerts"] += 1

        ret, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
        if not ret:
            continue
        yield (b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n")

@router.get("/", response_class=HTMLResponse)
def get_page():
    with open("models/html/falling.html", "r", encoding="utf-8") as f:
        return f.read()

@router.get("/falling.css")
def get_css():
    return FileResponse("models/css/falling.css", media_type="text/css")

@router.get("/falling.js")
def get_js():
    return FileResponse("models/js/falling.js", media_type="application/javascript")

@router.get("/video_feed")
def video_feed():
    return StreamingResponse(generate_frames(), media_type="multipart/x-mixed-replace; boundary=frame")

@router.get("/status")
def get_status():
    return JSONResponse(fall_state)

@router.post("/stop")
def stop_cam():
    cam_manager.release("falling")
    fall_state["consec_frames"] = 0
    fall_state["detected"] = False
    return {"status": "stopped"}

@router.get("/history")
def get_history():
    files = sorted(glob.glob(os.path.join(SAVE_DIR, "*.jpg")), key=os.path.getmtime, reverse=True)
    items = [{"filename": os.path.basename(f), "url": f"/api/falling/image/{os.path.basename(f)}", "time": datetime.fromtimestamp(os.path.getmtime(f)).strftime("%H:%M:%S %d/%m/%Y")} for f in files[:24]]
    return {"images": items}

@router.get("/image/{filename}")
def get_image(filename: str):
    path = os.path.join(SAVE_DIR, filename)
    if os.path.exists(path):
        return FileResponse(path)
    return JSONResponse({"error": "Not found"}, status_code=404)