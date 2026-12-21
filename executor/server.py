import os
import shutil
import subprocess
import tempfile
import time
from typing import Any, Dict, List, Optional
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
import uvicorn

SHARED_SECRET = os.getenv("EXECUTOR_SHARED_SECRET", "dev-executor-secret-change-in-prod")
MAX_OUTPUT_CHARS = 16384
MAX_CODE_BYTES = 65536
MAX_TEST_CASES = 50
MAX_TIME_LIMIT_SEC = 5.0

app = FastAPI(title="DSA Saathi Isolated Code Executor", version="1.0.0")


class TestCaseIn(BaseModel):
    id: Optional[int] = None
    input_data: str
    expected_output: str = ""


class ExecuteRequest(BaseModel):
    language: str
    code: str
    test_cases: List[TestCaseIn]
    time_limit_sec: float = 2.0


def _clean_output(text: str) -> str:
    lines = [line.rstrip() for line in text.replace("\r\n", "\n").strip().split("\n")]
    return "\n".join(lines).strip()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "python": True,
        "cpp": shutil.which("g++") is not None,
        "java": shutil.which("javac") is not None and shutil.which("java") is not None,
    }


@app.post("/execute")
def execute(payload: ExecuteRequest, x_executor_secret: Optional[str] = Header(default=None)):
    if x_executor_secret != SHARED_SECRET:
        raise HTTPException(status_code=401, detail="Invalid executor secret")

    lang = payload.language.lower()
    if lang not in ("python", "cpp", "java"):
        raise HTTPException(status_code=400, detail=f"Unsupported language: {lang}")
    if len(payload.code.encode("utf-8")) > MAX_CODE_BYTES:
        raise HTTPException(status_code=400, detail="Code size exceeds 64KB limit")
    if len(payload.test_cases) > MAX_TEST_CASES:
        raise HTTPException(status_code=400, detail="Too many test cases")
    time_limit = max(0.5, min(float(payload.time_limit_sec), MAX_TIME_LIMIT_SEC))

    with tempfile.TemporaryDirectory(prefix="dsasaathi_exec_") as tmpdir:
        run_cmd: List[str] = []

        if lang == "python":
            src = os.path.join(tmpdir, "solution.py")
            with open(src, "w", encoding="utf-8") as f:
                f.write(payload.code)
            python_bin = os.getenv("PYTHON_BIN", "python")
            run_cmd = [python_bin, "-I", src]

        elif lang == "cpp":
            if not shutil.which("g++"):
                return {
                    "status": "Compilation Error",
                    "passed_count": 0,
                    "total_count": len(payload.test_cases),
                    "runtime_ms": 0.0,
                    "stderr": "g++ compiler is not installed on this host. Use Python or configure Judge0 CE.",
                    "results": [],
                }
            src = os.path.join(tmpdir, "solution.cpp")
            exe = os.path.join(tmpdir, "solution.exe" if os.name == "nt" else "solution")
            with open(src, "w", encoding="utf-8") as f:
                f.write(payload.code)
            comp = subprocess.run(
                ["g++", "-O2", "-std=c++17", src, "-o", exe],
                cwd=tmpdir,
                capture_output=True,
                text=True,
                timeout=15,
            )
            if comp.returncode != 0:
                return {
                    "status": "Compilation Error",
                    "passed_count": 0,
                    "total_count": len(payload.test_cases),
                    "runtime_ms": 0.0,
                    "stderr": comp.stderr[:MAX_OUTPUT_CHARS],
                    "results": [],
                }
            run_cmd = [exe]

        elif lang == "java":
            if not shutil.which("javac") or not shutil.which("java"):
                return {
                    "status": "Compilation Error",
                    "passed_count": 0,
                    "total_count": len(payload.test_cases),
                    "runtime_ms": 0.0,
                    "stderr": "javac (JDK) is not installed on this host. Use Python/C++ or configure Judge0 CE.",
                    "results": [],
                }
            src = os.path.join(tmpdir, "Main.java")
            with open(src, "w", encoding="utf-8") as f:
                f.write(payload.code)
            comp = subprocess.run(
                ["javac", src],
                cwd=tmpdir,
                capture_output=True,
                text=True,
                timeout=15,
            )
            if comp.returncode != 0:
                return {
                    "status": "Compilation Error",
                    "passed_count": 0,
                    "total_count": len(payload.test_cases),
                    "runtime_ms": 0.0,
                    "stderr": comp.stderr[:MAX_OUTPUT_CHARS],
                    "results": [],
                }
            run_cmd = ["java", "-Xmx128m", "-cp", tmpdir, "Main"]

        results: List[Dict[str, Any]] = []
        passed_count = 0
        total_runtime = 0.0
        overall_status = "Accepted"
        last_stderr = ""

        # Minimal isolated environment
        safe_env = {
            "PATH": os.environ.get("PATH", ""),
            "SYSTEMROOT": os.environ.get("SYSTEMROOT", ""),
        }

        for tc in payload.test_cases:
            start = time.perf_counter()
            try:
                proc = subprocess.run(
                    run_cmd,
                    input=tc.input_data,
                    cwd=tmpdir,
                    env=safe_env,
                    capture_output=True,
                    text=True,
                    timeout=time_limit,
                )
                elapsed_ms = (time.perf_counter() - start) * 1000.0
                total_runtime += elapsed_ms
                stdout = _clean_output(proc.stdout[:MAX_OUTPUT_CHARS])
                stderr = proc.stderr[:MAX_OUTPUT_CHARS].strip()

                if proc.returncode != 0:
                    tc_status = "Runtime Error"
                    if overall_status == "Accepted":
                        overall_status = "Runtime Error"
                    last_stderr = stderr or f"Process exited with code {proc.returncode}"
                elif tc.expected_output == "" or stdout == _clean_output(tc.expected_output):
                    tc_status = "Accepted"
                    passed_count += 1
                else:
                    tc_status = "Wrong Answer"
                    if overall_status == "Accepted":
                        overall_status = "Wrong Answer"

                results.append(
                    {
                        "test_case_id": tc.id,
                        "status": tc_status,
                        "actual_output": stdout,
                        "expected_output": _clean_output(tc.expected_output),
                        "runtime_ms": round(elapsed_ms, 2),
                        "error_message": stderr,
                    }
                )
            except subprocess.TimeoutExpired:
                elapsed_ms = payload.time_limit_sec * 1000.0
                total_runtime += elapsed_ms
                if overall_status == "Accepted":
                    overall_status = "Time Limit Exceeded"
                last_stderr = f"Execution exceeded {payload.time_limit_sec}s time limit."
                results.append(
                    {
                        "test_case_id": tc.id,
                        "status": "Time Limit Exceeded",
                        "actual_output": "",
                        "expected_output": _clean_output(tc.expected_output),
                        "runtime_ms": round(elapsed_ms, 2),
                        "error_message": last_stderr,
                    }
                )

        return {
            "status": overall_status,
            "passed_count": passed_count,
            "total_count": len(payload.test_cases),
            "runtime_ms": round(total_runtime, 2),
            "stderr": last_stderr,
            "results": results,
        }


if __name__ == "__main__":
    uvicorn.run("server:app", host="127.0.0.1", port=8001, reload=False)
