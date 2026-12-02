from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from utils import UPLOAD_DIR
from routes import router

app = FastAPI(title="Medora IoT & Sensor API", version="1.0")

# CORS cho Angular (localhost:4200)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Có thể giới hạn thành ["http://localhost:4200"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Xem ảnh qua URL: http://localhost:8000/uploads/filename.jpg
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Gắn toàn bộ API
app.include_router(router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)