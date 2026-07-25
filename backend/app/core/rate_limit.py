from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["60/minute"]
)

def init_rate_limiter(app):
    try:
        app.state.limiter = limiter
        app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
        app.add_middleware(SlowAPIMiddleware)
    except Exception:
        pass

PER_USER_RATE_LIMITS = {
    "auth": {
        "login": "10/minute",
        "register": "5/minute",
        "refresh_token": "20/minute"
    },
    "chat": {
        "send_message": "30/minute",
        "get_conversations": "120/minute",
        "get_messages": "120/minute"
    },
    "code": {
        "run_code": "10/minute",
        "submit_code": "10/minute",
        "get_hint": "5/minute"
    },
    "knowledge": {
        "query": "30/minute",
        "get_points": "60/minute"
    },
    "learning": {
        "get_path": "60/minute",
        "update_progress": "60/minute",
        "get_recommendations": "30/minute"
    },
    "quiz": {
        "generate_quiz": "10/minute",
        "submit_answer": "60/minute"
    },
    "storybook": {
        "generate": "5/minute",
        "get_list": "60/minute"
    },
    "animation": {
        "list": "60/minute",
        "explain": "30/minute"
    }
}