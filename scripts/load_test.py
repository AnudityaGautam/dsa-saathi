import asyncio
import statistics
import time
import httpx

BASE_URL = "http://127.0.0.1:8000"


async def run_scenario(concurrency: int, requests_per_user: int = 3):
    latencies = []
    errors = 0

    async def worker(client: httpx.AsyncClient):
        nonlocal errors
        for path in ["/health", "/api/v1/questions?page=1&page_size=10", "/api/v1/questions/pair-sum-indices"][:requests_per_user]:
            t0 = time.perf_counter()
            try:
                r = await client.get(f"{BASE_URL}{path}")
                if r.status_code >= 400:
                    errors += 1
            except Exception:
                errors += 1
            latencies.append((time.perf_counter() - t0) * 1000.0)

    t_start = time.perf_counter()
    async with httpx.AsyncClient(timeout=15.0) as client:
        await asyncio.gather(*[worker(client) for _ in range(concurrency)])
    total_s = time.perf_counter() - t_start

    total_reqs = len(latencies)
    p50 = statistics.median(latencies) if latencies else 0
    p95 = sorted(latencies)[int(0.95 * len(latencies)) - 1] if latencies else 0
    rps = total_reqs / total_s if total_s > 0 else 0
    err_rate = (errors / total_reqs * 100.0) if total_reqs else 0
    print(f"Concurrency={concurrency:3d} | Reqs={total_reqs:3d} | p50={p50:6.1f}ms | p95={p95:6.1f}ms | RPS={rps:6.1f} | Errors={err_rate:.1f}%")


async def main():
    for c in (10, 50, 100):
        await run_scenario(c)


if __name__ == "__main__":
    asyncio.run(main())
