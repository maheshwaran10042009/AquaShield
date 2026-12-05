import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app

TEST_ENGINE = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSession = sessionmaker(bind=TEST_ENGINE, autoflush=False, expire_on_commit=False)


@pytest.fixture
def client():
    Base.metadata.create_all(bind=TEST_ENGINE)

    def override_db():
        session = TestSession()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=TEST_ENGINE)


def create_account(client: TestClient) -> tuple[dict, str]:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Aqua Tester",
            "email": "test@example.com",
            "phone": "+15555550123",
            "password": "secure-password-123",
        },
    )
    assert response.status_code == 201
    data = response.json()
    return data["user"], data["access_token"]


def property_payload() -> dict:
    return {
        "property_name": "Test Home",
        "property_type": "House",
        "street_address": "12 Water Street",
        "city": "Testville",
        "postal_code": "12345",
        "floor_count": 2,
        "residents": 3,
        "water_source": "Municipal supply",
        "tank_capacity": 2000,
        "pipe_material": "PVC",
        "has_pump": False,
        "monitored_areas": ["Kitchen"],
        "daily_usage_goal": 850,
        "minimum_pressure": 1,
        "maximum_pressure": 5,
        "leak_alerts": True,
        "email_alerts": True,
    }


def test_registration_login_and_private_profile(client: TestClient):
    user, token = create_account(client)
    assert user["email"] == "test@example.com"
    assert "password" not in user
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/users/me", headers=headers).json()["id"] == user["id"]
    assert client.get("/api/sensors", headers=headers).json() == []
    assert client.get("/api/usage", headers=headers).json() == []
    assert client.get("/api/history", headers=headers).json() == []
    assert client.get("/api/alerts", headers=headers).json() == []
    assert client.get("/api/dashboard", headers=headers).json()["total_sensors"] == 0
    assert client.post(
        "/api/auth/login", json={"email": "test@example.com", "password": "secure-password-123"}
    ).status_code == 200
    assert client.post(
        "/api/auth/login", json={"email": "test@example.com", "password": "wrong-password"}
    ).status_code == 401
    assert client.get("/api/users/me").status_code == 401


def test_property_sensor_telemetry_and_alerts(client: TestClient):
    _, token = create_account(client)
    headers = {"Authorization": f"Bearer {token}"}
    saved = client.put("/api/properties", json=property_payload(), headers=headers)
    assert saved.status_code == 200
    assert client.get("/api/properties", headers=headers).json()["property_name"] == "Test Home"

    created = client.post(
        "/api/sensors",
        headers=headers,
        json={"sensor_code": "AS-TEST-1", "name": "Kitchen sensor", "location": "Kitchen"},
    )
    assert created.status_code == 201
    sensor = created.json()
    telemetry = client.post(
        "/api/iot/telemetry",
        headers={"X-Sensor-Token": sensor["ingest_token"]},
        json={
            "sensor_id": "AS-TEST-1",
            "location": "Kitchen",
            "flow_lpm": 2.4,
            "pressure_bar": 2.1,
            "volume_liters": 1.2,
            "leak_detected": True,
        },
    )
    assert telemetry.status_code == 201
    assert client.get("/api/usage", headers=headers).json()[0]["volume_liters"] == 1.2
    alerts = client.get("/api/alerts", headers=headers).json()
    assert len(alerts) == 1
    assert alerts[0]["location"] == "Kitchen"
    assert client.get("/api/history", headers=headers).json()[0]["leak_detected"] is True
    assert client.get("/api/sensors", headers=headers).json()[0]["status"] == "online"
    client.post(
        "/api/iot/telemetry",
        headers={"X-Sensor-Token": sensor["ingest_token"]},
        json={
            "sensor_id": "AS-TEST-1",
            "location": "Kitchen",
            "flow_lpm": 1.8,
            "pressure_bar": 2.0,
            "volume_liters": 0.9,
            "leak_detected": False,
        },
    )
    second_page = client.get("/api/usage?limit=1&offset=1", headers=headers)
    assert second_page.status_code == 200
    assert len(second_page.json()) == 1


def test_sensor_ingestion_rejects_bad_token_and_validation_errors(client: TestClient):
    _, token = create_account(client)
    headers = {"Authorization": f"Bearer {token}"}
    client.post(
        "/api/sensors",
        headers=headers,
        json={"sensor_code": "AS-TEST-2", "name": "Bathroom sensor", "location": "Bathroom"},
    )
    bad_token = client.post(
        "/api/iot/telemetry",
        headers={"X-Sensor-Token": "invalid"},
        json={"sensor_id": "AS-TEST-2", "location": "Bathroom", "flow_lpm": 1},
    )
    assert bad_token.status_code == 401
    invalid_property = client.put(
        "/api/properties",
        headers=headers,
        json={**property_payload(), "minimum_pressure": 6, "maximum_pressure": 5},
    )
    assert invalid_property.status_code == 422
