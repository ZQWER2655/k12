import io, contextlib
from fastapi.testclient import TestClient
import app.main as m

c = TestClient(m.app)
buf = io.StringIO()
with contextlib.redirect_stdout(buf):
    r1 = c.get("/api/v1/")
    r2 = c.post("/api/v1/telemetry", json={"type": "USER_ACTION", "detail": "click: 发送", "path": "/chat"})
    r3 = c.post("/api/v1/telemetry", json={"type": "NAVIGATION", "detail": "-> /home", "path": "/chat"})
    r4 = c.get("/api/v1/?token=secret123&q=hello")
out = buf.getvalue()
for ln in out.splitlines():
    if any(t in ln for t in ["[BACKEND_REQ]", "[BACKEND_RESP]", "[USER_ACTION]", "[NAVIGATION]", "[ERROR]"]):
        print(ln)
print("STATUS", r1.status_code, r2.status_code, r3.status_code, r4.status_code)
