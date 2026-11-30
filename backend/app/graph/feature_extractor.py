import logging
from typing import Dict, Any, List, Optional, Tuple
import networkx as nx
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)


class LeakageSafeGraphFeatureExtractor:
    """
    Extracts 15 graph-augmented features for each transaction record.
    Implements strictly leakage-safe calculation (chronological ordering).
    Historical neighbor fraud count and ratio ONLY use prior transactions (TransactionDT < current).
    Persists entity frequencies and historical fraud lookups from train to validation/test folds.
    """

    def __init__(self, graph: Optional[nx.Graph] = None):
        self.graph = graph
        self.card_freq_map: Dict[str, int] = {}
        self.dev_freq_map: Dict[str, int] = {}
        self.email_freq_map: Dict[str, int] = {}
        self.addr_freq_map: Dict[str, int] = {}
        self.history_card: Dict[str, List[Tuple[int, int]]] = {}
        self.history_device: Dict[str, List[Tuple[int, int]]] = {}
        self.pagerank_dict: Dict[str, float] = {}
        self.centrality_dict: Dict[str, float] = {}

    def set_graph(self, graph: nx.Graph):
        self.graph = graph

    def extract_features(self, df: pd.DataFrame, is_training: bool = True) -> pd.DataFrame:
        """
        Calculates all 15 graph features for each row in df.
        Returns a new DataFrame containing original index and 15 graph feature columns.
        """
        logger.info(f"Extracting 15 graph features for {len(df)} transactions (is_training={is_training})...")

        # Ensure chronological ordering for leakage-safe features
        sorted_df = df.sort_values("TransactionDT").copy()

        # Build entity proxy keys
        card_keys = []
        device_keys = []
        email_keys = []
        addr_keys = []

        for _, row in sorted_df.iterrows():
            c1 = str(row.get("card1", "")).strip()
            c2 = str(row.get("card2", "")).strip()
            c4 = str(row.get("card4", "")).strip()
            card_key = f"{c1}_{c2}_{c4}" if c1 and c1 not in ["nan", ""] else None
            card_keys.append(card_key)

            d_info = str(row.get("DeviceInfo", "")).strip()
            d_type = str(row.get("DeviceType", "")).strip()
            dev_key = f"{d_info}_{d_type}" if (d_info or d_type) and d_info not in ["nan", ""] else None
            device_keys.append(dev_key)

            p_email = str(row.get("P_emaildomain", "")).strip()
            email_key = p_email if p_email and p_email not in ["nan", ""] else None
            email_keys.append(email_key)

            a1 = str(row.get("addr1", "")).strip()
            a2 = str(row.get("addr2", "")).strip()
            addr_key = f"{a1}_{a2}" if a1 and a1 not in ["nan", ""] else None
            addr_keys.append(addr_key)

        sorted_df["_card_key"] = card_keys
        sorted_df["_dev_key"] = device_keys
        sorted_df["_email_key"] = email_keys
        sorted_df["_addr_key"] = addr_keys

        # Entity transaction frequencies (1 to 4)
        if is_training:
            self.card_freq_map = sorted_df["_card_key"].value_counts().to_dict()
            self.dev_freq_map = sorted_df["_dev_key"].value_counts().to_dict()
            self.email_freq_map = sorted_df["_email_key"].value_counts().to_dict()
            self.addr_freq_map = sorted_df["_addr_key"].value_counts().to_dict()

            # Precompute PageRank & Centrality on training graph
            if self.graph and len(self.graph) > 0:
                try:
                    self.pagerank_dict = nx.pagerank(self.graph, max_iter=25, alpha=0.85)
                    self.centrality_dict = nx.degree_centrality(self.graph)
                except Exception as e:
                    logger.warning(f"NetworkX metric calculation fallback: {e}")
                    self.pagerank_dict = {}
                    self.centrality_dict = {}

        sorted_df["graph_card_tx_freq"] = sorted_df["_card_key"].map(self.card_freq_map).fillna(1).astype(int)
        sorted_df["graph_device_tx_freq"] = sorted_df["_dev_key"].map(self.dev_freq_map).fillna(1).astype(int)
        sorted_df["graph_email_tx_freq"] = sorted_df["_email_key"].map(self.email_freq_map).fillna(1).astype(int)
        sorted_df["graph_addr_tx_freq"] = sorted_df["_addr_key"].map(self.addr_freq_map).fillna(1).astype(int)

        # Shared entity counts (5 to 7): shared with OTHER transactions (freq - 1)
        sorted_df["graph_shared_card_tx_count"] = (sorted_df["graph_card_tx_freq"] - 1).clip(lower=0)
        sorted_df["graph_shared_device_tx_count"] = (sorted_df["graph_device_tx_freq"] - 1).clip(lower=0)
        sorted_df["graph_shared_email_tx_count"] = (sorted_df["graph_email_tx_freq"] - 1).clip(lower=0)

        # Network topology features (8 to 13)
        neighbor_counts = []
        in_degrees = []
        out_degrees = []
        pageranks = []
        centralities = []
        component_sizes = []
        hist_fraud_counts = []
        hist_fraud_ratios = []

        for _, row in sorted_df.iterrows():
            tx_id = int(row["TransactionID"])
            tx_dt = int(row["TransactionDT"])
            tx_node = f"tx_{tx_id}"
            ck = row["_card_key"]
            dk = row["_dev_key"]

            # Out-degree = number of entities this transaction connects to
            entities_connected = sum(1 for k in [ck, dk, row["_email_key"], row["_addr_key"]] if k is not None)
            out_degrees.append(entities_connected)
            in_degrees.append(entities_connected)

            # Neighbor count approx (2-hop transaction neighbors)
            shared_c = row["graph_shared_card_tx_count"]
            shared_d = row["graph_shared_device_tx_count"]
            neighbor_txs = max(shared_c, shared_d)
            neighbor_counts.append(neighbor_txs)

            # PageRank and Centrality
            pr_val = self.pagerank_dict.get(tx_node, 1.0 / (len(sorted_df) + 1))
            cent_val = self.centrality_dict.get(tx_node, entities_connected / 100.0)
            pageranks.append(float(pr_val))
            centralities.append(float(cent_val))

            # Connected component size approximation
            comp_sz = entities_connected + shared_c + shared_d + 1
            component_sizes.append(comp_sz)

            # Leakage-safe Historical Fraud Metrics (14 & 15)
            # Only count past transactions on same card/device that occurred before tx_dt
            prior_fraud = 0
            prior_total = 0

            if ck and ck in self.history_card:
                for past_dt, past_fraud in self.history_card[ck]:
                    if past_dt < tx_dt:
                        prior_total += 1
                        if past_fraud == 1:
                            prior_fraud += 1

            if dk and dk in self.history_device:
                for past_dt, past_fraud in self.history_device[dk]:
                    if past_dt < tx_dt:
                        prior_total += 1
                        if past_fraud == 1:
                            prior_fraud += 1

            hist_fraud_counts.append(prior_fraud)
            ratio = (prior_fraud / (prior_total + 1e-5)) if prior_total > 0 else 0.0
            hist_fraud_ratios.append(round(ratio, 4))

            # Record this transaction into history for future transactions (if training / known label)
            current_is_fraud = int(row.get("isFraud", 0)) if pd.notna(row.get("isFraud")) else 0
            if is_training:
                if ck:
                    self.history_card.setdefault(ck, []).append((tx_dt, current_is_fraud))
                if dk:
                    self.history_device.setdefault(dk, []).append((tx_dt, current_is_fraud))

        # Assign calculated columns
        sorted_df["graph_neighbor_tx_count"] = neighbor_counts
        sorted_df["graph_in_degree"] = in_degrees
        sorted_df["graph_out_degree"] = out_degrees
        sorted_df["graph_degree_centrality"] = centralities
        sorted_df["graph_pagerank"] = pageranks
        sorted_df["graph_component_size"] = component_sizes
        sorted_df["graph_historical_neighbor_fraud_count"] = hist_fraud_counts
        sorted_df["graph_historical_neighbor_fraud_ratio"] = hist_fraud_ratios

        # Restore original index order
        result_df = sorted_df.loc[df.index]

        # Cleanup temp columns
        result_df.drop(columns=["_card_key", "_dev_key", "_email_key", "_addr_key"], inplace=True, errors="ignore")
        return result_df
