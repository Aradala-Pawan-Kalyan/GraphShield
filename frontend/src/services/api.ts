import axios from 'axios';
import {
  AuthResponse,
  DashboardStats,
  DashboardCharts,
  TransactionListResponse,
  Transaction,
  PredictionResult,
  SubgraphResponse,
  DatasetStatus,
  ModelComparison
} from '../types';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

// Interceptor to inject JWT token if stored
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('graphshield_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  login: async (username: string, password: string): Promise<AuthResponse> => {
    const res = await api.post('/auth/login', { username, password });
    return res.data;
  },
  register: async (userData: any) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
};

export const dashboardService = {
  getStats: async (): Promise<DashboardStats> => {
    const res = await api.get('/dashboard/stats');
    return res.data;
  },
  getCharts: async (): Promise<DashboardCharts> => {
    const res = await api.get('/dashboard/charts');
    return res.data;
  },
  getAnalytics: async () => {
    const res = await api.get('/dashboard/analytics');
    return res.data;
  },
};

export const transactionService = {
  getTransactions: async (params: {
    page?: number;
    limit?: number;
    filter_type?: string;
    search?: string;
    sort_by?: string;
    sort_desc?: boolean;
  }): Promise<TransactionListResponse> => {
    const res = await api.get('/transactions', { params });
    return res.data;
  },
  getTransactionById: async (id: number): Promise<Transaction> => {
    const res = await api.get(`/transactions/${id}`);
    return res.data;
  },
};

export const predictionService = {
  predictSingle: async (data: any, modelName?: string): Promise<PredictionResult> => {
    const payload = modelName ? { ...data, model_name: modelName } : data;
    const res = await api.post('/predict', payload);
    return res.data;
  },
  predictBatch: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/predict/batch', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

export const graphService = {
  getOverview: async () => {
    const res = await api.get('/graph');
    return res.data;
  },
  getSubgraph: async (transactionId: number, depth: number = 2, maxNodes: number = 60): Promise<SubgraphResponse> => {
    const res = await api.get(`/graph/${transactionId}`, {
      params: { depth, max_nodes: maxNodes },
    });
    return res.data;
  },
  getNeighbors: async (transactionId: number) => {
    const res = await api.get(`/graph/${transactionId}/neighbors`);
    return res.data;
  },
  getHistory: async (limit: number = 20) => {
    const res = await api.get('/graph/history', { params: { limit } });
    return res.data;
  },
};

export const datasetService = {
  getStatus: async (): Promise<DatasetStatus> => {
    const res = await api.get('/dataset/status');
    return res.data;
  },
  getPreview: async (limit: number = 20) => {
    const res = await api.get('/dataset/preview', { params: { limit } });
    return res.data;
  },
  processDataset: async (sampleSize: number = 30000) => {
    const res = await api.post('/dataset/process', { sample_size: sampleSize });
    return res.data;
  },
  uploadFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/dataset/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

export const modelService = {
  train: async (sampleSize: number = 30000, modelsToTrain?: string[]) => {
    const res = await api.post('/model/train', {
      sample_size: sampleSize,
      models_to_train: modelsToTrain
    });
    return res.data;
  },
  getStatus: async () => {
    const res = await api.get('/model/status');
    return res.data;
  },
  getMetrics: async () => {
    const res = await api.get('/model/metrics');
    return res.data;
  },
  getComparison: async (): Promise<ModelComparison> => {
    const res = await api.get('/model/comparison');
    return res.data;
  },
  getFeatureImportance: async () => {
    const res = await api.get('/model/feature-importance');
    return res.data;
  },
};

export const reportService = {
  downloadTransactionsCsv: () => {
    window.open('/api/reports/transactions', '_blank');
  },
  getModelReport: async () => {
    const res = await api.get('/reports/model');
    return res.data;
  },
};

export default api;
