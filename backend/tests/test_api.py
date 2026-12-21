import os
import sys
import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_auth_and_onboarding_flow():
    email = "pytest_user@dsasaathi.dev"
    username = "pytest_user"
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "username": username, "full_name": "Py Test", "password": "Password@123"},
    )
    if reg.status_code == 409:
        login = client.post("/api/v1/auth/login", json={"email_or_username": email, "password": "Password@123"})
        assert login.status_code == 200
        token = login.json()["access_token"]
    else:
        assert reg.status_code == 201
        token = reg.json()["access_token"]

    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["username"] == username

    onb = client.put(
        "/api/v1/auth/onboarding",
        headers=headers,
        json={
            "experience_level": "beginner",
            "preferred_language": "python",
            "current_dsa_knowledge": "arrays",
            "learning_goal": "campus_placement",
            "target_duration_days": 90,
            "daily_practice_minutes": 45,
            "explanation_style": "analogy_first",
        },
    )
    assert onb.status_code == 200
    assert onb.json()["profile"]["onboarding_completed"] is True


def test_questions_library_and_filters():
    r = client.get("/api/v1/questions?page=1&page_size=5")
    assert r.status_code == 200
    data = r.json()
    assert data["total"] >= 20
    assert len(data["items"]) == 5

    easy = client.get("/api/v1/questions?difficulty=easy")
    assert easy.status_code == 200
    assert all(q["difficulty"] == "easy" for q in easy.json()["items"])

    detail = client.get("/api/v1/questions/pair-sum-indices")
    assert detail.status_code == 200
    qd = detail.json()
    assert len(qd["approaches"]) >= 2
    assert "analogy" in qd["understand_mode"]


def test_ai_and_learning_endpoints():
    login = client.post("/api/v1/auth/login", json={"email_or_username": "student@dsasaathi.dev", "password": "Student@123"})
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Bookmark & draft
    bm = client.post("/api/v1/bookmarks/1", headers=headers)
    assert bm.status_code == 200
    draft = client.put("/api/v1/drafts", headers=headers, json={"question_id": 1, "approach_kind": "optimal", "language": "python", "code": "print(1)"})
    assert draft.status_code == 200

    # AI hint
    ai = client.post(
        "/api/v1/ai/assist",
        headers=headers,
        json={"question_id": 1, "action": "hint", "hint_level": 1, "language": "python", "code": ""},
    )
    assert ai.status_code == 200
    assert "reply" in ai.json()

    # Dashboard
    dash = client.get("/api/v1/dashboard", headers=headers)
    assert dash.status_code == 200
    assert "readiness" in dash.json()


def test_admin_rbac():
    student_login = client.post("/api/v1/auth/login", json={"email_or_username": "student@dsasaathi.dev", "password": "Student@123"})
    s_headers = {"Authorization": f"Bearer {student_login.json()['access_token']}"}
    r_forbidden = client.get("/api/v1/admin/quality-report", headers=s_headers)
    assert r_forbidden.status_code == 403

    admin_login = client.post("/api/v1/auth/login", json={"email_or_username": "admin@dsasaathi.dev", "password": "Admin@1234"})
    a_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}
    r_ok = client.get("/api/v1/admin/quality-report", headers=a_headers)
    assert r_ok.status_code == 200
    assert r_ok.json()["verified_count"] >= 20


def test_gmail_otp_flow():
    send_res = client.post("/api/v1/auth/send-otp", json={"email": "otp_student@gmail.com"})
    assert send_res.status_code == 200
    dev_code = send_res.json().get("dev_code")
    if dev_code:
        ver = client.post("/api/v1/auth/verify-otp", json={"email": "otp_student@gmail.com", "code": dev_code})
        assert ver.status_code == 200
        assert "access_token" in ver.json()
