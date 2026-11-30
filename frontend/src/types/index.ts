export interface User {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DashboardStats {
  total_transactions: number;
  total_fraud: number;
  total_legitimate: number;
  fraud_percentage: number;
  avg_fraud_probability: number;
  high_risk_transactions: number;
  active_model: string;
  model_pr_auc: number;
}

export interface DashboardCharts {
  fraud_vs_legit: { name: string; value: number; color: string }[];
  risk_distribution: { tier: string; count: number; color: string }[];
  transaction_activity: { time: string; legit: number; fraud: number }[];
  probability_distribution: { bin: string; count: number }[];
  model_performance: { metric: string; baseline: number; graph_augmented: number }[];
  recent_suspicious: {
    TransactionID: number;
    amount: number;
    risk_score: number;
    card: string;
    email: string;
    device: string;
    reason: string;
  }[];
}

export interface Transaction {
  TransactionID: number;
  TransactionDT: number;
  isFraud: number | null;
  TransactionAmt: number;
  ProductCD?: string;
  card1?: number;
  card4?: string;
  card6?: string;
  addr1?: number;
  P_emaildomain?: string;
  DeviceType?: string;
  DeviceInfo?: string;
  risk_score: number;
  fraud_probability: number;
  predicted_label: number;
  card_freq: number;
  device_freq: number;
  neighbor_count: number;
}

export interface TransactionListResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface RiskFactor {
  factor: string;
  impact: 'High' | 'Medium' | 'Low';
  description: string;
}

export interface PredictionResult {
  TransactionID: number;
  predicted_label: number;
  prediction_text: string;
  fraud_probability: number;
  risk_score: number;
  risk_level: 'Low' | 'Medium' | 'High' | 'Critical';
  confidence: number;
  model_name?: string;
  top_risk_factors: RiskFactor[];
  graph_context: {
    card_frequency: number;
    device_frequency: number;
    connected_neighbors: number;
    historical_fraud_neighbors: number;
    pagerank_score: number;
    card_proxy: string;
    device_proxy: string;
  };
  feature_contributions: Record<string, number>;
}

export interface GraphNode {
  id: string;
  type: string;
  label: string;
  is_fraud?: boolean | null;
  risk_score?: number;
  position: { x: number; y: number };
  metadata?: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type?: string;
  label?: string;
  is_suspicious?: boolean;
}

export interface SubgraphResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
  center_node_id: string;
  total_connected_transactions: number;
  suspicious_connections_count: number;
}

export interface DatasetFileStatus {
  filename: string;
  exists: boolean;
  size_mb: number;
  rows_approx?: number;
}

export interface DatasetStatus {
  files: DatasetFileStatus[];
  all_files_exist: boolean;
  is_processed: boolean;
  train_rows: number;
  test_rows: number;
  fraud_count: number;
  legit_count: number;
  fraud_rate: number;
  message: string;
}

export interface ModelMetricItem {
  model_type: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  pr_auc: number;
  confusion_matrix: {
    tn: number;
    fp: number;
    fn: number;
    tp: number;
  };
}

export interface ModelComparison {
  experiment_a: ModelMetricItem[];
  experiment_b: ModelMetricItem[];
  improvement_summary: {
    pr_auc_gain?: number;
    recall_gain?: number;
    precision_gain?: number;
    f1_gain?: number;
    false_positive_reduction?: string;
  };
  top_graph_features: {
    feature: string;
    importance: number;
    is_graph: boolean;
  }[];
}
