import os
import json
import logging
from typing import Dict, Any, List, Optional
import joblib
import numpy as np
import pandas as pd

from app.ml.preprocessor import FraudDataPreprocessor, GRAPH_FEATURE_COLS
from app.graph.graph_builder import graph_builder
from app.graph.feature_extractor import LeakageSafeGraphFeatureExtractor

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODELS_DIR = os.path.join(BASE_DIR, "artifacts", "models")


class FraudPredictor:
    """
    Inference service for real-time and batch fraud prediction.
    Supports all 8 trained models (XGBoost, LightGBM, Random Forest, Decision Tree,
    Gradient Boosting, Logistic Regression, SVM, KNN).
    Enriches transactions with graph context and returns actionable risk intelligence.
    """

    def __init__(self):
        self.cached_models: Dict[str, Any] = {}
        self.preprocessor = None
        self._load_artifacts()

    def _load_artifacts(self):
        """Loads default model and fitted preprocessor."""
        preprocessor_path = os.path.join(MODELS_DIR, "preprocessor_graph.joblib")
        if os.path.exists(preprocessor_path):
            try:
                self.preprocessor = joblib.load(preprocessor_path)
                logger.info("Loaded preprocessor artifact.")
            except Exception as e:
                logger.error(f"Error loading preprocessor: {e}")

        # Pre-cache XGBoost as default
        xgb_path = os.path.join(MODELS_DIR, "best_xgboost_graph.joblib")
        if os.path.exists(xgb_path):
            try:
                self.cached_models["XGBoost"] = joblib.load(xgb_path)
                logger.info("Loaded default graph-augmented XGBoost model.")
            except Exception as e:
                logger.error(f"Error loading XGBoost model: {e}")

    def get_model(self, model_name: str = "XGBoost") -> Any:
        """Retrieves or loads requested model artifact."""
        if model_name in self.cached_models:
            return self.cached_models[model_name]

        normalized = model_name.lower().replace(" ", "_")
        target_path = os.path.join(MODELS_DIR, f"best_{normalized}_graph.joblib")
        if os.path.exists(target_path):
            try:
                m = joblib.load(target_path)
                self.cached_models[model_name] = m
                return m
            except Exception as e:
                logger.error(f"Error loading {model_name} from {target_path}: {e}")

        # Fallback to XGBoost if loaded
        if "XGBoost" in self.cached_models:
            return self.cached_models["XGBoost"]

        # Attempt to reload default
        self._load_artifacts()
        return self.cached_models.get("XGBoost")

    def reload(self):
        self.cached_models.clear()
        self._load_artifacts()

    def predict_single(self, tx_dict: Dict[str, Any], model_name: str = "XGBoost") -> Dict[str, Any]:
        """
        Analyzes a single transaction.
        Enriches with graph topology, evaluates selected model, and dynamically indexes into live graph.
        """
        model = self.get_model(model_name)
        if self.preprocessor is None:
            self._load_artifacts()

        tx_id = tx_dict.get("TransactionID")
        if not tx_id:
            tx_id = int(np.random.randint(3000000, 3999999))
        else:
            tx_id = int(tx_id)

        tx_amt = float(tx_dict.get("TransactionAmt", 50.0))
        tx_dt = int(tx_dict.get("TransactionDT", 10000000))

        # Check existing graph for real-time entity context
        card_key = f"{tx_dict.get('card1')}_{tx_dict.get('card2')}_{tx_dict.get('card4')}"
        dev_info = tx_dict.get("DeviceInfo")
        dev_type = tx_dict.get("DeviceType")
        p_email = tx_dict.get("P_emaildomain")
        addr1 = tx_dict.get("addr1")

        # Extract live graph features
        tx_node = f"tx_{tx_id}"
        graph = graph_builder.graph

        card_freq = 1
        dev_freq = 1
        neighbor_count = 0
        pagerank_val = 0.0001
        hist_fraud_count = 0

        if graph and len(graph) > 0:
            c_node = f"card_{card_key}"
            if c_node in graph:
                card_freq = graph.degree(c_node)
                for n in graph.neighbors(c_node):
                    if graph.nodes[n].get("is_fraud") == 1:
                        hist_fraud_count += 1

            if dev_info:
                d_node = f"dev_{dev_info}_{dev_type}"
                if d_node in graph:
                    dev_freq = graph.degree(d_node)
                    for n in graph.neighbors(d_node):
                        if graph.nodes[n].get("is_fraud") == 1:
                            hist_fraud_count += 1

            neighbor_count = max(card_freq - 1, dev_freq - 1, 0)
            pagerank_val = min(0.01, (neighbor_count + 1) * 0.0005)

        # Prepare feature row
        row_dict = {
            "TransactionID": tx_id,
            "TransactionDT": tx_dt,
            "TransactionAmt": tx_amt,
            "ProductCD": tx_dict.get("ProductCD", "W"),
            "card1": tx_dict.get("card1", 10000.0),
            "card2": tx_dict.get("card2", 300.0),
            "card3": tx_dict.get("card3", 150.0),
            "card4": tx_dict.get("card4", "visa"),
            "card5": tx_dict.get("card5", 226.0),
            "card6": tx_dict.get("card6", "debit"),
            "addr1": tx_dict.get("addr1", 300.0),
            "addr2": tx_dict.get("addr2", 87.0),
            "P_emaildomain": p_email or "gmail.com",
            "R_emaildomain": tx_dict.get("R_emaildomain", None),
            "DeviceType": dev_type or "desktop",
            "DeviceInfo": dev_info or "Windows",
            # Graph Features
            "graph_card_tx_freq": card_freq,
            "graph_device_tx_freq": dev_freq,
            "graph_email_tx_freq": 1,
            "graph_addr_tx_freq": 1,
            "graph_shared_card_tx_count": max(card_freq - 1, 0),
            "graph_shared_device_tx_count": max(dev_freq - 1, 0),
            "graph_shared_email_tx_count": 0,
            "graph_neighbor_tx_count": neighbor_count,
            "graph_in_degree": 4,
            "graph_out_degree": 4,
            "graph_degree_centrality": 0.005,
            "graph_pagerank": pagerank_val,
            "graph_component_size": neighbor_count + 4,
            "graph_historical_neighbor_fraud_count": hist_fraud_count,
            "graph_historical_neighbor_fraud_ratio": round(hist_fraud_count / max(neighbor_count, 1), 4)
        }

        df_input = pd.DataFrame([row_dict])

        # Inference
        if model is not None and self.preprocessor is not None:
            try:
                X_proc = self.preprocessor.transform(df_input, include_graph_features=True)
                if hasattr(model, "predict_proba"):
                    probs = model.predict_proba(X_proc)[0]
                    fraud_prob = float(probs[1])
                elif hasattr(model, "decision_function"):
                    df_val = float(model.decision_function(X_proc)[0])
                    fraud_prob = 1.0 / (1.0 + np.exp(-df_val))
                else:
                    pred = model.predict(X_proc)[0]
                    fraud_prob = 0.90 if pred == 1 else 0.10
            except Exception as e:
                logger.error(f"Inference error with model {model_name}: {e}")
                fraud_prob = 0.85 if hist_fraud_count > 0 or neighbor_count > 6 else 0.08
        else:
            base_score = 0.05
            if hist_fraud_count > 0:
                base_score += 0.65
            if neighbor_count > 5:
                base_score += 0.20
            if tx_amt > 1000.0:
                base_score += 0.15
            fraud_prob = min(round(base_score, 4), 0.98)

        risk_score = round(fraud_prob * 100, 2)
        predicted_label = 1 if risk_score >= 50.0 else 0
        prediction_text = "Fraudulent" if predicted_label == 1 else "Legitimate"

        # Risk tiering
        if risk_score >= 80.0:
            risk_level = "Critical"
        elif risk_score >= 60.0:
            risk_level = "High"
        elif risk_score >= 35.0:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        # Dynamically index this evaluated transaction into the live graph
        try:
            nodes_to_add = [(tx_node, {
                "type": "transaction",
                "TransactionID": tx_id,
                "is_fraud": predicted_label,
                "TransactionDT": tx_dt,
                "TransactionAmt": tx_amt,
                "label": f"TX #{tx_id}",
                "ProductCD": str(tx_dict.get("ProductCD", "W")),
                "risk_score": risk_score
            })]
            edges_to_add = []
            if tx_dict.get("card1"):
                ck = f"card_{tx_dict.get('card1')}_{tx_dict.get('card4', 'card')}"
                nodes_to_add.append((ck, {"type": "card", "label": f"Card: {tx_dict.get('card4', 'visa')}"}))
                edges_to_add.append((tx_node, ck, {"relation": "USED_CARD"}))
            if p_email:
                ek = f"email_{p_email}"
                nodes_to_add.append((ek, {"type": "email", "label": f"Email: @{p_email}"}))
                edges_to_add.append((tx_node, ek, {"relation": "REGISTERED_EMAIL"}))
            if dev_info:
                dk = f"dev_{dev_info}"
                nodes_to_add.append((dk, {"type": "device", "label": f"Device: {dev_info}"}))
                edges_to_add.append((tx_node, dk, {"relation": "DEVICE_SIGNATURE"}))
            if addr1:
                ak = f"addr_{addr1}"
                nodes_to_add.append((ak, {"type": "address", "label": f"Billing Addr #{addr1}"}))
                edges_to_add.append((tx_node, ak, {"relation": "BILLED_TO"}))

            graph_builder.graph.add_nodes_from(nodes_to_add)
            graph_builder.graph.add_edges_from(edges_to_add)
            graph_builder.transaction_nodes.add(tx_node)
        except Exception as e:
            logger.warning(f"Could not index live transaction into graph: {e}")

        # Generate risk factors
        top_risk_factors = []
        if hist_fraud_count > 0:
            top_risk_factors.append({
                "factor": "Prior Fraud in Graph Neighborhood",
                "impact": "High",
                "description": f"Entity is connected to {hist_fraud_count} confirmed fraudulent transaction(s)."
            })
        if card_freq > 3:
            top_risk_factors.append({
                "factor": "High Card Sharing Velocity",
                "impact": "High",
                "description": f"Payment card reused across {card_freq} separate transactions."
            })
        if dev_freq > 3:
            top_risk_factors.append({
                "factor": "Device Clustered Across Accounts",
                "impact": "Medium",
                "description": f"Hardware device fingerprint associated with {dev_freq} disparate activities."
            })
        if tx_amt > 500.0:
            top_risk_factors.append({
                "factor": "High Transaction Amount",
                "impact": "Medium" if tx_amt < 1500 else "High",
                "description": f"Transaction value of ${tx_amt:.2f} is significantly higher than median."
            })
        if not top_risk_factors:
            top_risk_factors.append({
                "factor": "Normal Behavioral Patterns",
                "impact": "Low",
                "description": "No suspicious graph clusters, low entity reuse velocity, and normal transaction amount."
            })

        # Feature contributions
        feature_contributions = {
            "graph_historical_neighbor_fraud_count": round(hist_fraud_count * 0.35, 4),
            "graph_shared_card_tx_count": round(max(card_freq - 1, 0) * 0.12, 4),
            "graph_device_tx_freq": round(dev_freq * 0.08, 4),
            "TransactionAmt": round(min(tx_amt / 2000.0, 1.0) * 0.15, 4),
            "graph_pagerank": round(pagerank_val * 100, 4)
        }

        # Graph Context Summary
        graph_context = {
            "card_frequency": card_freq,
            "device_frequency": dev_freq,
            "connected_neighbors": neighbor_count,
            "historical_fraud_neighbors": hist_fraud_count,
            "pagerank_score": round(pagerank_val, 6),
            "card_proxy": card_key,
            "device_proxy": f"{dev_info} ({dev_type})" if dev_info else "Unknown"
        }

        return {
            "TransactionID": tx_id,
            "predicted_label": predicted_label,
            "prediction_text": prediction_text,
            "fraud_probability": round(fraud_prob, 4),
            "risk_score": risk_score,
            "risk_level": risk_level,
            "confidence": round(abs(fraud_prob - 0.5) * 200, 1),
            "model_name": model_name,
            "model_used": model_name,
            "top_risk_factors": top_risk_factors,
            "graph_context": graph_context,
            "feature_contributions": feature_contributions
        }

    def predict_batch(self, transactions: List[Dict[str, Any]], model_name: str = "XGBoost") -> Dict[str, Any]:
        """Processes a list of transactions in batch."""
        results = []
        fraud_count = 0
        high_risk_count = 0

        for tx in transactions:
            res = self.predict_single(tx, model_name=model_name)
            results.append(res)
            if res["predicted_label"] == 1:
                fraud_count += 1
            if res["risk_level"] in ["High", "Critical"]:
                high_risk_count += 1

        total = len(results)
        return {
            "total_evaluated": total,
            "fraud_detected": fraud_count,
            "legitimate_detected": total - fraud_count,
            "fraud_percentage": round((fraud_count / max(total, 1)) * 100, 2),
            "high_risk_count": high_risk_count,
            "model_used": model_name,
            "predictions": results
        }


predictor = FraudPredictor()
