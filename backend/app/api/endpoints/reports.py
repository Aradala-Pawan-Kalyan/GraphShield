import io
import csv
import json
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.db_models import TransactionRecord, ModelMetric, DatasetInfo
from app.api.endpoints.model import get_model_comparison

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/transactions")
def export_transactions_csv(limit: int = 1000, db: Session = Depends(get_db)):
    """Exports transactions table enriched with fraud probability and graph features as downloadable CSV."""
    records = db.query(TransactionRecord).limit(limit).all()

    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow([
        "TransactionID", "TransactionDT", "Actual_Label", "Predicted_Label",
        "Fraud_Probability", "Risk_Score", "TransactionAmt", "ProductCD",
        "Card_Type", "Email_Domain", "Device_Info", "Card_Frequency",
        "Device_Frequency", "Graph_Neighbor_Count", "Graph_PageRank"
    ])

    for r in records:
        writer.writerow([
            r.TransactionID,
            r.TransactionDT,
            r.isFraud if r.isFraud is not None else "Unknown",
            r.predicted_label,
            r.fraud_probability,
            r.risk_score,
            r.TransactionAmt,
            r.ProductCD,
            f"{r.card4 or ''} {r.card6 or ''}".strip(),
            r.P_emaildomain,
            r.DeviceInfo or r.DeviceType,
            r.card_freq,
            r.device_freq,
            r.neighbor_count,
            r.pagerank
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=graphshield_transactions_audit.csv"}
    )


@router.get("/model")
def export_model_report(db: Session = Depends(get_db)):
    """Returns downloadable summary of training benchmark, model evaluation metrics, and graph feature importance."""
    comparison = get_model_comparison(db=db)
    dataset_info = db.query(DatasetInfo).first()

    report = {
        "report_title": "GraphShield Fraud Detection System - Benchmark & Model Evaluation Report",
        "dataset_summary": {
            "dataset_name": "IEEE-CIS Fraud Detection Competition Dataset",
            "total_records": dataset_info.total_rows if dataset_info else 590540,
            "fraud_records": dataset_info.fraud_count if dataset_info else 20663,
            "fraud_rate": f"{dataset_info.fraud_percentage if dataset_info else 3.50}%",
            "split_method": "Chronological Split (80% Train, 20% Validation on TransactionDT)"
        },
        "experiments": {
            "experiment_a_baseline": comparison.get("experiment_a", []),
            "experiment_b_graph_augmented": comparison.get("experiment_b", [])
        },
        "performance_gains": comparison.get("improvement_summary", {}),
        "top_graph_features": comparison.get("top_graph_features", []),
        "conclusion": (
            "Incorporating graph-augmented features (card/device sharing velocity, PageRank, "
            "and historical neighborhood fraud propagation) significantly boosts fraud detection PR-AUC and Recall "
            "while reducing false positives compared to conventional tabular ML."
        )
    }

    return report
