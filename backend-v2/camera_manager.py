import cv2
import threading

class CameraManager:
    def __init__(self):
        self.cap = None
        self.active_mode = None
        self.lock = threading.Lock()

    def acquire(self, mode: str, camera_index: int = 0):
        with self.lock:
            if self.active_mode != mode:
                if self.cap is not None:
                    self.cap.release()
                    self.cap = None
                self.active_mode = mode
                self.cap = cv2.VideoCapture(camera_index)
                self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                print(f"[CAMERA MANAGER] Đã chiếm quyền camera cho: {mode.upper()}")
        return self.cap

    def read_frame(self, mode: str):
        with self.lock:
            if self.active_mode != mode or self.cap is None or not self.cap.isOpened():
                return False, None
            return self.cap.read()

    def release(self, mode: str):
        with self.lock:
            if self.active_mode == mode:
                self.active_mode = None
                if self.cap is not None:
                    self.cap.release()
                    self.cap = None
                print(f"[CAMERA MANAGER] Đã giải phóng camera từ: {mode.upper()}")

cam_manager = CameraManager()