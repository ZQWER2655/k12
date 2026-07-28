#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
launcher.py —— 替代 start.bat / stop.bat 的统一启动器（Windows / 类 Unix 通用）。

功能：
  1) 复刻 start.bat：
       - 启动前清理占用 8000 / 5173 / 5177 端口的残留进程；
       - 若 frontend/node_modules 不存在则执行 npm install；
       - 启动后端  : cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
       - 启动前端  : cd frontend && npm run dev   (Vite, 默认 5173)
     所有进程的 stdout/stderr 实时镜像到控制台，并 tee 到 launcher.log。
  2) 复刻 stop.bat：
       python launcher.py stop  -> 按端口强杀 8000 / 5173 / 5177 的监听进程。
  3) 优雅退出：Ctrl+C 向子进程发送终止信号并清理端口。

可观测性：后端会输出 [BACKEND_REQ]/[BACKEND_RESP]/[API_OUT]/[API_IN]/[USER_ACTION]/
[NAVIGATION]/[ERROR] 结构化轨迹；前端埋点把用户点击与路由跳转上报到后端并打印。
本启动器只是把这些真实日志汇聚到同一控制台，不引入任何业务逻辑改动。

用法：
  python launcher.py            # 启动前后端
  python launcher.py stop       # 停止（按端口清理）
  python launcher.py status     # 查看 8000/5173/5177 端口占用情况
