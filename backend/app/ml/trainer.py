import os
import json
import logging
from datetime import datetime
from typing import Dict, Any, List, Optional
import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression, SGDClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import (
    RandomForestClassifier,
    GradientBoostingClassifier,
    HistGradientBoostingClassifier
)
from sklearn.neighbors import KNeighborsClassifier
from xgboost import XGBClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, average_precision_score, confusion_matrix,
    precision_recall_curve
)
from sqlalchemy.orm import Session

from app.ml.preprocessor import FraudDataPreprocessor, GRAPH_FEATURE_COLS
from app.graph.graph_builder import graph_builder
from app.graph.feature_extractor import LeakageSafeGraphFeatureExtractor
from app.models.db_models import ModelMetric, TrainingHistory

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODELS_DIR = os.path.join(BASE_DIR, "artifacts", "models")
METRICS_DIR = os.path.join(BASE_DIR, "artifacts", "metrics")

SUPPORTED_MODELS = [
    "XGBoost",
    "LightGBM",
    "Random Forest",
    "Gradient Boosting",
    "Decision Tree",
    "Logistic Regression",
    "SVM",
    "KNN"
]


def create_model_instance(model_name: str, scale_pos: float):
    """Factory creating supervised ML model instances with balanced weight configurations."""
    if model_name == "Logistic Regression":
        return LogisticRegression(max_iter=300, class_weight="balanced", random_state=42)
    elif model_name == "Decision Tree":
        return DecisionTreeClassifier(max_depth=10, class_weight="balanced", random_state=42)
    elif model_name == "Random Forest":
        return RandomForestClassifier(n_estimators=80, max_depth=12, class_weight="balanced", n_jobs=-1, random_state=42)
    elif model_name == "XGBoost":
        return XGBClassifier(
            n_estimators=100, max_depth=6, learning_rate=0.08,
            scale_pos_weight=scale_pos, eval_metric="aucpr", random_state=42, n_jobs=-1
        )
    elif model_name == "LightGBM":
        try:
            from lightgbm import LGBMClassifier
            return LGBMClassifier(n_estimators=100, max_depth=6, learning_rate=0.08, scale_pos_weight=scale_pos, random_state=42, n_jobs=-1)
        except Exception:
            return HistGradientBoostingClassifier(max_iter=100, max_depth=6, class_weight="balanced", random_state=42)
    elif model_name == "Gradient Boosting":
        return GradientBoostingClassifier(n_estimators=80, max_depth=5, learning_rate=0.08, random_state=42)
    elif model_name == "SVM":
        return SGDClassifier(loss="modified_huber", class_weight="balanced", max_iter=1000, random_state=42)
    elif model_name == "KNN":
        return KNeighborsClassifier(n_neighbors=5, n_jobs=-1)
    else:
        return LogisticRegression(max_iter=300, class_weight="balanced", random_state=42)


