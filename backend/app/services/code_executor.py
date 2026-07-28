import subprocess
import tempfile
import os
import shutil
import time
import uuid
import asyncio
import logging
import signal
import threading
from typing import Optional, Dict, Any

logger = logging.getLogger(__name__)

CODE_TIMEOUT = 10
MAX_MEMORY_MB = 128
MAX_OUTPUT_SIZE = 1024 * 1024
MAX_CODE_SIZE = 1024 * 50

# 交互式执行：活跃进程会话存储
# key = session_id (str), value = { process: Popen, start_time: float, queue: Queue }
_active_sessions: Dict[str, Dict[str, Any]] = {}

# 用于精确检测 input() 等待的哨兵标记。
# 原理：在子进程中用 thin wrapper 覆盖内置 input()，调用前先向 stdout 写入此标记，
# 主线程读取到该标记即可 100% 确认程序正在等待 input()，从而与 sleep / 死循环 / 长时间计算
# （均无输出）精确区分，避免误弹输入框。该标记会从输出中剥离，不会展示给用户。
INPUT_WAIT_MAGIC = "<<<K12_INPUT_WAIT>>>"


class CodeExecutor:
    def __init__(self):
        self.use_docker = self._check_docker()
        logger.info(f"Code executor initialized with Docker: {self.use_docker}")

    def _check_docker(self) -> bool:
        try:
            result = subprocess.run(
                ["docker", "--version"],
                capture_output=True,
                text=True,
                timeout=5
            )
            return result.returncode == 0
        except (subprocess.CalledProcessError, FileNotFoundError, TimeoutError):
            return False

    async def run_python_code(self, code: str, stdin: str = "", timeout: int = CODE_TIMEOUT) -> Dict[str, Any]:
        if len(code) > MAX_CODE_SIZE:
            return {
                "success": False,
                "output": "",
                "error": f"代码长度超过限制（最大{MAX_CODE_SIZE}字节）",
                "time_used": 0,
                "memory_used": 0
            }

        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            None,
            self._run_python_code_sync,
            code,
            stdin,
            timeout
        )

    def _run_python_code_sync(self, code: str, stdin: str = "", timeout: int = CODE_TIMEOUT) -> Dict[str, Any]:
        try:
            if self.use_docker:
                return self._run_with_docker(code, stdin, timeout)
            else:
                return self._run_with_subprocess(code, stdin, timeout)
        except Exception as e:
            logger.error(f"Code execution error: {e}")
            return {
                "success": False,
                "output": "",
                "error": str(e),
                "time_used": 0,
                "memory_used": 0
            }

    def _run_with_docker(self, code: str, stdin: str = "", timeout: int = CODE_TIMEOUT) -> Dict[str, Any]:
        temp_dir = tempfile.mkdtemp()
        try:
            code_file = os.path.join(temp_dir, "main.py")
            with open(code_file, "w", encoding="utf-8") as f:
                f.write(code)

            if stdin:
                stdin_file = os.path.join(temp_dir, "input.txt")
                with open(stdin_file, "w", encoding="utf-8") as f:
                    f.write(stdin)

            command = [
                "docker", "run", "--rm",
                "-v", f"{temp_dir}:/app",
                "--memory", f"{MAX_MEMORY_MB}m",
                "--memory-swap", f"{MAX_MEMORY_MB}m",
                "--cpus", "1",
                "--network", "none",
                "--user", "nobody",
                "--security-opt", "no-new-privileges",
                "--cap-drop", "ALL",
                "-w", "/app",
                "python:3.11-slim",
                "python", "-c", code
            ]

            logger.info(f"Running Docker command: {' '.join(command[:5])}...")

            result = subprocess.run(
                command,
                input=stdin,
                capture_output=True,
                text=True,
                timeout=timeout + 2
            )

            output = result.stdout.strip() if result.stdout else ""
            error = result.stderr.strip() if result.stderr else ""

            if len(output) > MAX_OUTPUT_SIZE:
                output = output[:MAX_OUTPUT_SIZE] + "\n[Output truncated]"

            timeout_occurred = result.returncode == 137 or result.returncode == -9

            return {
                "success": result.returncode == 0,
                "output": output,
                "error": error,
                "time_used": timeout if timeout_occurred else timeout,
                "memory_used": 0,
                "timeout": timeout_occurred,
                "executor": "docker"
            }

        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    def _run_with_subprocess(self, code: str, stdin: str = "", timeout: int = CODE_TIMEOUT) -> Dict[str, Any]:
        temp_dir = tempfile.mkdtemp()
        try:
            code_file = os.path.join(temp_dir, "main.py")
            with open(code_file, "w", encoding="utf-8") as f:
                f.write(code)

            env = os.environ.copy()
            env.pop('PYTHONPATH', None)
            env.pop('PYTHONHOME', None)

            popen_kwargs: Dict[str, Any] = {
                "stdin": subprocess.PIPE,
                "stdout": subprocess.PIPE,
                "stderr": subprocess.PIPE,
                "text": True,
                "cwd": temp_dir,
                "env": env,
            }
            # preexec_fn 仅 Unix 支持；Windows 上直接传参会抛 ValueError。
            # _set_resource_limits 内部依赖 resource 模块（同样仅 Unix），
            # 因此在 Windows 上跳过资源限制设置（本地开发可接受）。
            if os.name != "nt":
                popen_kwargs["preexec_fn"] = self._set_resource_limits

            process = subprocess.Popen(["python", "-c", code], **popen_kwargs)

            stdout_data = ""
            stderr_data = ""
            timeout_occurred = False
            returncode = None

            try:
                stdout_data, stderr_data = process.communicate(input=stdin, timeout=timeout)
                returncode = process.returncode
            except subprocess.TimeoutExpired:
                self._kill_process(process)
                timeout_occurred = True
                returncode = -9

            output = stdout_data.strip() if stdout_data else ""
            error = stderr_data.strip() if stderr_data else ""

            if len(output) > MAX_OUTPUT_SIZE:
                output = output[:MAX_OUTPUT_SIZE] + "\n[Output truncated]"

            return {
                "success": returncode == 0,
                "output": output,
                "error": error,
                "time_used": timeout if timeout_occurred else timeout,
                "memory_used": 0,
                "timeout": timeout_occurred,
                "executor": "subprocess"
            }

        except Exception as e:
            return {
                "success": False,
                "output": "",
                "error": str(e),
                "time_used": 0,
                "memory_used": 0,
                "executor": "subprocess"
            }
        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    def _set_resource_limits(self):
        try:
            import resource
            soft, hard = resource.getrlimit(resource.RLIMIT_AS)
            resource.setrlimit(resource.RLIMIT_AS, (MAX_MEMORY_MB * 1024 * 1024, hard))
        except:
            pass

    def _kill_process(self, process: subprocess.Popen):
        try:
            process.terminate()
            process.wait(timeout=1)
        except subprocess.TimeoutExpired:
            try:
                process.kill()
                process.wait(timeout=1)
            except:
                pass

    async def run_interactive(self, code: str, timeout: int = CODE_TIMEOUT) -> Dict[str, Any]:
        """启动交互式代码执行，返回初始输出或等待输入状态。

        与 run_python_code 不同：
        - 不使用 communicate()（一次性）
        - 增量读取 stdout，检测进程是否在等待 input()
        - 返回 session_id 供后续 send_input() 继续
        """
        if len(code) > MAX_CODE_SIZE:
            return {"success": False, "error": f"代码长度超过限制（最大{MAX_CODE_SIZE}字节）", "session_id": None}

        import uuid
        session_id = str(uuid.uuid4())[:8]

        loop = asyncio.get_event_loop()
        result = await loop.run_in_executor(
            None,
            self._run_interactive_sync,
            code,
            session_id,
            timeout
        )
        return result

    def _run_interactive_sync(self, code: str, session_id: str, timeout: int = CODE_TIMEOUT) -> Dict[str, Any]:
        """同步版交互式执行：使用后台线程读取 stdout，主线程用 queue 超时检测 input() 等待。

        解决 Windows 上 process.stdout.readline() 阻塞死锁问题。
        """
        import queue as queue_module

        temp_dir = tempfile.mkdtemp()
        process = None
        output_queue: queue_module.Queue = queue_module.Queue()

        def stdout_reader():
            """后台线程：持续逐字符读取子进程 stdout，批量放入队列。

            使用 read(1) 而非 readline()，因为 input() 提示语不带换行符，readline() 会阻塞。
            逐字符读取但「批量入队」：遇到哨兵标记 / 行尾(大缓冲) / 超过 8KB 才刷新，
            既保证 input 提示与哨兵标记即时送达，又避免大量输出时逐字符入队带来的性能问题。
            """
            buf = ""
            try:
                while True:
                    ch = process.stdout.read(1)
                    if ch:
                        buf += ch
                        if INPUT_WAIT_MAGIC in buf or len(buf) >= 8192:
                            output_queue.put(("DATA", buf))
                            buf = ""
                        elif ch == '\n' and len(buf) >= 4096:
                            output_queue.put(("DATA", buf))
                            buf = ""
                        # 否则继续累积（小段输出 / 无换行提示，等哨兵或 EOF 再刷新）
                    else:
                        # read(1) 返回空串 → EOF，进程结束
                        if buf:
                            output_queue.put(("DATA", buf))
                            buf = ""
                        process.wait(timeout=2)
                        output_queue.put(("DONE", None))
                        return
            except Exception as e:
                if buf:
                    output_queue.put(("DATA", buf))
                output_queue.put(("ERROR", str(e)))

        try:
            # 写入代码文件（前置一个 thin wrapper：覆盖内置 input()，调用前写入哨兵标记）
            wrapper = (
                "import builtins as _k12_b, sys as _k12_s\n"
                "_k12_magic = " + repr(INPUT_WAIT_MAGIC) + "\n"
                "_k12_orig_input = _k12_b.input\n"
                "def _k12_wrapped_input(prompt=''):\n"
                "    if prompt:\n"
                "        _k12_s.stdout.write(str(prompt)); _k12_s.stdout.flush()\n"
                "    _k12_s.stdout.write(_k12_magic); _k12_s.stdout.flush()\n"
                "    return _k12_orig_input('')\n"
                "_k12_b.input = _k12_wrapped_input\n"
                "\n"
            )
            code_file = os.path.join(temp_dir, "main.py")
            with open(code_file, "w", encoding="utf-8") as f:
                f.write(wrapper + code)

            env = os.environ.copy()
            env.pop('PYTHONPATH', None)
            env.pop('PYTHONHOME', None)

            popen_kwargs = {
                "stdin": subprocess.PIPE,
                "stdout": subprocess.PIPE,
                "stderr": subprocess.STDOUT,   # 合并 stderr 到 stdout
                "text": True,
                "cwd": temp_dir,
                "env": env,
                "bufsize": 0,                  # 0 = 完全无缓冲（比 bufsize=1 更可靠）
            }

            process = subprocess.Popen(["python", "-u", code_file], **popen_kwargs)

            # 注册会话（含后台读线程的队列，供 send_input 复用，避免多线程争抢同一 stdout）
            _active_sessions[session_id] = {
                "process": process,
                "start_time": time.time(),
                "queue": output_queue,
            }

            # 启动后台读线程
            reader_thread = threading.Thread(target=stdout_reader, daemon=True)
            reader_thread.start()

            # ===== 主线程：收集输出，通过哨兵标记精确检测 input() 等待 =====
            output_buffer = ""       # 累积输出（含无换行的 input 提示）
            get_timeout = 0.5        # 每次 queue.get 最多等 0.5 秒
            start_time = time.time()

            while True:
                try:
                    msg_type, msg_data = output_queue.get(timeout=get_timeout)

                    if msg_type == "DATA":
                        output_buffer += msg_data
                        # 精确检测：子进程调用 input() 时写入了哨兵标记
                        if INPUT_WAIT_MAGIC in output_buffer:
                            output_str = output_buffer.replace(INPUT_WAIT_MAGIC, "").strip()
                            logger.info(f"[交互执行] 哨兵标记命中 → input() 等待, session={session_id}")
                            return {
                                "success": None,
                                "output": output_str,
                                "error": "",
                                "waiting_for_input": True,
                                "running": True,
                                "session_id": session_id,
                                "time_used": 0,
                            }
                        continue

                    elif msg_type == "DONE":
                        # 进程正常结束
                        process.wait()
                        _active_sessions.pop(session_id, None)
                        output_str = output_buffer.replace(INPUT_WAIT_MAGIC, "").strip()
                        return {
                            "success": process.returncode == 0,
                            "output": output_str,
                            "error": "",
                            "waiting_for_input": False,
                            "running": False,
                            "session_id": session_id,
                            "time_used": timeout,
                        }

                    elif msg_type == "ERROR":
                        _active_sessions.pop(session_id, None)
                        return {"success": False, "error": msg_data, "waiting_for_input": False, "running": False, "session_id": session_id}

                except queue_module.Empty:
                    # 队列暂时无数据。区分三种情况：
                    #   1) 进程已结束 → 等后台线程写 DONE（下一轮会收到）
                    #   2) 进程仍在运行（sleep / 计算 / 死循环，均无输出）→ 继续等待，
                    #      直到超过总超时后判定为“仍在运行”，交由前端“停止”按钮终止
                    #   3) 真正的 input() 等待由哨兵标记精准捕获，不会误判到这里
                    if time.time() - start_time > timeout:
                        if process.poll() is None:
                            # 超时仍未结束 → 视为仍在运行，保留会话
                            output_str = output_buffer.replace(INPUT_WAIT_MAGIC, "").strip()
                            logger.info(f"[交互执行] 超过 {timeout}s 仍在运行, session={session_id} → 返回 running=True")
                            return {
                                "success": None,
                                "output": output_str,
                                "error": "",
                                "waiting_for_input": False,
                                "running": True,
                                "session_id": session_id,
                                "time_used": timeout,
                            }
                        # 进程已结束但未收到 DONE（异常），强制收尾
                        process.wait()
                        _active_sessions.pop(session_id, None)
                        output_str = output_buffer.replace(INPUT_WAIT_MAGIC, "").strip()
                        return {
                            "success": process.returncode == 0,
                            "output": output_str,
                            "error": "",
                            "waiting_for_input": False,
                            "running": False,
                            "session_id": session_id,
                            "time_used": timeout,
                        }
                    # 未到总超时 → 继续等待输出 / 哨兵标记
                    continue

        except Exception as e:
            if process:
                try:
                    process.terminate()
                    process.wait(timeout=1)
                except Exception:
                    pass
            _active_sessions.pop(session_id, None)
            return {"success": False, "error": str(e), "waiting_for_input": False, "session_id": session_id}
        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    def send_input(self, session_id: str, user_input: str, timeout: int = CODE_TIMEOUT) -> Dict[str, Any]:
        """向正在等待 input() 的进程发送用户输入，继续读取后续输出。

        复用 run_interactive 启动时创建的同一后台读线程与队列（避免多线程争抢同一 stdout）。
        """
        import queue as queue_module

        session = _active_sessions.get(session_id)
        if not session:
            return {"success": False, "error": "会话不存在或已过期", "waiting_for_input": False}

        process = session["process"]
        output_queue = session["queue"]

        if process.poll() is not None:
            _active_sessions.pop(session_id, None)
            return {"success": False, "error": "程序已结束", "waiting_for_input": False}

        try:
            # 发送输入
            process.stdin.write(user_input + "\n")
            process.stdin.flush()

            # 主线程：从 run_interactive 创建的后台读线程队列收集后续输出
            output_buffer = ""
            get_timeout = 0.5
            start_time = time.time()

            while True:
                try:
                    msg_type, msg_data = output_queue.get(timeout=get_timeout)

                    if msg_type == "DATA":
                        output_buffer += msg_data
                        # 精确检测：子进程再次调用 input() 写入了哨兵标记
                        if INPUT_WAIT_MAGIC in output_buffer:
                            output_str = output_buffer.replace(INPUT_WAIT_MAGIC, "").strip()
                            logger.info(f"[交互执行-send] 哨兵标记命中 → 再次 input() 等待, session={session_id}")
                            return {
                                "success": None,
                                "output": output_str,
                                "error": "",
                                "waiting_for_input": True,
                                "running": True,
                                "session_id": session_id,
                            }
                        continue

                    elif msg_type == "DONE":
                        process.wait()
                        _active_sessions.pop(session_id, None)
                        output_str = output_buffer.replace(INPUT_WAIT_MAGIC, "").strip()
                        return {
                            "success": process.returncode == 0,
                            "output": output_str,
                            "error": "",
                            "waiting_for_input": False,
                            "running": False,
                            "session_id": session_id,
                        }

                    elif msg_type == "ERROR":
                        _active_sessions.pop(session_id, None)
                        return {"success": False, "error": msg_data, "waiting_for_input": False, "running": False}

                except queue_module.Empty:
                    if time.time() - start_time > timeout:
                        if process.poll() is None:
                            # 超时仍在运行 → 保留会话，交由前端“停止”按钮
                            output_str = output_buffer.replace(INPUT_WAIT_MAGIC, "").strip()
                            logger.info(f"[交互执行-send] 超过 {timeout}s 仍在运行, session={session_id} → 返回 running=True")
                            return {
                                "success": None,
                                "output": output_str,
                                "error": "",
                                "waiting_for_input": False,
                                "running": True,
                                "session_id": session_id,
                            }
                        process.wait()
                        _active_sessions.pop(session_id, None)
                        output_str = output_buffer.replace(INPUT_WAIT_MAGIC, "").strip()
                        return {
                            "success": process.returncode == 0,
                            "output": output_str,
                            "error": "",
                            "waiting_for_input": False,
                            "running": False,
                            "session_id": session_id,
                        }
                    # 未到总超时 → 继续等待输出 / 哨兵标记
                    continue

        except Exception as e:
            try:
                process.terminate()
                process.wait(timeout=1)
            except Exception:
                pass
            _active_sessions.pop(session_id, None)
            return {"success": False, "error": str(e), "waiting_for_input": False}

    def kill_session(self, session_id: str) -> None:
        """强制终止一个交互式会话的进程。"""
        session = _active_sessions.pop(session_id, None)
        if session:
            try:
                session["process"].terminate()
                session["process"].wait(timeout=1)
            except Exception:
                try:
                    session["process"].kill()
                except Exception:
                    pass

    async def run_test_cases(self, code: str, test_cases: list) -> Dict[str, Any]:
        results = []
        total_passed = 0

        for i, test_case in enumerate(test_cases):
            stdin = test_case.get("input", "")
            expected = test_case.get("expected", "")
            is_hidden = test_case.get("hidden", False)

            result = await self.run_python_code(code, stdin)

            # 判题规则：
            # - expected 为空（如 turtle 图形题等“无文本输出 / 仅要求成功运行”的题目）：
            #   只要代码成功执行（无报错）即通过，不再强求 stdout 等于空串。
            # - 其余题目：要求运行成功且 stdout 与 expected 一致。
            #   注意：运行器返回的 stdout 通常带末尾换行/空白，与 expected 字符串直接比较
            #   容易因“纯格式差异”（多出 \n 或空格）误判失败。因此两侧都 rstrip 后再比较，
            #   仅忽略结尾空白，严格保留所有有意义的字符（含中间空格）。
            actual = result["output"]
            if expected == "":
                passed = result["success"]
            else:
                passed = result["success"] and actual.rstrip() == expected.rstrip()
            
            if passed:
                total_passed += 1

            results.append({
                "case_index": i + 1,
                "input": stdin if not is_hidden else "***",
                "expected": expected if not is_hidden else "***",
                "actual": result["output"],
                "passed": passed,
                "hidden": is_hidden,
                "error": result["error"] if not passed else ""
            })

        return {
            "total_cases": len(test_cases),
            "passed_cases": total_passed,
            "failed_cases": len(test_cases) - total_passed,
            "results": results,
            "all_passed": total_passed == len(test_cases)
        }


code_executor = CodeExecutor()