"""

import os
import sys
import time
import signal
import subprocess
import threading
from datetime import datetime

# ===== 路径 =====
ROOT = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT, "backend")
FRONTEND_DIR = os.path.join(ROOT, "frontend")
LOG_FILE = os.path.join(ROOT, "launcher.log")
PORTS = [8000, 5173, 5177]

IS_WINDOWS = os.name == "nt"

BACKEND_CMD = [
    sys.executable, "-m", "uvicorn",
    "app.main:app", "--reload",
    "--host", "0.0.0.0", "--port", "8000",
]
FRONTEND_CMD = "npm run dev"


def _ts() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def launcher_log(msg: str) -> None:
    line = f"[{_ts()}] [LAUNCHER] {msg}"
    print(line, flush=True)
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass


# ===== 端口清理（复刻 stop.bat 的强杀逻辑） =====
def _pids_on_port_windows(port: int):
    pids = set()
    try:
        out = subprocess.run(
            f'netstat -ano | findstr :{port}',
            shell=True, capture_output=True, text=True,
        ).stdout
        for line in out.splitlines():
            if "LISTENING" in line:
                parts = line.split()
                pid = parts[-1]
                if pid.isdigit():
                    pids.add(pid)
    except Exception:
        pass
    return pids


def _pids_on_port_posix(port: int):
    pids = set()
    try:
        out = subprocess.run(
            f"lsof -ti tcp:{port} -sTCP:LISTEN",
            shell=True, capture_output=True, text=True,
        ).stdout
        for line in out.splitlines():
            line = line.strip()
            if line.isdigit():
                pids.add(line)
    except Exception:
        pass
    return pids


def pids_on_port(port: int):
    return _pids_on_port_windows(port) if IS_WINDOWS else _pids_on_port_posix(port)


def kill_pid(pid: str) -> None:
    try:
        if IS_WINDOWS:
            subprocess.run(f"taskkill /F /PID {pid} /T", shell=True,
                            capture_output=True, text=True)
        else:
            os.kill(int(pid), signal.SIGKILL)
    except Exception:
        pass


def free_ports(ports) -> None:
    for port in ports:
        pids = pids_on_port(port)
        for pid in pids:
            launcher_log(f"释放端口 {port} 的进程 PID={pid}")
            kill_pid(pid)
        if pids:
            time.sleep(1)


# ===== 输出镜像（带前缀 + tee） =====
def _pump(tag: str, stream, stop_event: threading.Event):
    try:
        for raw in iter(stream.readline, ""):
            if not raw:
                if stop_event.is_set():
                    break
                continue
            line = raw.rstrip("\n").rstrip("\r")
            if not line:
                continue
            print(f"[{tag}] {line}", flush=True)
            try:
                with open(LOG_FILE, "a", encoding="utf-8") as f:
                    f.write(f"[{tag}] {line}\n")
            except Exception:
                pass
    except Exception:
        pass


# ===== 前端依赖检查（复刻 start.bat 2/4） =====
def ensure_frontend_deps() -> None:
    node_modules = os.path.join(FRONTEND_DIR, "node_modules")
    if not os.path.isdir(node_modules):
        launcher_log("未检测到 frontend/node_modules，执行 npm install ...")
        try:
            subprocess.run("npm install", shell=True, cwd=FRONTEND_DIR, check=True)
        except subprocess.CalledProcessError as e:
            launcher_log(f"npm install 失败：{e}")
    else:
        launcher_log("frontend/node_modules 已存在，跳过 npm install")


# ===== 主流程 =====
def cmd_status():
    for port in PORTS:
        pids = pids_on_port(port)
        if pids:
            print(f"端口 {port}: 被占用 (PID={','.join(sorted(pids))})")
        else:
            print(f"端口 {port}: 空闲")


def cmd_stop():
    launcher_log("执行停止：按端口清理 8000/5173/5177 ...")
    free_ports(PORTS)
    launcher_log("停止完成。")


def cmd_start():
    launcher_log("==== 启动 K12 学习伙伴（前端 + 后端）====")
    free_ports(PORTS)          # 等价于 start.bat 步骤 1/4
    ensure_frontend_deps()     # 等价于 start.bat 步骤 2/4

    procs = []
    threads = []
    stop_event = threading.Event()

    # 子进程环境变量：强制 UTF-8，避免 Windows 控制台中文乱码（日志文件始终 UTF-8）
    child_env = dict(os.environ)
    child_env["PYTHONUTF8"] = "1"
    child_env["PYTHONIOENCODING"] = "utf-8"

    # 后端
    launcher_log(f"启动后端: {' '.join(BACKEND_CMD)} (cwd={BACKEND_DIR})")
    be = subprocess.Popen(
        BACKEND_CMD, cwd=BACKEND_DIR, env=child_env,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", bufsize=1,
    )
    procs.append(be)
    t_be = threading.Thread(target=_pump, args=("BACKEND", be.stdout, stop_event), daemon=True)
    t_be.start()
    threads.append(t_be)

    # 前端
    launcher_log(f"启动前端: {FRONTEND_CMD} (cwd={FRONTEND_DIR})")
    fe = subprocess.Popen(
        FRONTEND_CMD, cwd=FRONTEND_DIR, shell=True, env=child_env,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", bufsize=1,
    )
    procs.append(fe)
    t_fe = threading.Thread(target=_pump, args=("FRONTEND", fe.stdout, stop_event), daemon=True)
    t_fe.start()
    threads.append(t_fe)

    launcher_log("前后端已启动。Ctrl+C 可优雅退出；或用 `python launcher.py stop` 停止。")
    launcher_log("控制台将实时显示用户操作与前后端交互轨迹（见 [BACKEND_REQ]/[API_OUT] 等标记）。")

    try:
        # 主线程等待任一子进程退出（异常退出时及时感知）
        while True:
            for p in procs:
                if p.poll() is not None:
                    launcher_log(f"子进程异常退出 (code={p.returncode})，停止启动器。")
                    raise KeyboardInterrupt
            time.sleep(0.5)
    except KeyboardInterrupt:
        launcher_log("收到退出信号，正在优雅停止子进程 ...")
        stop_event.set()
        for p in procs:
            try:
                if IS_WINDOWS:
                    # Windows 下 TerminateProcess
                    p.terminate()
                else:
                    p.send_signal(signal.SIGTERM)
            except Exception:
                pass
        # 等待一小段时间后强制结束，并按端口兜底清理（uvicorn --reload 会产生子进程）
        time.sleep(2)
        for p in procs:
            try:
                if p.poll() is None:
                    p.kill()
            except Exception:
                pass
        free_ports(PORTS)
        launcher_log("已停止。")


def main():
    if len(sys.argv) > 1:
        arg = sys.argv[1].lower()
        if arg in ("stop", "kill"):
            cmd_stop()
            return
        if arg in ("status", "ps"):
            cmd_status()
            return
        if arg in ("start", "run"):
            cmd_start()
            return
        print(f"未知参数: {arg}\n用法: python launcher.py [start|stop|status]")
        sys.exit(1)
    cmd_start()


if __name__ == "__main__":
    main()
