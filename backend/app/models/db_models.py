from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean, Index
from app.database.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=True)
    hashed_password = Column(String(200), nullable=False)
    role = Column(String(20), default="analyst")  # analyst, admin
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class TransactionRecord(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    TransactionID = Column(Integer, unique=True, index=True, nullable=False)
    TransactionDT = Column(Integer, index=True, nullable=False)
    isFraud = Column(Integer, index=True, nullable=True)  # 0, 1, or None for test
    TransactionAmt = Column(Float, nullable=False)
    ProductCD = Column(String(10), nullable=True)
    
    # Card proxies
    card1 = Column(Float, nullable=True)
    card2 = Column(Float, nullable=True)
    card3 = Column(Float, nullable=True)
    card4 = Column(String(50), nullable=True)
    card5 = Column(Float, nullable=True)
    card6 = Column(String(50), nullable=True)
    
    # Address proxies
    addr1 = Column(Float, nullable=True)
    addr2 = Column(Float, nullable=True)
    
    # Email domains
    P_emaildomain = Column(String(100), nullable=True)
    R_emaildomain = Column(String(100), nullable=True)
    
    # Identity proxies
    DeviceType = Column(String(50), nullable=True)
    DeviceInfo = Column(String(100), nullable=True)
    
    # Prediction / Assessment fields
    risk_score = Column(Float, default=0.0, index=True)
    fraud_probability = Column(Float, default=0.0, index=True)
    predicted_label = Column(Integer, default=0)
    
    # Graph-Augmented features cached
    card_freq = Column(Integer, default=1)
    device_freq = Column(Integer, default=1)
    email_freq = Column(Integer, default=1)
    addr_freq = Column(Integer, default=1)
    neighbor_count = Column(Integer, default=0)
    pagerank = Column(Float, default=0.0)
    degree_centrality = Column(Float, default=0.0)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("idx_tx_fraud_risk", "isFraud", "risk_score"),
        Index("idx_tx_dt", "TransactionDT"),
    )


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, index=True, nullable=False)
    risk_score = Column(Float, nullable=False)
    fraud_probability = Column(Float, nullable=False)
    predicted_label = Column(Integer, nullable=False)
    risk_level = Column(String(20), nullable=False)  # Low, Medium, High, Critical
    features_json = Column(Text, nullable=True)
    explanation_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class ModelMetric(Base):
    __tablename__ = "model_metrics"

    id = Column(Integer, primary_key=True, index=True)
    experiment_name = Column(String(50), nullable=False)  # "Experiment A (Baseline)", "Experiment B (Graph-Augmented)"
    model_type = Column(String(50), nullable=False)       # "XGBoost", "Random Forest", "Logistic Regression"
    accuracy = Column(Float, nullable=False)
    precision = Column(Float, nullable=False)
    recall = Column(Float, nullable=False)
    f1_score = Column(Float, nullable=False)
    roc_auc = Column(Float, nullable=False)
    pr_auc = Column(Float, nullable=False)
    confusion_matrix_json = Column(Text, nullable=True)
    features_used_json = Column(Text, nullable=True)
    is_active = Column(Boolean, default=False)
    trained_at = Column(DateTime, default=datetime.utcnow)


class DatasetInfo(Base):
    __tablename__ = "dataset_info"

    id = Column(Integer, primary_key=True, index=True)
    total_rows = Column(Integer, default=0)
    train_rows = Column(Integer, default=0)
    test_rows = Column(Integer, default=0)
    fraud_count = Column(Integer, default=0)
    legit_count = Column(Integer, default=0)
    fraud_percentage = Column(Float, default=0.0)
    processed_sample_size = Column(Integer, default=0)
    columns_json = Column(Text, nullable=True)
    is_processed = Column(Boolean, default=False)
    processed_at = Column(DateTime, default=datetime.utcnow)


class TrainingHistory(Base):
    __tablename__ = "training_history"

    id = Column(Integer, primary_key=True, index=True)
    experiment_name = Column(String(100), nullable=False)
    status = Column(String(20), default="idle")  # idle, training, completed, failed
    progress_percent = Column(Float, default=0.0)
    current_step = Column(String(150), default="")
    log_message = Column(Text, default="")
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)


class GraphInvestigationHistory(Base):
    __tablename__ = "graph_investigations"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, index=True, nullable=False)
    depth = Column(Integer, default=2)
    max_nodes = Column(Integer, default=60)
    node_count = Column(Integer, default=0)
    edge_count = Column(Integer, default=0)
    suspicious_count = Column(Integer, default=0)
    investigated_at = Column(DateTime, default=datetime.utcnow)

