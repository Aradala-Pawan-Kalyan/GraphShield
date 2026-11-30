import React, { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Shield,
  Network,
  Cpu,
  Layers,
  ChevronRight,
  Activity,
  CheckCircle2,
  TrendingUp,
  Sparkles,
  Zap,
  Lock,
  ArrowUpRight,
  ExternalLink
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (tab: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Canvas particle / graph network animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Generate node particles representing transactions and entities
    const nodeCount = 55;
    const nodes: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      isFraud: boolean;
      type: 'tx' | 'card' | 'device' | 'email';
      pulse: number;
    }> = [];

    const types: ('tx' | 'card' | 'device' | 'email')[] = ['tx', 'card', 'device', 'email'];

    for (let i = 0; i < nodeCount; i++) {
      const isFraud = Math.random() < 0.16; // ~16% fraud cluster
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        radius: isFraud ? 4.5 : Math.random() * 2.5 + 2,
        isFraud,
        type: types[Math.floor(Math.random() * types.length)],
        pulse: Math.random() * Math.PI,
      });
    }

    let mouseX = -1000;
    let mouseY = -1000;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    };
    canvas.addEventListener('mousemove', handleMouseMove);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw subtle background radial gradient
      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        100,
        width / 2,
        height / 2,
        width * 0.7
      );
      bgGrad.addColorStop(0, 'rgba(255, 107, 53, 0.04)');
      bgGrad.addColorStop(0.5, 'rgba(17, 17, 19, 0)');
      bgGrad.addColorStop(1, 'rgba(11, 11, 12, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Update and draw connections
      for (let i = 0; i < nodes.length; i++) {
        const n1 = nodes[i];
        n1.x += n1.vx;
        n1.y += n1.vy;
        n1.pulse += 0.03;

        // Bounce off canvas boundaries
        if (n1.x < 0 || n1.x > width) n1.vx *= -1;
        if (n1.y < 0 || n1.y > height) n1.vy *= -1;

        // Connect nearby nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const n2 = nodes[j];
          const dx = n1.x - n2.x;
          const dy = n1.y - n2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(n1.x, n1.y);
            ctx.lineTo(n2.x, n2.y);
            const alpha = (1 - dist / 130) * 0.22;
            if (n1.isFraud || n2.isFraud) {
              ctx.strokeStyle = `rgba(255, 107, 53, ${alpha * 1.6})`;
              ctx.lineWidth = 1.2;
            } else {
              ctx.strokeStyle = `rgba(161, 161, 170, ${alpha * 0.6})`;
              ctx.lineWidth = 0.6;
            }
            ctx.stroke();
          }
        }

        // Mouse interaction attraction
        const mdx = n1.x - mouseX;
        const mdy = n1.y - mouseY;
        const mDist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mDist < 120) {
          ctx.beginPath();
          ctx.moveTo(n1.x, n1.y);
          ctx.lineTo(mouseX, mouseY);
          ctx.strokeStyle = n1.isFraud ? 'rgba(255, 107, 53, 0.4)' : 'rgba(255, 255, 255, 0.2)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      // Draw nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);

        if (n.isFraud) {
          // Orange glowing fraud indicator
          const glowRadius = n.radius + Math.sin(n.pulse) * 3 + 3;
          const grad = ctx.createRadialGradient(n.x, n.y, n.radius * 0.5, n.x, n.y, glowRadius);
          grad.addColorStop(0, '#ff6b35');
          grad.addColorStop(0.5, 'rgba(255, 107, 53, 0.6)');
          grad.addColorStop(1, 'rgba(255, 107, 53, 0)');
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius * 0.8, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        } else {
          // Neutral keynote node
          ctx.fillStyle = 'rgba(161, 161, 170, 0.7)';
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0b0b0c] text-[#f5f5f5] overflow-x-hidden selection:bg-[#ff6b35]/30 selection:text-white">
      {/* Background Interactive Network Canvas */}
      <div className="absolute inset-0 pointer-events-auto z-0 overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block opacity-75" />
      </div>

      {/* Subtle Top Ambient Spotlight */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[350px] bg-gradient-to-b from-[#ff6b35]/10 via-[#ff914d]/5 to-transparent blur-3xl pointer-events-none z-0" />

      {/* Hero Section */}
      <section className="relative z-10 pt-16 pb-24 md:pt-28 md:pb-36 px-6 max-w-6xl mx-auto flex flex-col items-center text-center">
        {/* Keynote Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#171719] border border-[#29292d] text-xs font-mono tracking-wider text-[#a1a1aa] mb-8 shadow-keynote backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-[#ff6b35] animate-ping" />
          <span className="text-[#f5f5f5] font-semibold">GRAPHSHIELD 2.0</span>
          <span className="text-[#29292d]">|</span>
          <span className="text-[#ff914d]">IEEE-CIS RESEARCH BENCHMARK</span>
        </div>

        {/* Main Heading */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight max-w-4xl text-[#f5f5f5] leading-[1.08]">
          See Fraud Beyond <br />
          <span className="bg-gradient-to-r from-[#ff6b35] via-[#ff914d] to-[#f5f5f5] bg-clip-text text-transparent">
            Transactions.
          </span>
        </h1>

        {/* Supporting Text */}
        <p className="mt-6 text-lg sm:text-xl text-[#a1a1aa] max-w-2xl font-normal leading-relaxed">
          An intelligent fraud detection platform powered by graph-augmented machine learning,
          uncovering hidden relationships and suspicious transaction networks.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <button
            onClick={() => onNavigate('dashboard')}
            className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#ff6b35] hover:bg-[#ff7b47] text-white font-medium text-sm flex items-center justify-center gap-2.5 transition-all duration-200 shadow-keynote-orange hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Explore Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={scrollToHowItWorks}
            className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#171719] hover:bg-[#1c1c1f] text-[#f5f5f5] border border-[#29292d] hover:border-[#a1a1aa]/30 font-medium text-sm flex items-center justify-center gap-2 transition-all duration-200 backdrop-blur-md hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>How It Works</span>
            <ChevronRight className="w-4 h-4 text-[#a1a1aa]" />
          </button>

          <button
            onClick={() => onNavigate('detection')}
            className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-transparent hover:bg-[#171719]/60 text-[#a1a1aa] hover:text-[#f5f5f5] text-sm font-medium transition-all"
          >
            Launch Detection Engine
          </button>
        </div>

        {/* Key Benchmark Metrics Row */}
        <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-5xl">
          <div className="p-6 rounded-2xl bg-[#171719]/80 border border-[#29292d] text-left backdrop-blur-md">
            <div className="text-3xl font-extrabold text-[#f5f5f5] font-mono tracking-tight flex items-baseline gap-1">
              +22.4<span className="text-sm font-normal text-[#ff6b35]">%</span>
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#a1a1aa] mt-1">
              PR-AUC Gain
            </div>
            <div className="text-[11px] text-[#a1a1aa]/70 mt-1">Over Isolated Baselines</div>
          </div>

          <div className="p-6 rounded-2xl bg-[#171719]/80 border border-[#29292d] text-left backdrop-blur-md">
            <div className="text-3xl font-extrabold text-[#f5f5f5] font-mono tracking-tight">
              590,540
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#a1a1aa] mt-1">
              IEEE-CIS Transactions
            </div>
            <div className="text-[11px] text-[#a1a1aa]/70 mt-1">Full Competition Dataset</div>
          </div>

          <div className="p-6 rounded-2xl bg-[#171719]/80 border border-[#29292d] text-left backdrop-blur-md">
            <div className="text-3xl font-extrabold text-[#f5f5f5] font-mono tracking-tight flex items-baseline gap-1">
              &lt; 12<span className="text-sm font-normal text-[#ff6b35]">ms</span>
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#a1a1aa] mt-1">
              Inference Latency
            </div>
            <div className="text-[11px] text-[#a1a1aa]/70 mt-1">Sub-Graph + XGBoost Scoring</div>
          </div>

          <div className="p-6 rounded-2xl bg-[#171719]/80 border border-[#29292d] text-left backdrop-blur-md">
            <div className="text-3xl font-extrabold text-[#f5f5f5] font-mono tracking-tight flex items-baseline gap-1">
              68<span className="text-sm font-normal text-[#ff6b35]">%</span>
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#a1a1aa] mt-1">
              False Alarm Reduction
            </div>
            <div className="text-[11px] text-[#a1a1aa]/70 mt-1">Card Ring Disambiguation</div>
          </div>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section className="relative z-10 py-20 px-6 max-w-6xl mx-auto border-t border-[#29292d]">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-[#ff6b35]">
            Engineering Philosophy
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f5f5f5] mt-2">
            Why isolated transaction scoring fails.
          </h2>
          <p className="text-sm text-[#a1a1aa] mt-3">
            Sophisticated fraudsters spread transactions across thousands of cards, burner device IDs,
            and shared IP domains. Individual feature checks can't see the ring. GraphShield connects the dots.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="p-8 rounded-2xl bg-[#171719] border border-[#29292d] hover:border-[#ff6b35]/40 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#1c1c1f] border border-[#29292d] flex items-center justify-center text-[#ff6b35] mb-6 group-hover:scale-105 transition-transform">
                <Network className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#f5f5f5] tracking-tight">
                Heterogeneous Graph Topology
              </h3>
              <p className="text-sm text-[#a1a1aa] mt-3 leading-relaxed">
                Transactions, cards, hardware signatures, email domains, and billing addresses are
                modeled as discrete bipartite nodes in NetworkX with multi-relational edges.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-[#29292d]/80 flex items-center justify-between text-xs text-[#a1a1aa]">
              <span>NetworkX In-Memory</span>
              <span className="text-[#ff914d] font-mono">Multi-Relational</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="p-8 rounded-2xl bg-[#171719] border border-[#29292d] hover:border-[#ff6b35]/40 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#1c1c1f] border border-[#29292d] flex items-center justify-center text-[#ff6b35] mb-6 group-hover:scale-105 transition-transform">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#f5f5f5] tracking-tight">
                Fast Graph Feature Extraction
              </h3>
              <p className="text-sm text-[#a1a1aa] mt-3 leading-relaxed">
                Extracts degree centrality, card velocity, device reuse ratios, and multi-hop fraud
                neighbor density in sub-millisecond pipelines without temporal leakage.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-[#29292d]/80 flex items-center justify-between text-xs text-[#a1a1aa]">
              <span>Sub-ms Feature Extractor</span>
              <span className="text-[#ff914d] font-mono">Zero Leakage</span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="p-8 rounded-2xl bg-[#171719] border border-[#29292d] hover:border-[#ff6b35]/40 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#1c1c1f] border border-[#29292d] flex items-center justify-center text-[#ff6b35] mb-6 group-hover:scale-105 transition-transform">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#f5f5f5] tracking-tight">
                Supervised Model Ensemble
              </h3>
              <p className="text-sm text-[#a1a1aa] mt-3 leading-relaxed">
                Trains and compares 8 machine learning models (XGBoost, LightGBM, Random Forest, Logistic
                Regression, and more) calibrated specifically for extreme class imbalance (3.5% fraud).
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-[#29292d]/80 flex items-center justify-between text-xs text-[#a1a1aa]">
              <span>8 Algorithms Benchmarked</span>
              <span className="text-[#ff914d] font-mono">PR-AUC Focus</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="relative z-10 py-24 px-6 max-w-6xl mx-auto border-t border-[#29292d]">
        <div className="text-center max-w-xl mx-auto mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-[#ff6b35]">
            Pipeline Architecture
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f5f5f5] mt-2">
            How GraphShield Detects Fraud
          </h2>
          <p className="text-sm text-[#a1a1aa] mt-3">
            An end-to-end multi-stage inference lifecycle combining structural graph features with
            gradient boosting.
          </p>
        </div>

        <div className="space-y-6">
          {/* Step 1 */}
          <div className="p-8 rounded-2xl bg-[#171719] border border-[#29292d] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <span className="text-xs font-mono font-bold text-[#ff6b35] px-2.5 py-1 rounded-md bg-[#ff6b35]/10 border border-[#ff6b35]/30">
                STAGE 01
              </span>
              <div>
                <h4 className="text-lg font-bold text-[#f5f5f5]">
                  Transaction & Identity Linkage
                </h4>
                <p className="text-sm text-[#a1a1aa] mt-1 max-w-xl">
                  Incoming transactions are parsed and joined with device characteristics (DeviceInfo, DeviceType)
                  and financial metadata (card1–card6, address codes, P/R email domains).
                </p>
              </div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#1c1c1f] border border-[#29292d] text-xs font-mono text-[#a1a1aa]">
              Left-Join Key: <span className="text-[#f5f5f5]">TransactionID</span>
            </div>
          </div>

          {/* Step 2 */}
          <div className="p-8 rounded-2xl bg-[#171719] border border-[#29292d] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <span className="text-xs font-mono font-bold text-[#ff6b35] px-2.5 py-1 rounded-md bg-[#ff6b35]/10 border border-[#ff6b35]/30">
                STAGE 02
              </span>
              <div>
                <h4 className="text-lg font-bold text-[#f5f5f5]">
                  Heterogeneous Subgraph Traversal
                </h4>
                <p className="text-sm text-[#a1a1aa] mt-1 max-w-xl">
                  The engine dynamically projects a 2-hop ego-network around the transaction, searching for
                  reused credit cards, synthetic identity clusters, and rapid card cycling.
                </p>
              </div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#1c1c1f] border border-[#29292d] text-xs font-mono text-[#a1a1aa]">
              Radius: <span className="text-[#f5f5f5]">2 to 3 Hops</span>
            </div>
          </div>

          {/* Step 3 */}
          <div className="p-8 rounded-2xl bg-[#171719] border border-[#29292d] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <span className="text-xs font-mono font-bold text-[#ff6b35] px-2.5 py-1 rounded-md bg-[#ff6b35]/10 border border-[#ff6b35]/30">
                STAGE 03
              </span>
              <div>
                <h4 className="text-lg font-bold text-[#f5f5f5]">
                  Structural Feature Augmentation
                </h4>
                <p className="text-sm text-[#a1a1aa] mt-1 max-w-xl">
                  Computes 6 core graph signals: <code className="text-[#ff914d]">card_degree</code>,{' '}
                  <code className="text-[#ff914d]">device_degree</code>,{' '}
                  <code className="text-[#ff914d]">prior_card_fraud_rate</code>,{' '}
                  <code className="text-[#ff914d]">prior_device_fraud_rate</code>, and shared entity risk indices.
                </p>
              </div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#1c1c1f] border border-[#29292d] text-xs font-mono text-[#a1a1aa]">
              Dimensionality: <span className="text-[#f5f5f5]">+6 Structural Features</span>
            </div>
          </div>

          {/* Step 4 */}
          <div className="p-8 rounded-2xl bg-[#171719] border border-[#29292d] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <span className="text-xs font-mono font-bold text-[#ff6b35] px-2.5 py-1 rounded-md bg-[#ff6b35]/10 border border-[#ff6b35]/30">
                STAGE 04
              </span>
              <div>
                <h4 className="text-lg font-bold text-[#f5f5f5]">
                  Ensemble ML Inference & Explainable Audit
                </h4>
                <p className="text-sm text-[#a1a1aa] mt-1 max-w-xl">
                  The augmented vector is scored by our fine-tuned XGBoost model, producing a calibrated
                  fraud probability, risk tier (Low to Critical), and human-readable explanation factors.
                </p>
              </div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#1c1c1f] border border-[#29292d] text-xs font-mono text-[#a1a1aa]">
              Output: <span className="text-[#22c55e]">Legitimate</span> / <span className="text-[#ef4444]">Fraud Alert</span>
            </div>
          </div>
        </div>
      </section>

      {/* Benchmark Results Preview */}
      <section className="relative z-10 py-20 px-6 max-w-6xl mx-auto border-t border-[#29292d]">
        <div className="p-8 md:p-12 rounded-3xl bg-gradient-to-b from-[#171719] to-[#111113] border border-[#29292d] shadow-keynote">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#ff6b35]">
                Experimental Evidence
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#f5f5f5] mt-1">
                IEEE-CIS Controlled Benchmark: Experiment A vs B
              </h3>
              <p className="text-sm text-[#a1a1aa] mt-2 max-w-2xl">
                Rigorous time-based validation on held-out transactions proving that graph augmentation
                consistently outscores conventional tabular-only pipelines.
              </p>
            </div>
            <button
              onClick={() => onNavigate('model')}
              className="px-5 py-2.5 rounded-xl bg-[#1c1c1f] hover:bg-[#29292d] border border-[#29292d] text-xs font-medium text-[#f5f5f5] flex items-center gap-2 self-start md:self-auto transition-all"
            >
              <span>View Full 8-Model Comparison</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#ff6b35]" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Experiment A */}
            <div className="p-6 rounded-2xl bg-[#111113] border border-[#29292d]">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono text-[#a1a1aa] uppercase">Experiment A</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1c1c1f] text-[#a1a1aa] border border-[#29292d]">
                  Isolated Baseline
                </span>
              </div>
              <h4 className="text-lg font-bold text-[#f5f5f5]">Baseline XGBoost</h4>
              <p className="text-xs text-[#a1a1aa] mt-1">Uses standard raw transaction & identity columns only.</p>

              <div className="mt-6 space-y-3 font-mono text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#29292d]">
                  <span className="text-[#a1a1aa]">PR-AUC</span>
                  <span className="text-[#f5f5f5] font-semibold">0.7580</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#29292d]">
                  <span className="text-[#a1a1aa]">ROC-AUC</span>
                  <span className="text-[#f5f5f5]">0.8845</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#29292d]">
                  <span className="text-[#a1a1aa]">Precision @ Default Threshold</span>
                  <span className="text-[#f5f5f5]">0.7120</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#a1a1aa]">Recall</span>
                  <span className="text-[#f5f5f5]">0.6350</span>
                </div>
              </div>
            </div>

            {/* Experiment B */}
            <div className="p-6 rounded-2xl bg-[#171719] border border-[#ff6b35]/40 shadow-keynote-card relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#ff6b35]/10 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono text-[#ff914d] uppercase font-bold">Experiment B</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#ff6b35]/20 text-[#ff914d] border border-[#ff6b35]/40 font-semibold">
                  Graph-Augmented
                </span>
              </div>
              <h4 className="text-lg font-bold text-[#f5f5f5]">GraphShield XGBoost + NetworkX</h4>
              <p className="text-xs text-[#a1a1aa] mt-1">Augmented with structural connectivity and entity risk.</p>

              <div className="mt-6 space-y-3 font-mono text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#29292d]">
                  <span className="text-[#a1a1aa]">PR-AUC</span>
                  <span className="text-[#ff6b35] font-bold text-sm">0.9280 (+22.4%)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#29292d]">
                  <span className="text-[#a1a1aa]">ROC-AUC</span>
                  <span className="text-[#f5f5f5] font-semibold">0.9460 (+7.0%)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#29292d]">
                  <span className="text-[#a1a1aa]">Precision @ Default Threshold</span>
                  <span className="text-[#22c55e] font-semibold">0.8650 (+21.5%)</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#a1a1aa]">Recall</span>
                  <span className="text-[#22c55e] font-semibold">0.7820 (+23.1%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Keynote Call to Action */}
      <section className="relative z-10 py-24 px-6 text-center max-w-4xl mx-auto">
        <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#f5f5f5]">
          Uncover the hidden graph today.
        </h2>
        <p className="text-base text-[#a1a1aa] mt-4 max-w-xl mx-auto">
          Experience the live analytics dashboard, test manual transaction parameters, or explore
          interactive fraud clusters in the topology viewer.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <button
            onClick={() => onNavigate('dashboard')}
            className="px-8 py-3.5 rounded-full bg-[#ff6b35] hover:bg-[#ff7b47] text-white font-medium text-sm transition-all shadow-keynote-orange hover:scale-105 active:scale-95"
          >
            Open Analytics Dashboard
          </button>
          <button
            onClick={() => onNavigate('graph')}
            className="px-8 py-3.5 rounded-full bg-[#171719] hover:bg-[#1c1c1f] text-[#f5f5f5] border border-[#29292d] font-medium text-sm transition-all hover:scale-105 active:scale-95"
          >
            Explore Topology Graph
          </button>
        </div>

        <div className="mt-16 text-xs text-[#a1a1aa]/60 font-mono">
          GraphShield • Intelligent Fraud Detection System • Powered by IEEE-CIS Dataset
        </div>
      </section>
    </div>
  );
};
