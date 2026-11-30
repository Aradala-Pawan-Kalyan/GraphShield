from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


# User & Auth Schemas
class UserBase(BaseModel):
    username: str
    email: str
    full_name: Optional[str] = None
    role: Optional[str] = "analyst"


class UserCreate(UserBase):
    password: str


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class TokenData(BaseModel):
    username: Optional[str] = None


# Dataset Schemas
class DatasetFileStatus(BaseModel):
    filename: str
    exists: bool
    size_mb: float
    rows_approx: Optional[int] = None


class DatasetStatusResponse(BaseModel):
    files: List[DatasetFileStatus]
    all_files_exist: bool
    is_processed: bool
    train_rows: int
    test_rows: int
    fraud_count: int
    legit_count: int
    fraud_rate: float
    message: str


class DatasetProcessRequest(BaseModel):
    sample_size: Optional[int] = Field(default=30000, description="Number of train transactions to sample (0 for all)")
    use_cache: Optional[bool] = True


class DatasetProcessResponse(BaseModel):
    success: bool
    message: str
    total_records: int
    fraud_records: int
    legit_records: int
    fraud_percentage: float
    features_count: int
    graph_nodes_count: int
    graph_edges_count: int
    sample_size: int


class DatasetPreviewResponse(BaseModel):
    columns: List[str]
    rows: List[Dict[str, Any]]
    total_records: int
    missing_counts: Dict[str, int]
    class_distribution: Dict[str, int]


# Graph Schemas
class GraphNode(BaseModel):
    id: str
    label: str
    type: str  # transaction, card, device, email, address
    is_fraud: Optional[bool] = None
    risk_score: Optional[float] = None
    metadata: Dict[str, Any] = {}


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    type: str
    label: Optional[str] = None


class SubgraphResponse(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    center_node_id: str
    total_connected_transactions: int
    suspicious_connections_count: int


# Transaction Schemas
class TransactionResponse(BaseModel):
    TransactionID: int
    TransactionDT: int
    isFraud: Optional[int] = None
    TransactionAmt: float
    ProductCD: Optional[str] = None
    card1: Optional[float] = None
    card4: Optional[str] = None
    card6: Optional[str] = None
    addr1: Optional[float] = None
    P_emaildomain: Optional[str] = None
    DeviceType: Optional[str] = None
    DeviceInfo: Optional[str] = None
    risk_score: float
    fraud_probability: float
    predicted_label: int
    card_freq: int
    device_freq: int
    neighbor_count: int

    class Config:
        from_attributes = True


class TransactionListResponse(BaseModel):
    transactions: List[TransactionResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class PredictionRequest(BaseModel):
    TransactionID: Optional[int] = None
    TransactionAmt: float
    ProductCD: Optional[str] = "W"
    card1: Optional[float] = 10000.0
    card2: Optional[float] = None
    card3: Optional[float] = None
    card4: Optional[str] = "visa"
    card5: Optional[float] = None
    card6: Optional[str] = "debit"
    addr1: Optional[float] = 300.0
    addr2: Optional[float] = 87.0
    dist1: Optional[float] = None
    dist2: Optional[float] = None
    P_emaildomain: Optional[str] = "gmail.com"
    R_emaildomain: Optional[str] = None
    DeviceType: Optional[str] = "desktop"
    DeviceInfo: Optional[str] = "Windows"
    use_graph_features: Optional[bool] = True
    model_name: Optional[str] = "XGBoost"


class RiskFactor(BaseModel):
    factor: str
    impact: str  # High, Medium, Low
    description: str


class PredictionResult(BaseModel):
    TransactionID: int
    predicted_label: int
    prediction_text: str  # Fraudulent or Legitimate
    fraud_probability: float
    risk_score: float  # 0 to 100
    risk_level: str    # Low, Medium, High, Critical
    confidence: float
    model_name: Optional[str] = "XGBoost"
    top_risk_factors: List[RiskFactor]
    graph_context: Dict[str, Any]
    feature_contributions: Dict[str, float]


# Model Training Schemas
class TrainRequest(BaseModel):
    sample_size: Optional[int] = 30000
    models_to_train: Optional[List[str]] = ["xgboost", "random_forest", "logistic_regression"]
    run_experiment_a: Optional[bool] = True
    run_experiment_b: Optional[bool] = True


class ModelMetricResponse(BaseModel):
    id: int
    experiment_name: str
    model_type: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    roc_auc: float
    pr_auc: float
    confusion_matrix: Dict[str, int]
    trained_at: datetime

    class Config:
        from_attributes = True


class ModelComparisonResponse(BaseModel):
    experiment_a: List[Dict[str, Any]]
    experiment_b: List[Dict[str, Any]]
    improvement_summary: Dict[str, Any]
    top_graph_features: List[Dict[str, Any]]


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_transactions: int
    total_fraud: int
    total_legitimate: int
    fraud_percentage: float
    avg_fraud_probability: float
    high_risk_transactions: int
    active_model: str
    model_pr_auc: float


class DashboardCharts(BaseModel):
    fraud_vs_legit: List[Dict[str, Any]]
    risk_distribution: List[Dict[str, Any]]
    transaction_activity: List[Dict[str, Any]]
    probability_distribution: List[Dict[str, Any]]
    model_performance: List[Dict[str, Any]]
    recent_suspicious: List[Dict[str, Any]]
