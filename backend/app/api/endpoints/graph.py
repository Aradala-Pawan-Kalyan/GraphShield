from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, Query, Depends
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.db_models import GraphInvestigationHistory
from app.graph.graph_builder import graph_builder
from app.services.dataset_service import get_cached_dataset

router = APIRouter(prefix="/graph", tags=["Graph Analytics"])


@router.get("/history")
def get_graph_investigations(limit: int = Query(20, ge=1, le=100), db: Session = Depends(get_db)):
    """Returns past ego-network graph investigations from database."""
    records = db.query(GraphInvestigationHistory).order_by(GraphInvestigationHistory.id.desc()).limit(limit).all()
    return [
        {
            "id": r.id,
            "transaction_id": r.transaction_id,
            "depth": r.depth,
            "max_nodes": r.max_nodes,
            "node_count": r.node_count,
            "edge_count": r.edge_count,
            "suspicious_count": r.suspicious_count,
            "investigated_at": r.investigated_at
        }
        for r in records
    ]


@router.get("")
def get_graph_overview():
    """Returns overview statistics of current heterogeneous graph."""
    g = graph_builder.graph
    if len(g) == 0:
        # Build graph from cached dataset if not yet loaded
        try:
            df = get_cached_dataset(sample_size=15000)
            graph_builder.build_from_dataframe(df)
            g = graph_builder.graph
        except Exception:
            pass

    tx_nodes = len(graph_builder.transaction_nodes)
    card_nodes = sum(1 for _, d in g.nodes(data=True) if d.get("type") == "card")
    dev_nodes = sum(1 for _, d in g.nodes(data=True) if d.get("type") == "device")
    email_nodes = sum(1 for _, d in g.nodes(data=True) if d.get("type") == "email")
    addr_nodes = sum(1 for _, d in g.nodes(data=True) if d.get("type") == "address")

    return {
        "total_nodes": g.number_of_nodes(),
        "total_edges": g.number_of_edges(),
        "node_breakdown": {
            "transactions": tx_nodes,
            "cards": card_nodes,
            "devices": dev_nodes,
            "emails": email_nodes,
            "addresses": addr_nodes
        },
        "density": round(float(g.number_of_edges()) / max(g.number_of_nodes() * (g.number_of_nodes() - 1) / 2, 1), 6) if len(g) > 1 else 0.0,
        "is_connected": False
    }


@router.get("/{transaction_id}")
def get_transaction_subgraph(
    transaction_id: int,
    depth: int = Query(2, ge=1, le=3),
    max_nodes: int = Query(60, ge=10, le=120),
    db: Session = Depends(get_db)
):
    """
    Returns ego-network subgraph around transaction_id for React Flow interactive visualization.
    Includes node classification (legitimate=green, fraud=red, entities=purple/cyan/amber).
    Logs the investigation in database for forensics audit.
    """
    g = graph_builder.graph
    if len(g) == 0:
        df = get_cached_dataset(sample_size=15000)
        graph_builder.build_from_dataframe(df)

    center_node = f"tx_{transaction_id}"
    if center_node not in graph_builder.graph:
        # Check if transaction exists in dataset and add it dynamically
        try:
            df = get_cached_dataset(sample_size=30000)
            row = df[df["TransactionID"] == transaction_id]
            if not row.empty:
                graph_builder.build_from_dataframe(row)
        except Exception:
            pass

    subgraph = graph_builder.get_subgraph(transaction_id, depth=depth, max_nodes=max_nodes)

    # Record investigation history in database
    try:
        inv = GraphInvestigationHistory(
            transaction_id=transaction_id,
            depth=depth,
            max_nodes=max_nodes,
            node_count=len(subgraph.get("nodes", [])),
            edge_count=len(subgraph.get("edges", [])),
            suspicious_count=subgraph.get("suspicious_connections_count", 0)
        )
        db.add(inv)
        db.commit()
    except Exception:
        db.rollback()

    return subgraph


@router.get("/{transaction_id}/neighbors")
def get_transaction_neighbors(transaction_id: int):
    """Returns directly connected entity nodes and 2-hop shared transactions."""
    g = graph_builder.graph
    tx_node = f"tx_{transaction_id}"

    if tx_node not in g:
        raise HTTPException(status_code=404, detail=f"Transaction #{transaction_id} not indexed in graph.")

    direct_entities = []
    shared_transactions = set()

    for neighbor in g.neighbors(tx_node):
        n_data = g.nodes[neighbor]
        direct_entities.append({
            "id": neighbor,
            "type": n_data.get("type"),
            "label": n_data.get("label", neighbor)
        })
        # 2-hop transactions
        for tx_n in g.neighbors(neighbor):
            if tx_n != tx_node and g.nodes[tx_n].get("type") == "transaction":
                shared_transactions.add(tx_n)

    return {
        "transaction_id": transaction_id,
        "entities_connected": len(direct_entities),
        "entities": direct_entities,
        "shared_transactions_count": len(shared_transactions),
        "shared_transactions": list(shared_transactions)[:30]
    }
