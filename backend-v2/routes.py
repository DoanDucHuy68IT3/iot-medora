from fastapi import APIRouter
from routers import account, device, log, medicine, face, drink, diabetes, esp32, falling, network

router = APIRouter()

router.include_router(account.router)
router.include_router(device.router)
router.include_router(log.router)
router.include_router(medicine.router)
router.include_router(face.router)
router.include_router(esp32.router)
router.include_router(network.router)
#router.include_router(falling.router)
#router.include_router(drink.router)
#router.include_router(diabetes.router)