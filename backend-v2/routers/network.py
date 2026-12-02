import os
import csv
from datetime import datetime
from collections import deque
from fastapi import APIRouter, HTTPException
from fastapi.responses import HTMLResponse, FileResponse
from pydantic import BaseModel

router = APIRouter(prefix="/api/network", tags=["Network CSV Logger"])

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)

# Đường dẫn tới file CSV và 2 file giao diện có sẵn của bạn
CSV_FILE_PATH = os.path.join(DATA_DIR, "wifi_dataset.csv")
HTML_FILE_PATH = os.path.join(BASE_DIR, "models", "html", "network.html")
CSS_FILE_PATH = os.path.join(BASE_DIR, "models", "css", "network.css")

history_buffer = deque(maxlen=60)

CSV_HEADERS = [
    "server_time",
    "device_id",
    "sample",
    "timestamp",
    "rssi",
    "rssi_delta",
    "snr",
    "channel",
    "frequency",
    "phy_mode",
    "bw_mhz",
    "tx_power_dbm",
    "gw_ping_ms",
    "inet_ping_ms",
    "jitter_ms",
    "packet_loss",
    "consec_loss",
    "reconnect_count",
    "chip_temp_c",
    "quality_label",
    "disconnect_risk"
]

def init_csv_file():
    if not os.path.exists(CSV_FILE_PATH) or os.path.getsize(CSV_FILE_PATH) == 0:
        with open(CSV_FILE_PATH, mode="w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(CSV_HEADERS)
            f.flush()

init_csv_file()


class WiFiTelemetry(BaseModel):
    device_id: str
    sample: int
    timestamp: int
    rssi: int
    rssi_delta: int
    snr: int
    channel: int
    frequency: int
    phy_mode: str
    bw_mhz: int
    tx_power_dbm: float
    gw_ping_ms: float
    inet_ping_ms: float
    jitter_ms: float
    packet_loss: float
    consec_loss: int
    reconnect_count: int
    chip_temp_c: float


def label_data(data: WiFiTelemetry):
    if data.rssi >= -60 and data.gw_ping_ms < 35 and data.packet_loss < 2.0:
        quality = "Tot"
    elif data.rssi >= -75 and data.gw_ping_ms < 100 and data.packet_loss < 10.0:
        quality = "Trung_binh"
    else:
        quality = "Yeu"

    risk = 0
    if data.rssi < -78:
        risk += 40
    elif data.rssi < -68:
        risk += 20
    if data.rssi_delta <= -5:
        risk += 20
    if data.consec_loss >= 3:
        risk += 50
    elif data.consec_loss >= 1:
        risk += 25
    if data.jitter_ms > 30:
        risk += 15

    return quality, min(100, risk)


# 1. Mở trang giao diện models/html/network.html tại cả 2 đường dẫn:
#    http://localhost:8000/api/network/  HOẶC  http://localhost:8000/api/network/ui
@router.get("/", response_class=HTMLResponse)
@router.get("/ui", response_class=HTMLResponse)
async def serve_network_html():
    if not os.path.exists(HTML_FILE_PATH):
        raise HTTPException(status_code=404, detail="Không tìm thấy models/html/network.html")
    return FileResponse(HTML_FILE_PATH)


# 2. Phục vụ file CSS models/css/network.css
@router.get("/network.css")
async def serve_network_css():
    if not os.path.exists(CSS_FILE_PATH):
        raise HTTPException(status_code=404, detail="Không tìm thấy models/css/network.css")
    return FileResponse(CSS_FILE_PATH, media_type="text/css")


# 3. Nhận dữ liệu từ ESP32 và lưu vào data/wifi_dataset.csv
@router.post("/collect")
async def collect_and_save_csv(payload: WiFiTelemetry):
    init_csv_file()

    server_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    quality_label, disconnect_risk = label_data(payload)

    row = [
        server_time,
        payload.device_id,
        payload.sample,
        payload.timestamp,
        payload.rssi,
        payload.rssi_delta,
        payload.snr,
        payload.channel,
        payload.frequency,
        payload.phy_mode,
        payload.bw_mhz,
        round(payload.tx_power_dbm, 1),
        round(payload.gw_ping_ms, 2),
        round(payload.inet_ping_ms, 2),
        round(payload.jitter_ms, 2),
        round(payload.packet_loss, 2),
        payload.consec_loss,
        payload.reconnect_count,
        round(payload.chip_temp_c, 1),
        quality_label,
        disconnect_risk
    ]

    with open(CSV_FILE_PATH, mode="a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(row)
        f.flush()

    record = payload.dict()
    record["server_time"] = server_time
    record["quality_label"] = quality_label
    record["disconnect_risk"] = disconnect_risk
    record["pred_rssi_5s"] = max(-100, min(-15, int(payload.rssi + (payload.rssi_delta * 1.5))))
    history_buffer.append(record)

    print(f"[CSV SAVED] Sample #{payload.sample} | RSSI: {payload.rssi}dBm | Ping: {payload.gw_ping_ms}ms | Label: {quality_label}")

    return {
        "status": "saved",
        "sample": payload.sample,
        "quality_label": quality_label,
        "disconnect_risk": disconnect_risk,
        "csv_path": CSV_FILE_PATH
    }


# 4. API cấp dữ liệu JSON mới nhất cho file network.html vẽ biểu đồ
@router.get("/latest")
async def get_latest():
    if not history_buffer:
        return {"status": "empty", "data": None, "history": []}
    return {
        "status": "ok",
        "data": history_buffer[-1],
        "history": list(history_buffer)[-40:]
    }


@router.get("/download-csv")
async def download_csv():
    if not os.path.exists(CSV_FILE_PATH):
        raise HTTPException(status_code=404, detail="Chưa có dữ liệu CSV")
    return FileResponse(CSV_FILE_PATH, media_type="text/csv", filename="wifi_dataset.csv")


@router.delete("/clear-csv")
async def clear_csv():
    history_buffer.clear()
    with open(CSV_FILE_PATH, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(CSV_HEADERS)
        f.flush()
    return {"status": "cleared", "message": "Đã làm mới file wifi_dataset.csv"}