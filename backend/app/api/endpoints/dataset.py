import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.schemas.schemas import (
    DatasetStatusResponse, DatasetProcessRequest, DatasetProcessResponse,
    DatasetPreviewResponse
)
from app.services.dataset_service import (
    get_dataset_status, get_dataset_preview, process_and_cache_dataset,
    RAW_DIR
)

router = APIRouter(prefix="/dataset", tags=["Dataset Management"])


@router.get("/status", response_model=DatasetStatusResponse)
def check_status():
    return get_dataset_status()


@router.get("/preview", response_model=DatasetPreviewResponse)
def preview_dataset(limit: int = 20):
    return get_dataset_preview(limit=limit)


@router.post("/upload")
async def upload_dataset_file(file: UploadFile = File(...)):
    """Upload missing CSV file into backend/data/raw/."""
    os.makedirs(RAW_DIR, exist_ok=True)
    target_path = os.path.join(RAW_DIR, file.filename)
    try:
        with open(target_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        file_size_mb = round(os.path.getsize(target_path) / (1024 * 1024), 2)
        return {
            "success": True,
            "filename": file.filename,
            "size_mb": file_size_mb,
            "message": f"Successfully uploaded {file.filename} ({file_size_mb} MB)."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload file: {str(e)}")


@router.post("/process", response_model=DatasetProcessResponse)
def process_dataset(
    req: DatasetProcessRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    Process dataset, merge transactions with identity, construct feature tables,
    and cache parquet representation.
    """
    try:
        result = process_and_cache_dataset(sample_size=req.sample_size or 30000, db=db)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


@router.get("/statistics")
def get_dataset_statistics():
    status = get_dataset_status()
    return {
        "status": status,
        "class_imbalance": {
            "fraud_percentage": status["fraud_rate"],
            "legitimate_percentage": round(100.0 - status["fraud_rate"], 2),
            "ratio": f"1:{int(round((100.0 - status['fraud_rate']) / max(status['fraud_rate'], 0.1)))}"
        },
        "recommendations": [
            "Use scale_pos_weight or class_weight='balanced' to handle extreme 1:28 class imbalance.",
            "Use chronological splitting on TransactionDT to prevent lookahead data leakage.",
            "Graph features capture multi-hop device and card reuse beyond standard tabular filters."
        ]
    }
