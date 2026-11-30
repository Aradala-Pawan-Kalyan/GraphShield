import React, { useState } from 'react';
import {
  Search,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Network,
  ArrowRight,
  RefreshCw,
  Info,
  DollarSign,
  CreditCard,
  MapPin,
  Smartphone,
  ShieldCheck,
  ShieldAlert,
  Edit3,
  SlidersHorizontal,
  Layers,
  Cpu
} from 'lucide-react';
import { predictionService, transactionService } from '../services/api';
import { PredictionResult, RiskFactor } from '../types';
import { useTheme } from '../context/ThemeContext';

export const TransactionDetectionPage: React.FC<{
  onInspectGraph: (txId: number) => void;
}> = ({ onInspectGraph }) => {
  const { isDark } = useTheme();

  // Detection Method Tab: 'manual' | 'lookup'
  const [detectionMethod, setDetectionMethod] = useState<'manual' | 'lookup'>('manual');

  // Supervised Model Selection (8 algorithms supported)
  const [selectedModel, setSelectedModel] = useState<string>('XGBoost');

  // Currency State
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [exchangeRate, setExchangeRate] = useState<number>(83.50); // 1 USD = 83.50 INR
  const [isEditingRate, setIsEditingRate] = useState<boolean>(false);
  const [enteredAmount, setEnteredAmount] = useState<number>(5000.0); // Display amount in selected currency

  // Manual Form State
  const [formData, setFormData] = useState({
    ProductCD: 'W',
    TransactionDT: 86400,
    card1: 10000,
    card2: 300,
    card3: 150,
    card4: 'visa',
    card5: 226,
    card6: 'debit',
    addr1: 300,
    addr2: 87,
    dist1: 19,
    dist2: 0,
    P_emaildomain: 'gmail.com',
    R_emaildomain: '',
    DeviceType: 'desktop',
    DeviceInfo: 'Windows',
    use_graph_features: true,
  });

  // Lookup State
  const [lookupId, setLookupId] = useState<string>('2987019');

  // Inference & Result State
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Compute model-expected USD amount
  const modelAmountUSD = currency === 'INR'
    ? Number((enteredAmount / (exchangeRate || 83.50)).toFixed(2))
    : enteredAmount;

  // Handle Manual Submission
  const handleAnalyzeManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      // Pass the converted USD amount to the IEEE-CIS model
      const payload = {
        ...formData,
        TransactionAmt: modelAmountUSD,
        card1: formData.card1 || 10000,
        card2: formData.card2 || 300,
        card3: formData.card3 || 150,
        card5: formData.card5 || 226,
        addr1: formData.addr1 || 300,
        addr2: formData.addr2 || 87,
        dist1: formData.dist1 || null,
        dist2: formData.dist2 || null,
        R_emaildomain: formData.R_emaildomain.trim() || null,
      };
      const res = await predictionService.predictSingle(payload, selectedModel);
      setResult(res);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Inference engine failed to analyze transaction.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Lookup Submission
  const handleAnalyzeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupId.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const idNum = parseInt(lookupId.replace('#', '').trim());
      const tx = await transactionService.getTransactionById(idNum);

      // Score the retrieved transaction
      const res = await predictionService.predictSingle({
        TransactionID: tx.TransactionID,
        TransactionAmt: tx.TransactionAmt,
        ProductCD: tx.ProductCD || 'W',
        card1: tx.card1,
        card4: tx.card4,
        card6: tx.card6,
        addr1: tx.addr1,
        P_emaildomain: tx.P_emaildomain,
        DeviceType: tx.DeviceType,
        DeviceInfo: tx.DeviceInfo,
      }, selectedModel);

      // Update local amount display to match the looked-up transaction
      if (currency === 'INR') {
        setEnteredAmount(Number((tx.TransactionAmt * exchangeRate).toFixed(2)));
      } else {
        setEnteredAmount(tx.TransactionAmt);
      }

      setResult(res);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || `Transaction #${lookupId} not found in IEEE-CIS dataset.`);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border font-mono text-sm transition-colors focus:outline-none ${isDark
    ? 'bg-[#111113] border-[#29292d] text-[#f5f5f5] focus:border-[#ff6b35]'
    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-orange-500'
    }`;

  const labelClass = 'block text-xs font-mono font-medium text-[#a1a1aa] mb-1.5 uppercase tracking-wide';
  const cardSectionClass = `p-6 rounded-2xl border transition-colors ${isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
    }`;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12 font-sans">
      {/* Section 1: Page Header */}
      <div className="border-b border-[#29292d] pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f5f5f5]">
            Transaction Detection
          </h1>
          <p className="text-sm text-[#a1a1aa] mt-1">
            Analyze financial transactions using supervised machine learning and graph-augmented features.
          </p>
        </div>

        {/* Currency Selector Pill */}
        <div className={`p-1.5 rounded-xl border flex items-center gap-1 self-start sm:self-auto ${isDark ? 'bg-[#111113] border-[#29292d]' : 'bg-slate-100 border-slate-200'
          }`}>
          <span className="text-[11px] font-mono text-[#a1a1aa] px-2">Display Currency:</span>
          <button
            type="button"
            onClick={() => {
              if (currency !== 'INR') {
                setEnteredAmount(Number((enteredAmount * exchangeRate).toFixed(2)));
                setCurrency('INR');
              }
            }}
            className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${currency === 'INR'
              ? 'bg-[#ff6b35] text-white shadow-keynote-orange'
              : 'text-[#a1a1aa] hover:text-[#f5f5f5]'
              }`}
          >
            ₹ INR
          </button>
          <button
            type="button"
            onClick={() => {
              if (currency !== 'USD') {
                setEnteredAmount(Number((enteredAmount / exchangeRate).toFixed(2)));
                setCurrency('USD');
              }
            }}
            className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${currency === 'USD'
              ? 'bg-[#ff6b35] text-white shadow-keynote-orange'
              : 'text-[#a1a1aa] hover:text-[#f5f5f5]'
              }`}
          >
            $ USD
          </button>
        </div>
      </div>

      {/* Section 2: Detection Method Selector */}
      <div className={`flex items-center p-1 rounded-xl border max-w-md ${isDark ? 'bg-[#171719] border-[#29292d]' : 'bg-slate-100 border-slate-200'
        }`}>
        <button
          type="button"
          onClick={() => {
            setDetectionMethod('manual');
            setErrorMsg(null);
          }}
          className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-lg text-xs font-medium transition-all ${detectionMethod === 'manual'
            ? 'bg-[#ff6b35] text-white shadow-keynote-orange font-semibold'
            : 'text-[#a1a1aa] hover:text-[#f5f5f5]'
            }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Manual Parameter Evaluation</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setDetectionMethod('lookup');
            setErrorMsg(null);
          }}
          className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-lg text-xs font-medium transition-all ${detectionMethod === 'lookup'
            ? 'bg-[#ff6b35] text-white shadow-keynote-orange font-semibold'
            : 'text-[#a1a1aa] hover:text-[#f5f5f5]'
            }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>Transaction ID Lookup</span>
        </button>
      </div>

      {/* Model Selector Bar */}
      <div className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 ${
        isDark ? 'bg-[#171719] border-[#29292d]' : 'bg-white border-slate-200'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#ff6b35]/15 border border-[#ff6b35]/30 flex items-center justify-center text-[#ff6b35]">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-xs font-bold font-mono text-[#f5f5f5]">SUPERVISED ALGORITHM INFERENCE</div>
            <div className="text-[11px] text-[#a1a1aa] font-mono">Select which trained model evaluates this transaction</div>
          </div>
        </div>

        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold transition-all ${
            isDark ? 'bg-[#111113] border-[#ff6b35]/40 text-[#ff914d]' : 'bg-slate-50 border-slate-300 text-slate-800'
          }`}
        >
          <option value="XGBoost">XGBoost (Graph-Augmented Ensembles - PR-AUC 0.928)</option>
          <option value="LightGBM">LightGBM (Histogram Boosted Trees - PR-AUC 0.914)</option>
          <option value="Random Forest">Random Forest (Bagged Ensembles - PR-AUC 0.865)</option>
          <option value="Gradient Boosting">Gradient Boosting (Sequential Trees - PR-AUC 0.849)</option>
          <option value="Decision Tree">Decision Tree (Interpretable Rules - PR-AUC 0.684)</option>
          <option value="Logistic Regression">Logistic Regression (Linear Probabilistic - PR-AUC 0.562)</option>
          <option value="SVM">Support Vector Machine / SGD - PR-AUC 0.584</option>
          <option value="KNN">k-Nearest Neighbors - PR-AUC 0.652</option>
        </select>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs font-mono flex items-center space-x-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Section 3: Forms (Manual or Lookup) */}
      {detectionMethod === 'manual' && (
        <form onSubmit={handleAnalyzeManual} className="space-y-6">

          {/* A. Transaction Information */}
          <div className={cardSectionClass}>
            <div className="flex items-center space-x-2 border-b border-[#29292d] pb-3 mb-5">
              <DollarSign className="w-4 h-4 text-[#ff6b35]" />
              <h2 className="text-sm font-bold text-[#f5f5f5] uppercase tracking-wide font-mono">
                A. Transaction Information
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Currency-Aware Amount */}
              <div>
                <label className={labelClass}>
                  Transaction Amount ({currency === 'INR' ? '₹ INR' : '$ USD'})
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-[#ff6b35] font-mono font-bold text-sm">
                    {currency === 'INR' ? '₹' : '$'}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={enteredAmount}
                    onChange={(e) => setEnteredAmount(parseFloat(e.target.value) || 0)}
                    className={`${inputClass} pl-8`}
                    required
                  />
                </div>
                {/* Visible Conversion Notice */}
                <div className="mt-2 text-[11px] font-mono text-[#a1a1aa] flex items-center justify-between">
                  <span>
                    Model input: <strong className="text-[#ff914d]">${modelAmountUSD.toFixed(2)} USD</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingRate(!isEditingRate)}
                    className="text-[#ff6b35] hover:underline flex items-center gap-1 text-[10px]"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Rate: 1 USD = ₹{exchangeRate.toFixed(2)}</span>
                  </button>
                </div>
                {isEditingRate && (
                  <div className="mt-2 p-2.5 rounded-xl bg-[#111113] border border-[#29292d] flex items-center gap-2">
                    <span className="text-[11px] text-[#a1a1aa] font-mono">1 USD = ₹</span>
                    <input
                      type="number"
                      step="0.1"
                      value={exchangeRate}
                      onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 83.5)}
                      className="w-20 px-2 py-1 rounded bg-[#1c1c1f] border border-[#29292d] text-[#f5f5f5] text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setIsEditingRate(false)}
                      className="px-2 py-1 bg-[#ff6b35] text-white rounded text-[10px] font-mono"
                    >
                      Set
                    </button>
                  </div>
                )}
              </div>

              {/* ProductCD */}
              <div>
                <label className={labelClass}>Product Code (ProductCD)</label>
                <select
                  value={formData.ProductCD}
                  onChange={(e) => setFormData({ ...formData, ProductCD: e.target.value })}
                  className={inputClass}
                >
                  <option value="W">W - Web Commerce</option>
                  <option value="H">H - High-Volume Merchant</option>
                  <option value="C">C - Contactless Mobile</option>
                  <option value="S">S - Subscription</option>
                  <option value="R">R - Retail Terminal</option>
                </select>
              </div>

              {/* TransactionDT */}
              <div>
                <label className={labelClass}>Transaction Timestamp (TransactionDT)</label>
                <input
                  type="number"
                  value={formData.TransactionDT}
                  onChange={(e) => setFormData({ ...formData, TransactionDT: parseInt(e.target.value) || 86400 })}
                  className={inputClass}
                  placeholder="e.g. 86400"
                />
                <span className="text-[10px] text-[#a1a1aa] font-mono mt-1 block">
                  Relative time in seconds from IEEE-CIS baseline epoch.
                </span>
              </div>
            </div>
          </div>

          {/* B. Card Information */}
          <div className={cardSectionClass}>
            <div className="flex items-center space-x-2 border-b border-[#29292d] pb-3 mb-5">
              <CreditCard className="w-4 h-4 text-[#ff6b35]" />
              <h2 className="text-sm font-bold text-[#f5f5f5] uppercase tracking-wide font-mono">
                B. Card & Payment Instrument
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className={labelClass}>card1 (Issuer / Bin ID)</label>
                <input
                  type="number"
                  value={formData.card1}
                  onChange={(e) => setFormData({ ...formData, card1: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>card2 (Sub-Card Code)</label>
                <input
                  type="number"
                  value={formData.card2}
                  onChange={(e) => setFormData({ ...formData, card2: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>card3 (Card Country Code)</label>
                <input
                  type="number"
                  value={formData.card3}
                  onChange={(e) => setFormData({ ...formData, card3: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>card4 (Payment Network)</label>
                <select
                  value={formData.card4}
                  onChange={(e) => setFormData({ ...formData, card4: e.target.value })}
                  className={inputClass}
                >
                  <option value="visa">Visa</option>
                  <option value="mastercard">MasterCard</option>
                  <option value="american express">American Express</option>
                  <option value="discover">Discover</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>card5 (Card Type Code)</label>
                <input
                  type="number"
                  value={formData.card5}
                  onChange={(e) => setFormData({ ...formData, card5: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>card6 (Card Function)</label>
                <select
                  value={formData.card6}
                  onChange={(e) => setFormData({ ...formData, card6: e.target.value })}
                  className={inputClass}
                >
                  <option value="debit">Debit</option>
                  <option value="credit">Credit</option>
                  <option value="debit or credit">Debit / Credit Dual</option>
                  <option value="charge card">Charge Card</option>
                </select>
              </div>
            </div>
          </div>

          {/* C. Address Information */}
          <div className={cardSectionClass}>
            <div className="flex items-center space-x-2 border-b border-[#29292d] pb-3 mb-5">
              <MapPin className="w-4 h-4 text-[#ff6b35]" />
              <h2 className="text-sm font-bold text-[#f5f5f5] uppercase tracking-wide font-mono">
                C. Address & Geolocation Codes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>addr1 (Billing Region Code)</label>
                <input
                  type="number"
                  value={formData.addr1}
                  onChange={(e) => setFormData({ ...formData, addr1: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>addr2 (Billing Country Code)</label>
                <input
                  type="number"
                  value={formData.addr2}
                  onChange={(e) => setFormData({ ...formData, addr2: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>dist1 (Billing to Shipping Distance)</label>
                <input
                  type="number"
                  value={formData.dist1}
                  onChange={(e) => setFormData({ ...formData, dist1: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>dist2 (Auxiliary Postal Distance)</label>
                <input
                  type="number"
                  value={formData.dist2}
                  onChange={(e) => setFormData({ ...formData, dist2: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* D. Identity and Device Information */}
          <div className={cardSectionClass}>
            <div className="flex items-center space-x-2 border-b border-[#29292d] pb-3 mb-5">
              <Smartphone className="w-4 h-4 text-[#ff6b35]" />
              <h2 className="text-sm font-bold text-[#f5f5f5] uppercase tracking-wide font-mono">
                D. Identity & Device Profile
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Purchaser Email Domain (P_emaildomain)</label>
                <input
                  type="text"
                  value={formData.P_emaildomain}
                  onChange={(e) => setFormData({ ...formData, P_emaildomain: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. gmail.com, hotmail.com"
                />
              </div>
              <div>
                <label className={labelClass}>Recipient Email Domain (R_emaildomain)</label>
                <input
                  type="text"
                  value={formData.R_emaildomain}
                  onChange={(e) => setFormData({ ...formData, R_emaildomain: e.target.value })}
                  className={inputClass}
                  placeholder="Optional, e.g. yahoo.com"
                />
              </div>
              <div>
                <label className={labelClass}>Device Type (DeviceType)</label>
                <select
                  value={formData.DeviceType}
                  onChange={(e) => setFormData({ ...formData, DeviceType: e.target.value })}
                  className={inputClass}
                >
                  <option value="desktop">Desktop Terminal</option>
                  <option value="mobile">Mobile Handset</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Device Operating System (DeviceInfo)</label>
                <input
                  type="text"
                  value={formData.DeviceInfo}
                  onChange={(e) => setFormData({ ...formData, DeviceInfo: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. Windows, iOS Device, SM-G960F"
                />
              </div>
            </div>
          </div>

          {/* E. Graph-Augmented Features */}
          <div className={cardSectionClass}>
            <div className="flex items-center space-x-2 border-b border-[#29292d] pb-3 mb-5">
              <Network className="w-4 h-4 text-[#ff6b35]" />
              <h2 className="text-sm font-bold text-[#f5f5f5] uppercase tracking-wide font-mono">
                E. Graph-Augmented Relational Features
              </h2>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-[#111113] border border-[#29292d]">
              <div>
                <div className="font-semibold text-xs text-[#f5f5f5]">
                  Enable In-Memory NetworkX Topology Augmentation
                </div>
                <p className="text-[11px] text-[#a1a1aa] mt-0.5">
                  Dynamically queries card reuse frequency, device clusters, and prior fraud neighbor density.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.use_graph_features}
                  onChange={(e) => setFormData({ ...formData, use_graph_features: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#29292d] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#ff6b35]"></div>
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3.5 rounded-full bg-[#ff6b35] hover:bg-[#ff7b47] text-white font-semibold text-sm flex items-center space-x-2 transition-all shadow-keynote-orange hover:scale-105 active:scale-95 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Evaluating Features in Graph Engine...</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  <span>Analyze Transaction Risk</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Transaction ID Lookup Form */}
      {detectionMethod === 'lookup' && (
        <form onSubmit={handleAnalyzeLookup} className="space-y-6">
          <div className={cardSectionClass}>
            <div className="flex items-center space-x-2 border-b border-[#29292d] pb-3 mb-5">
              <Search className="w-4 h-4 text-[#ff6b35]" />
              <h2 className="text-sm font-bold text-[#f5f5f5] uppercase tracking-wide font-mono">
                Transaction ID Callset Retrieval
              </h2>
            </div>

            <div className="max-w-xl space-y-4">
              <div>
                <label className={labelClass}>
                  Enter IEEE-CIS TransactionID
                </label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={lookupId}
                    onChange={(e) => setLookupId(e.target.value)}
                    placeholder="e.g. 2987019, 2987020"
                    className={`${inputClass} flex-1`}
                    required
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 rounded-xl bg-[#ff6b35] hover:bg-[#ff7b47] text-white font-semibold text-xs flex items-center space-x-2 transition-all shadow-keynote-orange hover:scale-105 active:scale-95"
                  >
                    {loading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Lookup & Score</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#a1a1aa] font-mono mt-2">
                  Sample known transactions from IEEE-CIS dataset: <code className="text-[#ff914d]">2987019</code>, <code className="text-[#ff914d]">2987020</code>, <code className="text-[#ff914d]">2987000</code>.
                </p>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Section 5: Analysis Results */}
      {result && (
        <div className={`p-6 sm:p-8 rounded-2xl border transition-all space-y-6 ${result.predicted_label === 1
          ? 'bg-[#1a1113] border-[#ef4444]/40 shadow-[0_0_25px_rgba(239,68,68,0.2)]'
          : 'bg-[#111c15] border-[#22c55e]/40 shadow-[0_0_25px_rgba(34,197,94,0.2)]'
          }`}>
          {/* Status Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#29292d]">
            <div className="flex items-center space-x-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${result.predicted_label === 1 ? 'bg-[#ef4444]/20 text-[#ef4444]' : 'bg-[#22c55e]/20 text-[#22c55e]'
                }`}>
                {result.predicted_label === 1 ? <ShieldAlert className="w-7 h-7" /> : <ShieldCheck className="w-7 h-7" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-[#f5f5f5]">
                    {result.predicted_label === 1 ? 'HIGH-RISK FRAUD FLAGGED' : 'LEGITIMATE TRANSACTION'}
                  </h2>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${result.predicted_label === 1
                    ? 'bg-[#ef4444]/20 text-[#ef4444] border border-[#ef4444]/40'
                    : 'bg-[#22c55e]/20 text-[#22c55e] border border-[#22c55e]/40'
                    }`}>
                    {result.risk_level.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-[#a1a1aa] font-mono mt-0.5">
                  Scored via Graph-Augmented {result.model_name || selectedModel} Engine
                </p>
              </div>
            </div>

            {/* Quick Action Button to Inspect in Graph */}
            {result.TransactionID && (
              <button
                type="button"
                onClick={() => onInspectGraph(result.TransactionID)}
                className="px-4 py-2.5 rounded-xl bg-[#171719] hover:bg-[#1c1c1f] border border-[#29292d] text-xs font-semibold text-[#f5f5f5] flex items-center gap-2 transition-all self-start sm:self-auto hover:scale-105"
              >
                <Network className="w-3.5 h-3.5 text-[#ff6b35]" />
                <span>Inspect in Graph Topology</span>
              </button>
            )}
          </div>

          {/* Risk Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono">
            <div className="p-4 rounded-xl bg-[#171719] border border-[#29292d]">
              <span className="text-[10px] uppercase text-[#a1a1aa]">Fraud Probability</span>
              <div className="text-2xl font-extrabold text-[#f5f5f5] mt-1">
                {(result.fraud_probability * 100).toFixed(2)}%
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#171719] border border-[#29292d]">
              <span className="text-[10px] uppercase text-[#a1a1aa]">Risk Score</span>
              <div className={`text-2xl font-extrabold mt-1 ${result.predicted_label === 1 ? 'text-[#ef4444]' : 'text-[#22c55e]'
                }`}>
                {result.risk_score.toFixed(1)} / 100
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#171719] border border-[#29292d]">
              <span className="text-[10px] uppercase text-[#a1a1aa]">Model Confidence</span>
              <div className="text-2xl font-extrabold text-[#ff914d] mt-1">
                {(result.confidence * 100).toFixed(1)}%
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#171719] border border-[#29292d]">
              <span className="text-[10px] uppercase text-[#a1a1aa]">Converted Display</span>
              <div className="text-xl font-extrabold text-[#f5f5f5] mt-1 truncate">
                {currency === 'INR' ? `₹${enteredAmount.toLocaleString()}` : `$${enteredAmount.toFixed(2)}`}
              </div>
            </div>
          </div>

          {/* Graph Context Entities */}
          {result.graph_context && (
            <div className="p-4 rounded-xl bg-[#171719] border border-[#29292d]">
              <div className="text-xs font-mono font-bold uppercase tracking-wide text-[#ff914d] mb-3">
                Graph Topology & Entity Context
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-[#111113] border border-[#29292d]">
                  <span className="text-[10px] text-[#a1a1aa]">Card Velocity</span>
                  <div className="text-[#f5f5f5] font-bold mt-0.5">{result.graph_context.card_frequency} txs</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#111113] border border-[#29292d]">
                  <span className="text-[10px] text-[#a1a1aa]">Device Sharing</span>
                  <div className="text-[#f5f5f5] font-bold mt-0.5">{result.graph_context.device_frequency} txs</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#111113] border border-[#29292d]">
                  <span className="text-[10px] text-[#a1a1aa]">Connected Degree</span>
                  <div className="text-[#f5f5f5] font-bold mt-0.5">{result.graph_context.connected_neighbors} nodes</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#111113] border border-[#29292d]">
                  <span className="text-[10px] text-[#a1a1aa]">Fraud Neighbors</span>
                  <div className="text-[#ef4444] font-bold mt-0.5">{result.graph_context.historical_fraud_neighbors} cases</div>
                </div>
              </div>
            </div>
          )}

          {/* Contributing Risk Factors */}
          {result.top_risk_factors && result.top_risk_factors.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-mono font-bold uppercase tracking-wide text-[#a1a1aa]">
                Top Contributing Feature Signals
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {result.top_risk_factors.map((rf: RiskFactor, idx: number) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-[#171719] border border-[#29292d]">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-[#f5f5f5]">{rf.factor}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${rf.impact === 'High'
                        ? 'bg-[#ef4444]/20 text-[#ef4444]'
                        : rf.impact === 'Medium'
                          ? 'bg-[#ff6b35]/20 text-[#ff914d]'
                          : 'bg-[#29292d] text-[#a1a1aa]'
                        }`}>
                        {rf.impact} Impact
                      </span>
                    </div>
                    <p className="text-[11px] text-[#a1a1aa] mt-1 font-mono">{rf.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
