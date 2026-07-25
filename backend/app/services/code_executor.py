import subprocess
import tempfile
import os
import shutil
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
            # - 其余题目：要求运行成功且 stdout 与 expected 完全一致。
            if expected == "":
                passed = result["success"]
            else:
                passed = result["success"] and result["output"] == expected
            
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