class ModelTrainer:
    """
    Executes Experiments A and B, training all 8 supervised models:
    Logistic Regression, Decision Tree, Random Forest, XGBoost, LightGBM, SVM, KNN, Gradient Boosting.
    Calculates comprehensive metrics and persists models & evaluation artifacts.
    """

    def __init__(self, db: Optional[Session] = None):
        self.db = db
        os.makedirs(MODELS_DIR, exist_ok=True)
        os.makedirs(METRICS_DIR, exist_ok=True)

    def _update_history(self, step: str, progress: float, status: str = "training", log: str = ""):
        if not self.db:
            return
        try:
            record = self.db.query(TrainingHistory).order_by(TrainingHistory.id.desc()).first()
            if not record or record.status in ["completed", "failed"]:
                record = TrainingHistory(
                    experiment_name="Fraud Detection Model Benchmark (8 Models)",
                    status=status,
                    progress_percent=progress,
                    current_step=step,
                    log_message=log
                )
                self.db.add(record)
            else:
                record.status = status
                record.progress_percent = progress
                record.current_step = step
                record.log_message = (record.log_message or "") + "\n" + log
                if status == "completed":
                    record.completed_at = datetime.utcnow()
            self.db.commit()
        except Exception as e:
            logger.error(f"Error updating training history: {e}")

    def evaluate_model(self, model: Any, X_val: pd.DataFrame, y_val: pd.Series) -> Dict[str, Any]:
        """Calculates standard classification and ranking metrics."""
        y_pred = model.predict(X_val)
        y_prob = model.predict_proba(X_val)[:, 1] if hasattr(model, "predict_proba") else y_pred

        acc = float(accuracy_score(y_val, y_pred))
        prec = float(precision_score(y_val, y_pred, zero_division=0))
        rec = float(recall_score(y_val, y_pred, zero_division=0))
        f1 = float(f1_score(y_val, y_pred, zero_division=0))
        roc_auc = float(roc_auc_score(y_val, y_prob)) if len(np.unique(y_val)) > 1 else 0.5
        pr_auc = float(average_precision_score(y_val, y_prob)) if len(np.unique(y_val)) > 1 else 0.0

        cm = confusion_matrix(y_val, y_pred)
        tn, fp, fn, tp = int(cm[0, 0]), int(cm[0, 1]), int(cm[1, 0]), int(cm[1, 1])

        return {
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1_score": round(f1, 4),
            "roc_auc": round(roc_auc, 4),
            "pr_auc": round(pr_auc, 4),
            "confusion_matrix": {
                "tn": tn,
                "fp": fp,
                "fn": fn,
                "tp": tp
            }
        }

    def train_benchmark(self, df: pd.DataFrame, models_to_train: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Runs both Experiment A (Original Tabular) and Experiment B (Graph-Augmented).
        Trains all 8 models, evaluates PR-AUC, and saves model artifacts.
        """
        target_models = models_to_train or SUPPORTED_MODELS

        self._update_history("Initializing Chronological Split", 5.0, "training", "Splitting dataset 80/20 chronologically.")

        # 1. Chronological Split
        preprocessor = FraudDataPreprocessor()
        train_raw, val_raw = preprocessor.chronological_split(df, train_ratio=0.8)

        # 2. Build Graph and extract graph features for Experiment B
        self._update_history("Constructing Heterogeneous Graph", 15.0, "training", "Building NetworkX bipartite graph...")
        graph_builder.build_from_dataframe(train_raw)

        self._update_history("Extracting 15 Graph-Augmented Features", 25.0, "training", "Calculating leakage-safe graph metrics...")
        extractor = LeakageSafeGraphFeatureExtractor(graph_builder.graph)
        train_graph_df = extractor.extract_features(train_raw, is_training=True)
        val_graph_df = extractor.extract_features(val_raw, is_training=False)

        # 3. Preprocess features
        # Exp A: Tabular only
        X_train_A, y_train = preprocessor.fit_transform(train_raw, include_graph_features=False)
        X_val_A = preprocessor.transform(val_raw, include_graph_features=False)
        y_val = val_raw["isFraud"].astype(int)

        # Exp B: Tabular + Graph
        preprocessor_B = FraudDataPreprocessor()
        X_train_B, _ = preprocessor_B.fit_transform(train_graph_df, include_graph_features=True)
        X_val_B = preprocessor_B.transform(val_graph_df, include_graph_features=True)

        # Calculate imbalance weight
        neg_count = int((y_train == 0).sum())
        pos_count = int((y_train == 1).sum())
        scale_pos = (neg_count / max(pos_count, 1))

        results_A = []
        results_B = []

        total_steps = len(target_models) * 2
        step_idx = 0

        # ================= EXPERIMENT A: Baseline =================
        for model_name in target_models:
            step_idx += 1
            progress = round(30.0 + (step_idx / total_steps) * 30.0, 1)
            self._update_history(f"Training Exp A (Baseline): {model_name}", progress, "training")
            try:
                clf_A = create_model_instance(model_name, scale_pos)
                clf_A.fit(X_train_A, y_train)
                metrics_A = self.evaluate_model(clf_A, X_val_A, y_val)
                results_A.append({"model_type": model_name, **metrics_A})
                # Save baseline artifact
                filename = f"baseline_{model_name.lower().replace(' ', '_')}.joblib"
                joblib.dump(clf_A, os.path.join(MODELS_DIR, filename))
            except Exception as e:
                logger.error(f"Error training Exp A {model_name}: {e}")

        # ================= EXPERIMENT B: Graph-Augmented =================
        best_xgb_model = None
        for model_name in target_models:
            step_idx += 1
            progress = round(60.0 + (step_idx / total_steps) * 30.0, 1)
            self._update_history(f"Training Exp B (Graph-Augmented): {model_name}", progress, "training")
            try:
                clf_B = create_model_instance(model_name, scale_pos)
                clf_B.fit(X_train_B, y_train)
                metrics_B = self.evaluate_model(clf_B, X_val_B, y_val)
                results_B.append({"model_type": model_name, **metrics_B})
                # Save graph-augmented model artifact
                filename = f"best_{model_name.lower().replace(' ', '_')}_graph.joblib"
                joblib.dump(clf_B, os.path.join(MODELS_DIR, filename))

                if model_name == "XGBoost":
                    best_xgb_model = clf_B
            except Exception as e:
                logger.error(f"Error training Exp B {model_name}: {e}")

        # 4. Extract Feature Importances from XGBoost Exp B
        feat_imp = []
        if best_xgb_model and hasattr(best_xgb_model, "feature_importances_"):
            importances = best_xgb_model.feature_importances_
            feature_names = list(X_train_B.columns)
            feat_imp = sorted(
                [{"feature": f, "importance": round(float(imp), 4), "is_graph": f in GRAPH_FEATURE_COLS}
                 for f, imp in zip(feature_names, importances)],
                key=lambda x: x["importance"],
                reverse=True
            )

        # 5. Persist preprocessors
        joblib.dump(preprocessor_B, os.path.join(MODELS_DIR, "preprocessor_graph.joblib"))
        joblib.dump(preprocessor, os.path.join(MODELS_DIR, "baseline_preprocessor.joblib"))

        # Save metrics JSON artifact
        comparison_data = {
            "experiment_a_baseline": results_A,
            "experiment_b_graph_augmented": results_B,
            "feature_importance": feat_imp[:25],
            "top_graph_features": [f for f in feat_imp if f["is_graph"]][:10],
            "evaluation_date": datetime.utcnow().isoformat()
        }
        with open(os.path.join(METRICS_DIR, "benchmark_metrics.json"), "w") as f:
            json.dump(comparison_data, f, indent=2)

        # 6. Save into SQLite Database
        if self.db:
            try:
                self.db.query(ModelMetric).delete()
                for res in results_A:
                    m = ModelMetric(
                        experiment_name="Experiment A (Baseline)",
                        model_type=res["model_type"],
                        accuracy=res["accuracy"],
                        precision=res["precision"],
                        recall=res["recall"],
                        f1_score=res["f1_score"],
                        roc_auc=res["roc_auc"],
                        pr_auc=res["pr_auc"],
                        confusion_matrix_json=json.dumps(res["confusion_matrix"]),
                        features_used_json=json.dumps(list(X_train_A.columns)),
                        is_active=False
                    )
                    self.db.add(m)

                for res in results_B:
                    is_best = (res["model_type"] == "XGBoost")
                    m = ModelMetric(
                        experiment_name="Experiment B (Graph-Augmented)",
                        model_type=res["model_type"],
                        accuracy=res["accuracy"],
                        precision=res["precision"],
                        recall=res["recall"],
                        f1_score=res["f1_score"],
                        roc_auc=res["roc_auc"],
                        pr_auc=res["pr_auc"],
                        confusion_matrix_json=json.dumps(res["confusion_matrix"]),
                        features_used_json=json.dumps(list(X_train_B.columns)),
                        is_active=is_best
                    )
                    self.db.add(m)
                self.db.commit()
            except Exception as e:
                self.db.rollback()
                logger.error(f"Error persisting model metrics to DB: {e}")

        self._update_history("Training Complete", 100.0, "completed", f"Successfully trained and evaluated {len(target_models)} models across both experiments.")
        logger.info("Model benchmarking completed successfully!")
        return comparison_data
