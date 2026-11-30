import logging
from typing import Tuple, List, Dict, Any, Optional
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler

logger = logging.getLogger(__name__)

# Key tabular IEEE-CIS features to use in baseline Experiment A
BASELINE_NUMERIC_COLS = [
    "TransactionAmt", "card1", "card2", "card3", "card5",
    "addr1", "addr2", "dist1", "dist2",
    "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9", "C10", "C11", "C12", "C13", "C14",
    "D1", "D2", "D3", "D4", "D5", "D10", "D11", "D15"
]

BASELINE_CATEGORICAL_COLS = [
    "ProductCD", "card4", "card6", "P_emaildomain", "R_emaildomain", "DeviceType", "DeviceInfo"
]

GRAPH_FEATURE_COLS = [
    "graph_card_tx_freq", "graph_device_tx_freq", "graph_email_tx_freq", "graph_addr_tx_freq",
    "graph_shared_card_tx_count", "graph_shared_device_tx_count", "graph_shared_email_tx_count",
    "graph_neighbor_tx_count", "graph_in_degree", "graph_out_degree",
    "graph_degree_centrality", "graph_pagerank", "graph_component_size",
    "graph_historical_neighbor_fraud_count", "graph_historical_neighbor_fraud_ratio"
]


class FraudDataPreprocessor:
    """
    Handles chronological train/test splitting and leakage-safe preprocessing.
    Fit statistics (imputation medians, category encodings, scalers) strictly on Train fold only.
    """

    def __init__(self):
        self.numeric_medians: Dict[str, float] = {}
        self.category_maps: Dict[str, Dict[str, int]] = {}
        self.scaler = StandardScaler()
        self.used_numeric_cols: List[str] = []
        self.used_cat_cols: List[str] = []

    def chronological_split(self, df: pd.DataFrame, train_ratio: float = 0.8) -> Tuple[pd.DataFrame, pd.DataFrame]:
        """
        Splits data chronologically based on TransactionDT.
        Preserves temporal sequence as per competition standard.
        """
        sorted_df = df.sort_values("TransactionDT").reset_index(drop=True)
        split_idx = int(len(sorted_df) * train_ratio)
        train_df = sorted_df.iloc[:split_idx].copy()
        val_df = sorted_df.iloc[split_idx:].copy()
        logger.info(f"Chronological split: Train={len(train_df)} rows, Val={len(val_df)} rows.")
        return train_df, val_df

    def fit_transform(
        self,
        train_df: pd.DataFrame,
        include_graph_features: bool = False
    ) -> Tuple[pd.DataFrame, pd.Series]:
        """Fits imputation, frequency encoding, and scaling on train data only."""
        y_train = train_df["isFraud"].astype(int)

        # Identify existing columns
        self.used_numeric_cols = [c for c in BASELINE_NUMERIC_COLS if c in train_df.columns]
        self.used_cat_cols = [c for c in BASELINE_CATEGORICAL_COLS if c in train_df.columns]

        X_processed = pd.DataFrame(index=train_df.index)

        # 1. Process Numeric features (impute with median)
        for col in self.used_numeric_cols:
            median_val = float(train_df[col].median(skipna=True))
            if np.isnan(median_val):
                median_val = 0.0
            self.numeric_medians[col] = median_val
            X_processed[col] = train_df[col].fillna(median_val).astype(float)

        # 2. Process Categorical features (frequency rank encoding)
        for col in self.used_cat_cols:
            freq_series = train_df[col].fillna("missing").astype(str).value_counts()
            cat_map = {val: idx + 1 for idx, (val, _) in enumerate(freq_series.items())}
            self.category_maps[col] = cat_map
            X_processed[col] = train_df[col].fillna("missing").astype(str).map(cat_map).fillna(0).astype(float)

        # 3. Add Graph features if requested (Experiment B)
        if include_graph_features:
            for g_col in GRAPH_FEATURE_COLS:
                if g_col in train_df.columns:
                    X_processed[g_col] = train_df[g_col].fillna(0).astype(float)
                else:
                    X_processed[g_col] = 0.0

        return X_processed, y_train

    def transform(
        self,
        df: pd.DataFrame,
        include_graph_features: bool = False
    ) -> pd.DataFrame:
        """Transforms validation or test data using fitted train parameters."""
        X_processed = pd.DataFrame(index=df.index)

        # 1. Transform Numerics with train medians
        for col in self.used_numeric_cols:
            median_val = self.numeric_medians.get(col, 0.0)
            if col in df.columns:
                X_processed[col] = df[col].fillna(median_val).astype(float)
            else:
                X_processed[col] = median_val

        # 2. Transform Categoricals with train category maps
        for col in self.used_cat_cols:
            cat_map = self.category_maps.get(col, {})
            if col in df.columns:
                X_processed[col] = df[col].fillna("missing").astype(str).map(cat_map).fillna(0).astype(float)
            else:
                X_processed[col] = 0.0

        # 3. Graph features
        if include_graph_features:
            for g_col in GRAPH_FEATURE_COLS:
                if g_col in df.columns:
                    X_processed[g_col] = df[g_col].fillna(0).astype(float)
                else:
                    X_processed[g_col] = 0.0

        return X_processed
