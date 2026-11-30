import io
import json
import pandas as pd
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.db_models import Prediction, TransactionRecord
from app.schemas.schemas import PredictionRequest, PredictionResult
from app.ml.predictor import predictor

router = APIRouter(prefix="/predict", tags=["Transaction Detection"])


@router.post("", response_model=PredictionResult)
def predict_transaction(req: PredictionRequest, db: Session = Depends(get_db)):
    """
    Analyzes single transaction using graph-augmented ML.
    Supports selecting from 8 trained models (XGBoost, LightGBM, Random Forest, etc.)
    Returns fraud probability, risk score (0-100), risk tier, key risk factors, and graph context.
    Also upserts transaction record in database so UI and dashboards update in real time.
    """
    tx_dict = req.model_dump()
    model_name = req.model_name or "XGBoost"
    result = predictor.predict_single(tx_dict, model_name=model_name)

    # Persist prediction in DB
    try:
        pred_record = Prediction(
            transaction_id=result["TransactionID"],
            risk_score=result["risk_score"],
            fraud_probability=result["fraud_probability"],
            predicted_label=result["predicted_label"],
            risk_level=result["risk_level"],
            features_json=json.dumps(result["feature_contributions"]),
            explanation_json=json.dumps([rf if isinstance(rf, dict) else rf.dict() for rf in result["top_risk_factors"]])
        )
        db.add(pred_record)

        # Upsert into TransactionRecord table
        tx_rec = db.query(TransactionRecord).filter(TransactionRecord.TransactionID == result["TransactionID"]).first()
        if not tx_rec:
            tx_rec = TransactionRecord(
                TransactionID=result["TransactionID"],
                TransactionDT=tx_dict.get("TransactionDT", 86400) or 86400,
                isFraud=result["predicted_label"],
                TransactionAmt=float(tx_dict.get("TransactionAmt", 100.0)),
                ProductCD=tx_dict.get("ProductCD", "W"),
                card1=tx_dict.get("card1"),
                card2=tx_dict.get("card2"),
                card3=tx_dict.get("card3"),
                card4=tx_dict.get("card4"),
                card5=tx_dict.get("card5"),
                card6=tx_dict.get("card6"),
                addr1=tx_dict.get("addr1"),
                addr2=tx_dict.get("addr2"),
                P_emaildomain=tx_dict.get("P_emaildomain"),
                R_emaildomain=tx_dict.get("R_emaildomain"),
                DeviceType=tx_dict.get("DeviceType"),
                DeviceInfo=tx_dict.get("DeviceInfo"),
                risk_score=result["risk_score"],
                fraud_probability=result["fraud_probability"],
                predicted_label=result["predicted_label"],
                neighbor_count=result.get("graph_context", {}).get("connected_entities", 0),
                card_freq=result.get("graph_context", {}).get("shared_card_transactions", 1)
            )
            db.add(tx_rec)
        else:
            tx_rec.risk_score = result["risk_score"]
            tx_rec.fraud_probability = result["fraud_probability"]
            tx_rec.predicted_label = result["predicted_label"]

        db.commit()
    except Exception as e:
        db.rollback()

    return result


@router.post("/batch")
async def predict_batch_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Batch fraud detection via CSV upload.
    Returns scored transactions, fraud metrics, and summary.
    """
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")

    content = await file.read()
    try:
        df = pd.read_csv(io.StringIO(content.decode("utf-8")))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {str(e)}")

    if "TransactionAmt" not in df.columns:
        raise HTTPException(status_code=400, detail="CSV must contain at least 'TransactionAmt' column.")

    records = df.head(500).to_dict(orient="records")
    batch_res = predictor.predict_batch(records)
    return batch_res
