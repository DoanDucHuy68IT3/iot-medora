from fastapi import APIRouter, HTTPException
from utils import (
    USERS_FILE,
    read_json, write_json, next_id,
    SignupRequest, LoginRequest, AuthResponse,
    set_current_user_id,
)

router = APIRouter(tags=["Account"])


@router.post("/api/signup", response_model=AuthResponse, status_code=201)
def signup(payload: SignupRequest):
    """Đăng ký tài khoản mới (không dùng token)"""
    users = read_json(USERS_FILE)
    email_clean = payload.email.strip().lower()

    if any(u.get("email", "").lower() == email_clean for u in users):
        raise HTTPException(status_code=400, detail="Email này đã được đăng ký")

    new_user = {
        "id": next_id(users),
        "name": payload.name.strip(),
        "email": email_clean,
        "password": payload.password,
    }
    users.append(new_user)
    write_json(USERS_FILE, users)

    return {
        "success": True,
        "message": "Đăng ký tài khoản thành công",
        "data": {
            "id": new_user["id"],
            "name": new_user["name"],
            "email": new_user["email"],
        },
    }


@router.post("/api/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    """Đăng nhập tài khoản và ghi nhận CURRENT_USER_ID"""
    users = read_json(USERS_FILE)
    email_clean = payload.email.strip().lower()

    user = next(
        (
            u for u in users
            if u.get("email", "").lower() == email_clean
            and u.get("password") == payload.password
        ),
        None,
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Email hoặc mật khẩu không chính xác",
        )

    set_current_user_id(user["id"])

    return {
        "success": True,
        "message": "Đăng nhập thành công",
        "data": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
        },
    }