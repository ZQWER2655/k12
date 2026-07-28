import subprocess
import tempfile
import os
from typing import Optional

async def execute_python_code(code: str, timeout: int = 30) -> dict:
    with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
        f.write(code)
        temp_file = f.name
    
    try:
        result = subprocess.run(
            ['python', temp_file],
            capture_output=True,
            text=True,
            timeout=timeout
        )
        
        return {
            'output': result.stdout,
            'error': result.stderr if result.returncode != 0 else None,
            'status': 'completed' if result.returncode == 0 else 'error',
            'return_code': result.returncode
        }
    except subprocess.TimeoutExpired:
        return {
            'output': '',
            'error': f'代码执行超时（超过{timeout}秒）',
            'status': 'error',
            'return_code': -1
        }
    finally:
        os.unlink(temp_file)

async def execute_code(code: str, language: str = 'python', timeout: int = 30) -> dict:
    if language.lower() == 'python':
        return await execute_python_code(code, timeout)
    else:
        return {
            'output': '',
            'error': f'不支持的编程语言: {language}',
            'status': 'error',
            'return_code': -1
        }
