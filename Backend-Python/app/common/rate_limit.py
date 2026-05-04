from slowapi import Limiter 
from fastapi import Request
from jose import JWTError , jwt
from slowapi.util import get_remote_address
from app.config import settings

def user_id_key(request: Request) ->str:

    auth = request.headers.get("authorization","")
    if auth.lower().startswith("bearer "):
        try:
            payload = jwt.decode(
                auth.split(" ", 1)[1].strip(),
                settings.JWT_ACCESS_SECRET,
                algorithms=["HS256"],
            )
            if sub := payload.get("sub"):
                return f"user: {sub}"
        except JWTError:
            pass
    return f"ip:{get_remote_address(request)}"

limiter = Limiter(key_func=user_id_key,default_limits=[])
