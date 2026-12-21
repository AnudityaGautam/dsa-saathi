import httpx
from typing import Any, Dict, List
from app.core.config import get_settings

settings = get_settings()

JUDGE0_LANGUAGE_IDS = {
    "python": 71,   # Python 3.8.1+
    "cpp": 54,      # C++ (GCC 9.2.0)
    "java": 62,     # Java (OpenJDK 13.0.1)
}


async def execute_code_batch(
    language: str,
    code: str,
    test_cases: List[Dict[str, Any]],
    time_limit_sec: float = 2.0,
) -> Dict[str, Any]:
    """
    Execute student code in an isolated execution service (never inside FastAPI).
    Supports 'local_worker' (separate isolated microservice) or 'judge0'.
    """
    if settings.EXECUTOR_MODE == "judge0":
        return await _execute_via_judge0(language, code, test_cases, time_limit_sec)
    return await _execute_via_local_worker(language, code, test_cases, time_limit_sec)


async def _execute_via_local_worker(
    language: str,
    code: str,
    test_cases: List[Dict[str, Any]],
    time_limit_sec: float,
) -> Dict[str, Any]:
    url = f"{settings.LOCAL_EXECUTOR_URL.rstrip('/')}/execute"
    headers = {"X-Executor-Secret": settings.EXECUTOR_SHARED_SECRET}
    payload = {
        "language": language,
        "code": code,
        "test_cases": test_cases,
        "time_limit_sec": time_limit_sec,
    }
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            resp.raise_for_status()
            return resp.json()
    except httpx.ConnectError:
        return {
            "status": "Execution Service Unavailable",
            "passed_count": 0,
            "total_count": len(test_cases),
            "runtime_ms": 0.0,
            "stderr": (
                "Could not connect to the isolated code executor service at "
                f"{settings.LOCAL_EXECUTOR_URL}. Start it with: "
                "python executor/server.py"
            ),
            "results": [],
        }
    except Exception as exc:
        return {
            "status": "Execution Error",
            "passed_count": 0,
            "total_count": len(test_cases),
            "runtime_ms": 0.0,
            "stderr": str(exc),
            "results": [],
        }


async def _execute_via_judge0(
    language: str,
    code: str,
    test_cases: List[Dict[str, Any]],
    time_limit_sec: float,
) -> Dict[str, Any]:
    lang_id = JUDGE0_LANGUAGE_IDS.get(language)
    if not lang_id:
        return {
            "status": "Compilation Error",
            "passed_count": 0,
            "total_count": len(test_cases),
            "runtime_ms": 0.0,
            "stderr": f"Unsupported language: {language}",
            "results": [],
        }

    headers: Dict[str, str] = {"Content-Type": "application/json"}
    if settings.JUDGE0_API_KEY:
        headers["X-Auth-Token"] = settings.JUDGE0_API_KEY

    results = []
    passed_count = 0
    total_runtime = 0.0
    overall_status = "Accepted"
    last_stderr = ""

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            for tc in test_cases:
                resp = await client.post(
                    f"{settings.JUDGE0_URL.rstrip('/')}/submissions?base64_encoded=false&wait=true",
                    headers=headers,
                    json={
                        "language_id": lang_id,
                        "source_code": code,
                        "stdin": tc["input_data"],
                        "expected_output": tc["expected_output"],
                        "cpu_time_limit": time_limit_sec,
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                status_desc = (data.get("status") or {}).get("description", "Runtime Error")
                stdout = (data.get("stdout") or "").strip()
                stderr = (data.get("stderr") or data.get("compile_output") or "").strip()
                rt_ms = float(data.get("time") or 0) * 1000.0
                total_runtime += rt_ms

                if status_desc == "Accepted":
                    passed_count += 1
                else:
                    if overall_status == "Accepted":
                        overall_status = status_desc
                    if stderr:
                        last_stderr = stderr

                results.append(
                    {
                        "test_case_id": tc.get("id"),
                        "status": status_desc,
                        "actual_output": stdout,
                        "expected_output": tc["expected_output"].strip(),
                        "runtime_ms": round(rt_ms, 2),
                        "error_message": stderr,
                    }
                )
    except Exception as exc:
        return {
            "status": "Execution Service Unavailable",
            "passed_count": 0,
            "total_count": len(test_cases),
            "runtime_ms": 0.0,
            "stderr": f"Judge0 request failed: {exc}",
            "results": [],
        }

    return {
        "status": overall_status,
        "passed_count": passed_count,
        "total_count": len(test_cases),
        "runtime_ms": round(total_runtime, 2),
        "stderr": last_stderr,
        "results": results,
    }
