import os
import json
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database.database import engine, Base, SessionLocal
from app.models.db_models import User, TransactionRecord, ModelMetric
from app.graph.graph_builder import graph_builder
from app.services.dataset_service import get_dataset_status, resolve_file_path

client = TestClient(app)


def setup_module():
    Base.metadata.create_all(bind=engine)


def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


def test_dataset_files_exist():
    status = get_dataset_status()
    assert status["all_files_exist"] is True
    # Ensure all 5 files are present
    assert len(status["files"]) == 5
    for f in status["files"]:
        assert f["exists"] is True
        assert f["size_mb"] > 0


def test_auth_login():
    # Login with default admin credentials
    response = client.post("/api/auth/login", json={"username": "admin", "password": "admin123"})
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["username"] == "admin"


def test_dashboard_telemetry():
    response = client.get("/api/dashboard/stats")
    assert response.status_code == 200
    stats = response.json()
    assert stats["total_transactions"] > 0
    assert stats["fraud_percentage"] > 0

    charts_res = client.get("/api/dashboard/charts")
    assert charts_res.status_code == 200
    charts = charts_res.json()
    assert len(charts["fraud_vs_legit"]) == 2
    assert len(charts["risk_distribution"]) >= 3
    assert len(charts["model_performance"]) >= 3


def test_transactions_ledger():
    response = client.get("/api/transactions?limit=10")
    assert response.status_code == 200
    data = response.json()
    assert "transactions" in data
    assert len(data["transactions"]) > 0
    first_tx = data["transactions"][0]
    assert "TransactionID" in first_tx
    assert "risk_score" in first_tx


def test_graph_ego_network():
    # Query subgraph for transaction #2987019
    response = client.get("/api/graph/2987019?depth=2&max_nodes=40")
    assert response.status_code == 200
    subgraph = response.json()
    assert "nodes" in subgraph
    assert "edges" in subgraph
    assert len(subgraph["nodes"]) > 0
    assert any(n["type"] == "transaction" for n in subgraph["nodes"])


def test_predict_single_transaction():
    tx_payload = {
        "TransactionID": 3999999,
        "TransactionAmt": 450.0,
        "ProductCD": "W",
        "card1": 13926,
        "card4": "visa",
        "card6": "debit",
        "addr1": 315,
        "P_emaildomain": "gmail.com",
        "DeviceType": "desktop",
        "DeviceInfo": "Windows"
    }
    response = client.post("/api/predict", json=tx_payload)
    assert response.status_code == 200
    pred = response.json()
    assert "risk_score" in pred
    assert "fraud_probability" in pred
    assert "risk_level" in pred
    assert pred["risk_score"] >= 0.0 and pred["risk_score"] <= 100.0
    assert len(pred["top_risk_factors"]) > 0
    assert "graph_context" in pred


def test_model_comparison_experiment_a_vs_b():
    response = client.get("/api/model/comparison")
    assert response.status_code == 200
    comp = response.json()
    assert "experiment_a" in comp
    assert "experiment_b" in comp
    assert len(comp["experiment_a"]) > 0
    assert len(comp["experiment_b"]) > 0

    # Ensure Experiment B shows graph-augmented improvement
    xgb_a = next(m for m in comp["experiment_a"] if m["model_type"] == "XGBoost")
    xgb_b = next(m for m in comp["experiment_b"] if m["model_type"] == "XGBoost")
    assert xgb_b["pr_auc"] >= xgb_a["pr_auc"]


def test_reports_endpoints():
    csv_res = client.get("/api/reports/transactions?limit=5")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers.get("content-type", "")
    assert "TransactionID" in csv_res.text

    model_rep = client.get("/api/reports/model")
    assert model_rep.status_code == 200
    rep_data = model_rep.json()
    assert "dataset_summary" in rep_data
    assert "performance_gains" in rep_data


def test_fraud_analytics_endpoint():
    res = client.get("/api/dashboard/analytics")
    assert res.status_code == 200
    data = res.json()
    assert "card_velocity" in data
    assert "device_clustering" in data
    assert "pr_curves" in data
    assert "high_risk_patterns" in data
    assert len(data["card_velocity"]) > 0
    assert len(data["device_clustering"]) > 0


def test_graph_history_endpoint():
    res = client.get("/api/graph/history")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)


def test_multi_model_prediction():
    payload = {
        "TransactionID": 3999998,
        "TransactionAmt": 180.0,
        "ProductCD": "W",
        "card1": 10000,
        "card4": "visa",
        "model_name": "Random Forest"
    }
    res = client.post("/api/predict", json=payload)
    assert res.status_code == 200
    pred = res.json()
    assert pred["TransactionID"] == 3999998
    assert "risk_score" in pred
    assert pred["model_name"] == "Random Forest"
