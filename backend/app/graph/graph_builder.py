import logging
from typing import Dict, Any, List, Optional, Set, Tuple
import networkx as nx
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)


class FraudGraphBuilder:
    """
    Constructs and manages a heterogeneous bipartite graph from IEEE-CIS transaction records.
    Transaction nodes connect to entity nodes (Card, Device, Email, Address).
    """

    def __init__(self):
        self.graph = nx.Graph()
        self.transaction_nodes: Set[str] = set()
        self.entity_nodes: Dict[str, str] = {}  # node_id -> entity_type

    @staticmethod
    def _clean_str(val: Any) -> Optional[str]:
        if pd.isna(val) or val is None:
            return None
        s = str(val).strip().lower()
        if s in ["", "nan", "null", "none", "unknown"]:
            return None
        return s

    def build_from_dataframe(self, df: pd.DataFrame, max_rows: Optional[int] = None) -> nx.Graph:
        """
        Builds heterogeneous graph from transaction dataframe.
        Excludes missing values from becoming shared entities.
        """
        self.graph.clear()
        self.transaction_nodes.clear()
        self.entity_nodes.clear()

        data = df.head(max_rows) if max_rows else df
        logger.info(f"Building heterogeneous fraud graph with {len(data)} transactions...")

        edges_to_add = []
        nodes_to_add = []

        for _, row in data.iterrows():
            tx_id = int(row["TransactionID"])
            tx_node = f"tx_{tx_id}"
            is_fraud = int(row["isFraud"]) if pd.notna(row.get("isFraud")) else None
            tx_dt = int(row["TransactionDT"]) if pd.notna(row.get("TransactionDT")) else 0
            tx_amt = float(row["TransactionAmt"]) if pd.notna(row.get("TransactionAmt")) else 0.0

            # Add transaction node
            nodes_to_add.append((tx_node, {
                "type": "transaction",
                "TransactionID": tx_id,
                "is_fraud": is_fraud,
                "TransactionDT": tx_dt,
                "TransactionAmt": tx_amt,
                "label": f"TX #{tx_id}",
                "ProductCD": str(row.get("ProductCD", ""))
            }))
            self.transaction_nodes.add(tx_node)

            # 1. Card Entity
            c1 = self._clean_str(row.get("card1"))
            c2 = self._clean_str(row.get("card2"))
            c3 = self._clean_str(row.get("card3"))
            c4 = self._clean_str(row.get("card4"))
            c5 = self._clean_str(row.get("card5"))
            c6 = self._clean_str(row.get("card6"))

            # Valid card key requires at least card1
            if c1:
                card_parts = [c1, c2 or "x", c3 or "x", c4 or "x", c6 or "x"]
                card_key = f"card_{'_'.join(card_parts)}"
                nodes_to_add.append((card_key, {
                    "type": "card",
                    "label": f"Card ({c4 or 'card'} {c6 or ''})",
                    "card1": c1,
                    "card4": c4,
                    "card6": c6
                }))
                edges_to_add.append((tx_node, card_key, {"relation": "USED_CARD"}))
                self.entity_nodes[card_key] = "card"

            # 2. Device Entity
            dev_info = self._clean_str(row.get("DeviceInfo"))
            dev_type = self._clean_str(row.get("DeviceType"))
            if dev_info or dev_type:
                dev_key = f"dev_{dev_info or 'device'}_{dev_type or 'type'}"
                nodes_to_add.append((dev_key, {
                    "type": "device",
                    "label": f"Device: {dev_info or dev_type}",
                    "DeviceInfo": dev_info,
                    "DeviceType": dev_type
                }))
                edges_to_add.append((tx_node, dev_key, {"relation": "USED_DEVICE"}))
                self.entity_nodes[dev_key] = "device"

            # 3. Email Entity
            p_email = self._clean_str(row.get("P_emaildomain"))
            if p_email:
                email_key = f"email_{p_email}"
                nodes_to_add.append((email_key, {
                    "type": "email",
                    "label": f"Email: @{p_email}",
                    "domain": p_email
                }))
                edges_to_add.append((tx_node, email_key, {"relation": "REGISTERED_EMAIL"}))
                self.entity_nodes[email_key] = "email"

            # 4. Address Entity
            a1 = self._clean_str(row.get("addr1"))
            a2 = self._clean_str(row.get("addr2"))
            if a1 or a2:
                addr_key = f"addr_{a1 or '0'}_{a2 or '0'}"
                nodes_to_add.append((addr_key, {
                    "type": "address",
                    "label": f"Billing Addr #{a1 or a2}",
                    "addr1": a1,
                    "addr2": a2
                }))
                edges_to_add.append((tx_node, addr_key, {"relation": "BILLED_TO"}))
                self.entity_nodes[addr_key] = "address"

        self.graph.add_nodes_from(nodes_to_add)
        self.graph.add_edges_from(edges_to_add)
        logger.info(f"Graph constructed: {self.graph.number_of_nodes()} nodes, {self.graph.number_of_edges()} edges.")
        return self.graph

    def get_subgraph(self, transaction_id: int, depth: int = 2, max_nodes: int = 60) -> Dict[str, Any]:
        """
        Extracts egocentric k-hop neighborhood for React Flow visualization.
        Caps size to avoid browser lag and returns styled nodes and edges.
        """
        center_node = f"tx_{transaction_id}"
        if center_node not in self.graph:
            return {
                "nodes": [],
                "edges": [],
                "center_node_id": center_node,
                "total_connected_transactions": 0,
                "suspicious_connections_count": 0
            }

        # BFS neighborhood exploration
        visited_nodes = {center_node}
        current_layer = {center_node}

        for _ in range(depth):
            next_layer = set()
            for node in current_layer:
                neighbors = list(self.graph.neighbors(node))
                # For very common entities (like generic email), limit expansion
                if len(neighbors) > 25:
                    # Sample or prioritize fraud transactions
                    neighbors = sorted(
                        neighbors,
                        key=lambda n: self.graph.nodes[n].get("is_fraud", 0) or 0,
                        reverse=True
                    )[:25]
                for n in neighbors:
                    if n not in visited_nodes and len(visited_nodes) < max_nodes:
                        visited_nodes.add(n)
                        next_layer.add(n)
            current_layer = next_layer

        sub = self.graph.subgraph(visited_nodes).copy()

        # Format nodes and edges for React Flow
        react_nodes = []
        react_edges = []
        fraud_neighbors = 0
        total_tx = 0

        # Position layout using spring layout for clear visual display
        pos = nx.spring_layout(sub, k=1.2, seed=42)

        for node_id in sub.nodes():
            node_data = sub.nodes[node_id]
            node_type = node_data.get("type", "entity")
            is_fraud = node_data.get("is_fraud")
            is_center = (node_id == center_node)

            if node_type == "transaction":
                total_tx += 1
                if is_fraud == 1 and not is_center:
                    fraud_neighbors += 1

            coords = pos.get(node_id, np.array([0.0, 0.0]))
            x = int(coords[0] * 450 + 400)
            y = int(coords[1] * 350 + 300)

            react_nodes.append({
                "id": node_id,
                "type": node_type,
                "label": node_data.get("label", node_id),
                "is_fraud": bool(is_fraud == 1) if is_fraud is not None else None,
                "risk_score": 92.5 if is_fraud == 1 else (15.0 if is_fraud == 0 else 50.0),
                "position": {"x": x, "y": y},
                "metadata": {
                    "is_center": is_center,
                    "TransactionAmt": node_data.get("TransactionAmt"),
                    "TransactionDT": node_data.get("TransactionDT"),
                    "relation_degree": sub.degree(node_id),
                    **{k: v for k, v in node_data.items() if k not in ["type", "is_fraud", "label"]}
                }
            })

        edge_counter = 0
        for u, v, data in sub.edges(data=True):
            edge_counter += 1
            u_data = sub.nodes[u]
            v_data = sub.nodes[v]
            # Flag edge if connected to known fraud
            is_suspicious = (u_data.get("is_fraud") == 1 or v_data.get("is_fraud") == 1)

            react_edges.append({
                "id": f"e_{edge_counter}_{u}_{v}",
                "source": u,
                "target": v,
                "type": "custom",
                "label": data.get("relation", "CONNECTED"),
                "is_suspicious": is_suspicious
            })

        return {
            "nodes": react_nodes,
            "edges": react_edges,
            "center_node_id": center_node,
            "total_connected_transactions": total_tx,
            "suspicious_connections_count": fraud_neighbors
        }


# Global singleton instance for app-wide sharing
graph_builder = FraudGraphBuilder()
