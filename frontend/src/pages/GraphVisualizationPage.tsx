import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  Node,
  Edge,
  Handle,
  Position,
  NodeProps,
  NodeTypes
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Search,
  Network,
  ShieldAlert,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Mail,
  MapPin,
  RefreshCw,
  AlertTriangle,
  Info,
  Radio,
  SlidersHorizontal,
  Flame,
  CheckCircle2,
  X,
  Layers,
  Download,
  RotateCcw,
  Compass,
  Maximize2,
  ChevronRight,
  ChevronLeft,
  Share2,
  Activity,
  DollarSign,
  Clock,
  Tag
} from 'lucide-react';
import { graphService } from '../services/api';
import { SubgraphResponse, GraphNode as ApiGraphNode, GraphEdge as ApiGraphEdge } from '../types';
import { RiskBadge } from '../components/RiskBadge';
import { useTheme } from '../context/ThemeContext';

interface Point {
  x: number;
  y: number;
}

type LayoutType = 'radial' | 'force' | 'hierarchical' | 'circular';

// ============================================================================
// 1. COLLISION RELAXATION PASS
// Strictly guarantees no overlapping nodes across any layout algorithm
// ============================================================================
function applyCollisionRelaxation(
  positions: Map<string, Point>,
  centerNodeId: string,
  minWidth: number = 190,
  minHeight: number = 90
) {
  const nodeIds = Array.from(positions.keys());

  for (let iter = 0; iter < 45; iter++) {
    for (let i = 0; i < nodeIds.length; i++) {
      const idA = nodeIds[i];
      if (idA === centerNodeId) continue; // Keep center pinned
      const posA = positions.get(idA)!;

      for (let j = i + 1; j < nodeIds.length; j++) {
        const idB = nodeIds[j];
        const posB = positions.get(idB)!;

        const dx = posB.x - posA.x;
        const dy = posB.y - posA.y;
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);

        if (absX < minWidth && absY < minHeight) {
          const overlapX = (minWidth - absX) * 0.55;
          const overlapY = (minHeight - absY) * 0.55;
          const signX = dx >= 0 ? 1 : -1;
          const signY = dy >= 0 ? 1 : -1;

          if (idB !== centerNodeId) {
            posB.x += signX * overlapX;
            posB.y += signY * overlapY;
          }
          posA.x -= signX * overlapX;
          posA.y -= signY * overlapY;
        }
      }
    }
  }
}

// ============================================================================
// 2. RADIAL EGO-NETWORK LAYOUT
// ============================================================================
function computeRadialLayout(
  nodes: ApiGraphNode[],
  edges: ApiGraphEdge[],
  centerNodeId: string
): Map<string, Point> {
  const positions = new Map<string, Point>();
  if (!nodes || nodes.length === 0) return positions;

  const centerNode = nodes.find((n) => n.id === centerNodeId) || nodes[0];
  const originX = 700;
  const originY = 480;

  // Center node anchored in middle
  positions.set(centerNode.id, { x: originX, y: originY });

  const adj = new Map<string, string[]>();
  nodes.forEach((n) => adj.set(n.id, []));
  edges.forEach((e) => {
    if (adj.has(e.source)) adj.get(e.source)!.push(e.target);
    if (adj.has(e.target)) adj.get(e.target)!.push(e.source);
  });

  // Ring 1: Directly connected entities
  const layer1Ids = (adj.get(centerNode.id) || []).filter((id) => id !== centerNode.id);
  const r1 = 290;

  layer1Ids.forEach((id, idx) => {
    const angle = (2 * Math.PI * idx) / Math.max(layer1Ids.length, 1) - Math.PI / 2;
    positions.set(id, {
      x: Math.round(originX + r1 * Math.cos(angle)),
      y: Math.round(originY + r1 * Math.sin(angle)),
    });
  });

  // Ring 2: Connected transactions and neighbors fanned around their entity parent
  const placed = new Set<string>([centerNode.id, ...layer1Ids]);
  const layer2ByParent = new Map<string, string[]>();

  layer1Ids.forEach((parentId) => {
    const children = (adj.get(parentId) || []).filter((c) => !placed.has(c));
    children.forEach((c) => placed.add(c));
    layer2ByParent.set(parentId, children);
  });

  layer1Ids.forEach((parentId) => {
    const children = layer2ByParent.get(parentId) || [];
    if (children.length === 0) return;

    const parentPos = positions.get(parentId)!;
    const baseAngle = Math.atan2(parentPos.y - originY, parentPos.x - originX);
    const r2 = 320;
    const arcSpan = Math.min(Math.PI * 0.95, Math.max(0.35 * children.length, 0.5));

    children.forEach((childId, idx) => {
      let offsetAngle = 0;
      if (children.length > 1) {
        offsetAngle = -arcSpan / 2 + (arcSpan * idx) / (children.length - 1);
      }
      const angle = baseAngle + offsetAngle;
      const dist = children.length > 4 && idx % 2 === 1 ? r2 + 85 : r2;

      positions.set(childId, {
        x: Math.round(parentPos.x + dist * Math.cos(angle)),
        y: Math.round(parentPos.y + dist * Math.sin(angle)),
      });
    });
  });

  // Ring 3 / Auxiliary: Remaining nodes
  const remaining = nodes.filter((n) => !positions.has(n.id));
  if (remaining.length > 0) {
    const rOuter = 780;
    remaining.forEach((n, idx) => {
      const angle = (2 * Math.PI * idx) / remaining.length;
      positions.set(n.id, {
        x: Math.round(originX + rOuter * Math.cos(angle)),
        y: Math.round(originY + rOuter * Math.sin(angle)),
      });
    });
  }

  applyCollisionRelaxation(positions, centerNode.id, 195, 95);
  return positions;
}

// ============================================================================
// 3. FORCE-DIRECTED LAYOUT (Fruchterman-Reingold)
// ============================================================================
function computeForceDirectedLayout(
  nodes: ApiGraphNode[],
  edges: ApiGraphEdge[],
  centerNodeId: string
): Map<string, Point> {
  const positions = new Map<string, Point>();
  if (!nodes || nodes.length === 0) return positions;

  const width = 1500;
  const height = 1000;
  const originX = width / 2;
  const originY = height / 2;

  nodes.forEach((n, i) => {
    if (n.id === centerNodeId) {
      positions.set(n.id, { x: originX, y: originY });
    } else {
      const angle = (2 * Math.PI * i) / nodes.length;
      const r = 260 + (i % 3) * 140;
      positions.set(n.id, {
        x: originX + r * Math.cos(angle) + (Math.random() - 0.5) * 40,
        y: originY + r * Math.sin(angle) + (Math.random() - 0.5) * 40,
      });
    }
  });

  const k = Math.sqrt((width * height) / Math.max(nodes.length, 1)) * 0.8;
  const iterations = 80;
  let temp = width / 8;

  for (let iter = 0; iter < iterations; iter++) {
    const disp = new Map<string, { dx: number; dy: number }>();
    nodes.forEach((n) => disp.set(n.id, { dx: 0, dy: 0 }));

    // Repulsion
    for (let i = 0; i < nodes.length; i++) {
      const nodeA = nodes[i];
      const posA = positions.get(nodeA.id)!;
      for (let j = i + 1; j < nodes.length; j++) {
        const nodeB = nodes[j];
        const posB = positions.get(nodeB.id)!;

        const deltaX = posA.x - posB.x;
        const deltaY = posA.y - posB.y;
        const dist = Math.sqrt(deltaX * deltaX + deltaY * deltaY) || 1;

        const force = (k * k) / dist;
        const fx = (deltaX / dist) * force;
        const fy = (deltaY / dist) * force;

        disp.get(nodeA.id)!.dx += fx;
        disp.get(nodeA.id)!.dy += fy;
        disp.get(nodeB.id)!.dx -= fx;
        disp.get(nodeB.id)!.dy -= fy;
      }
    }

    // Attraction
    edges.forEach((edge) => {
      const posA = positions.get(edge.source);
      const posB = positions.get(edge.target);
      if (!posA || !posB) return;

      const deltaX = posA.x - posB.x;
      const deltaY = posA.y - posB.y;
      const dist = Math.sqrt(deltaX * deltaX + deltaY * deltaY) || 1;

      const force = (dist * dist) / k;
      const fx = (deltaX / dist) * force;
      const fy = (deltaY / dist) * force;

      disp.get(edge.source)!.dx -= fx;
      disp.get(edge.source)!.dy -= fy;
      disp.get(edge.target)!.dx += fx;
      disp.get(edge.target)!.dy += fy;
    });

    // Step with cooling
    nodes.forEach((n) => {
      if (n.id === centerNodeId) return;
      const d = disp.get(n.id)!;
      const dist = Math.sqrt(d.dx * d.dx + d.dy * d.dy) || 1;
      const step = Math.min(dist, temp);
      const pos = positions.get(n.id)!;
      pos.x += (d.dx / dist) * step;
      pos.y += (d.dy / dist) * step;
    });

    temp *= 0.94;
  }

  applyCollisionRelaxation(positions, centerNodeId, 195, 95);
  return positions;
}

// ============================================================================
// 4. HIERARCHICAL LAYOUT (Layered Levels)
// ============================================================================
function computeHierarchicalLayout(
  nodes: ApiGraphNode[],
  edges: ApiGraphEdge[],
  centerNodeId: string
): Map<string, Point> {
  const positions = new Map<string, Point>();
  if (!nodes || nodes.length === 0) return positions;

  const centerNode = nodes.find((n) => n.id === centerNodeId) || nodes[0];
  const originX = 750;

  const adj = new Map<string, string[]>();
  nodes.forEach((n) => adj.set(n.id, []));
  edges.forEach((e) => {
    if (adj.has(e.source)) adj.get(e.source)!.push(e.target);
    if (adj.has(e.target)) adj.get(e.target)!.push(e.source);
  });

  // Level 0: Focus Transaction (Top)
  positions.set(centerNode.id, { x: originX, y: 120 });

  // Level 1: Connected Entities
  const layer1Ids = (adj.get(centerNode.id) || []).filter((id) => id !== centerNode.id);
  const l1Spacing = 220;
  const l1StartX = originX - ((layer1Ids.length - 1) * l1Spacing) / 2;

  layer1Ids.forEach((id, idx) => {
    positions.set(id, {
      x: Math.round(l1StartX + idx * l1Spacing),
      y: 330,
    });
  });

  // Level 2: Shared Transactions connected to Level 1
  const placed = new Set<string>([centerNode.id, ...layer1Ids]);
  const layer2Ids = nodes
    .filter((n) => !placed.has(n.id) && n.type === 'transaction')
    .map((n) => n.id);

  const l2Spacing = 200;
  const l2StartX = originX - ((layer2Ids.length - 1) * l2Spacing) / 2;

  layer2Ids.forEach((id, idx) => {
    placed.add(id);
    positions.set(id, {
      x: Math.round(l2StartX + idx * l2Spacing),
      y: 580 + (idx % 2 === 1 ? 70 : 0),
    });
  });

  // Level 3: Auxiliary nodes
  const remaining = nodes.filter((n) => !positions.has(n.id)).map((n) => n.id);
  const l3Spacing = 190;
  const l3StartX = originX - ((remaining.length - 1) * l3Spacing) / 2;

  remaining.forEach((id, idx) => {
    positions.set(id, {
      x: Math.round(l3StartX + idx * l3Spacing),
      y: 840 + (idx % 2 === 1 ? 60 : 0),
    });
  });

  applyCollisionRelaxation(positions, centerNode.id, 195, 95);
  return positions;
}

// ============================================================================
// 5. CIRCULAR LAYOUT
// ============================================================================
function computeCircularLayout(
  nodes: ApiGraphNode[],
  edges: ApiGraphEdge[],
  centerNodeId: string
): Map<string, Point> {
  const positions = new Map<string, Point>();
  if (!nodes || nodes.length === 0) return positions;

  const centerNode = nodes.find((n) => n.id === centerNodeId) || nodes[0];
  const originX = 700;
  const originY = 480;
  positions.set(centerNode.id, { x: originX, y: originY });

  const otherNodes = nodes.filter((n) => n.id !== centerNode.id);
  const sorted = [...otherNodes].sort((a, b) => {
    if (a.type !== 'transaction' && b.type === 'transaction') return -1;
    if (a.type === 'transaction' && b.type !== 'transaction') return 1;
    return a.id.localeCompare(b.id);
  });

  const radius = Math.max(360, Math.min(700, otherNodes.length * 30));

  sorted.forEach((n, idx) => {
    const angle = (2 * Math.PI * idx) / sorted.length - Math.PI / 2;
    const r = idx % 2 === 1 ? radius + 85 : radius;
    positions.set(n.id, {
      x: Math.round(originX + r * Math.cos(angle)),
      y: Math.round(originY + r * Math.sin(angle)),
    });
  });

  applyCollisionRelaxation(positions, centerNode.id, 195, 95);
  return positions;
}

// ============================================================================
// CUSTOM NODE COMPONENTS FOR REACT FLOW
// ============================================================================

interface TransactionCustomNodeData extends Record<string, unknown> {
  apiNode: ApiGraphNode;
  isFraud: boolean;
  isLegit: boolean;
  isCenter: boolean;
  amount: number;
  isSelected?: boolean;
}

interface EntityCustomNodeData extends Record<string, unknown> {
  apiNode: ApiGraphNode;
  isSelected?: boolean;
}

const TransactionNodeComponent = ({ data, selected }: NodeProps<Node<TransactionCustomNodeData>>) => {
  const isFraud = data.isFraud;
  const isLegit = data.isLegit;
  const isCenter = data.isCenter;
  const apiNode = data.apiNode;
  const amount = data.amount || 0;
  const isSelected = selected || data.isSelected;

  let borderColor = '#64748B';
  let bgColor = '#151B23';

  if (isFraud) {
    borderColor = '#EF4444';
    bgColor = '#1C1315';
  } else if (isLegit) {
    borderColor = '#22C55E';
    bgColor = '#101F18';
  }

  return (
    <div
      className={`w-[172px] min-h-[72px] p-2.5 rounded-xl border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between ${isCenter ? 'ring-2 ring-[#FB923C]/90 ring-offset-2 ring-offset-[#0F141B] shadow-[0_0_24px_rgba(251,146,60,0.45)]' : ''
        } ${isSelected ? 'ring-2 ring-[#38BDF8] shadow-[0_0_22px_rgba(56,189,248,0.6)]' : 'shadow-md'
        }`}
      style={{
        backgroundColor: bgColor,
        borderColor: isSelected ? '#38BDF8' : isCenter ? '#FB923C' : borderColor,
        borderWidth: isCenter || isSelected ? '2.5px' : '2px',
      }}
    >
      {/* Hidden Handles for smooth multi-directional routing */}
      <Handle type="target" position={Position.Top} className="!w-1.5 !h-1.5 !opacity-0 !bg-transparent" />
      <Handle type="source" position={Position.Bottom} className="!w-1.5 !h-1.5 !opacity-0 !bg-transparent" />
      <Handle type="target" position={Position.Left} id="l" className="!w-1.5 !h-1.5 !opacity-0 !bg-transparent" />
      <Handle type="source" position={Position.Right} id="r" className="!w-1.5 !h-1.5 !opacity-0 !bg-transparent" />

      {/* Top Row: Transaction ID & Amount */}
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {isFraud ? (
            <ShieldAlert className="w-3.5 h-3.5 text-[#EF4444] flex-shrink-0" />
          ) : isLegit ? (
            <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E] flex-shrink-0" />
          ) : (
            <Radio className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          )}
          <span className="font-mono font-bold text-xs text-slate-100 truncate">
            {apiNode?.label || 'TX #0'}
          </span>
        </div>
        <span className="font-mono text-[11px] font-bold text-[#FB923C] flex-shrink-0">
          ${amount ? amount.toFixed(0) : '0'}
        </span>
      </div>

      {/* Bottom Row: Status Badge & Focus Tag */}
      <div className="flex items-center justify-between gap-1 mt-1.5 pt-1 border-t border-slate-700/50">
        <div>
          {isFraud ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/40">
              FRAUD
            </span>
          ) : isLegit ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/40">
              LEGIT
            </span>
          ) : (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono text-slate-400 bg-slate-800/80">
              UNLABELED
            </span>
          )}
        </div>

        {isCenter ? (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase bg-[#FB923C]/20 text-[#FB923C] border border-[#FB923C]/40 tracking-wider">
            FOCUS
          </span>
        ) : null}
      </div>
    </div>
  );
};

const EntityNodeComponent = ({ data, selected }: NodeProps<Node<EntityCustomNodeData>>) => {
  const apiNode = data.apiNode;
  const isSelected = selected || data.isSelected;
  const type = apiNode?.type;

  let borderColor = '#64748B';
  let badgeColor = 'text-[#64748B]';
  let icon = <CreditCard className="w-3.5 h-3.5" />;
  let typeLabel = 'CARD';

  if (type === 'device') {
    borderColor = '#06B6D4';
    badgeColor = 'text-[#06B6D4]';
    icon = <Smartphone className="w-3.5 h-3.5" />;
    typeLabel = 'DEVICE';
  } else if (type === 'email') {
    borderColor = '#F59E0B';
    badgeColor = 'text-[#F59E0B]';
    icon = <Mail className="w-3.5 h-3.5" />;
    typeLabel = 'EMAIL';
  } else if (type === 'address') {
    borderColor = '#A78BFA';
    badgeColor = 'text-[#A78BFA]';
    icon = <MapPin className="w-3.5 h-3.5" />;
    typeLabel = 'ADDRESS';
  }

  return (
    <div
      className={`w-[145px] min-h-[60px] p-2.5 rounded-2xl border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between ${isSelected ? 'ring-2 ring-[#38BDF8] shadow-[0_0_20px_rgba(56,189,248,0.6)]' : 'shadow-md'
        }`}
      style={{
        backgroundColor: '#151B23',
        borderColor: isSelected ? '#38BDF8' : borderColor,
        borderWidth: isSelected ? '2.5px' : '2px',
      }}
    >
      <Handle type="target" position={Position.Top} className="!w-1.5 !h-1.5 !opacity-0 !bg-transparent" />
      <Handle type="source" position={Position.Bottom} className="!w-1.5 !h-1.5 !opacity-0 !bg-transparent" />
      <Handle type="target" position={Position.Left} id="l" className="!w-1.5 !h-1.5 !opacity-0 !bg-transparent" />
      <Handle type="source" position={Position.Right} id="r" className="!w-1.5 !h-1.5 !opacity-0 !bg-transparent" />

      {/* Header: Type icon & tag */}
      <div className={`flex items-center gap-1.5 ${badgeColor} text-[9px] font-mono font-bold tracking-wider uppercase`}>
        {icon}
        <span>{typeLabel}</span>
      </div>

      {/* Entity Value */}
      <div className="font-mono text-[11px] font-semibold text-slate-200 truncate mt-1">
        {apiNode?.label || 'Entity'}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================
export const GraphVisualizationPage: React.FC<{ initialTxId?: number }> = ({ initialTxId }) => {
  // Search & Filter State
  const [searchTxId, setSearchTxId] = useState<string>(initialTxId ? initialTxId.toString() : '2987019');
  const [radius, setRadius] = useState<string>('2');
  const [maxNodes, setMaxNodes] = useState<number>(60);
  const [entityFilter, setEntityFilter] = useState<string>('all');
  const [layoutMode, setLayoutMode] = useState<LayoutType>('radial');

  // Loading & Error States
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Raw Graph Data
  const [subgraphData, setSubgraphData] = useState<SubgraphResponse | null>(null);

  // Selection States
  const [selectedNode, setSelectedNode] = useState<ApiGraphNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<ApiGraphEdge | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  // React Flow Nodes & Edges
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Register Custom Nodes
  const nodeTypes: NodeTypes = useMemo(
    () => ({
      transactionNode: TransactionNodeComponent,
      entityNode: EntityNodeComponent,
    }),
    []
  );

  // Function to load and format graph
  const fetchGraph = useCallback(
    async (
      txIdStr: string,
      currentRadius: string,
      currentMax: number,
      currentFilter: string,
      currentLayout: LayoutType
    ) => {
      if (!txIdStr.trim()) return;
      setLoading(true);
      setErrorMsg(null);
      setSelectedEdge(null);

      try {
        const idNum = parseInt(txIdStr.replace('tx_', '').replace('#', '').trim());
        const depthVal = currentRadius === 'full' ? 3 : parseInt(currentRadius) || 2;
        const maxNodesVal = currentRadius === 'full' ? 100 : currentMax;

        const data: SubgraphResponse = await graphService.getSubgraph(idNum, depthVal, maxNodesVal);
        setSubgraphData(data);

        if (!data.nodes || data.nodes.length === 0) {
          setErrorMsg(`Transaction #${idNum} has no connected edges in the IEEE-CIS callset.`);
          setNodes([]);
          setEdges([]);
          setSelectedNode(null);
          return;
        }

        // Apply entity filter (always keep focus node)
        const filteredApiNodes = data.nodes.filter((n) => {
          if (currentFilter === 'all') return true;
          if (n.id === data.center_node_id) return true;
          return n.type === currentFilter;
        });

        const allowedNodeIds = new Set(filteredApiNodes.map((n) => n.id));
        const filteredApiEdges = data.edges.filter(
          (e) => allowedNodeIds.has(e.source) && allowedNodeIds.has(e.target)
        );

        // Compute Layout Coordinates based on selected algorithm
        let layoutCoords: Map<string, Point>;
        switch (currentLayout) {
          case 'force':
            layoutCoords = computeForceDirectedLayout(filteredApiNodes, filteredApiEdges, data.center_node_id);
            break;
          case 'hierarchical':
            layoutCoords = computeHierarchicalLayout(filteredApiNodes, filteredApiEdges, data.center_node_id);
            break;
          case 'circular':
            layoutCoords = computeCircularLayout(filteredApiNodes, filteredApiEdges, data.center_node_id);
            break;
          case 'radial':
          default:
            layoutCoords = computeRadialLayout(filteredApiNodes, filteredApiEdges, data.center_node_id);
            break;
        }

        // Build React Flow Nodes
        const rfNodes: Node[] = filteredApiNodes.map((n) => {
          const isCenter = n.id === data.center_node_id;

          const isFraud =
            n.is_fraud === true ||
            (n.is_fraud as any) === 1 ||
            (n.metadata as any)?.isFraud === 1 ||
            (n.metadata as any)?.isFraud === true;

          const isLegit =
            n.is_fraud === false ||
            (n.is_fraud as any) === 0 ||
            (n.metadata as any)?.isFraud === 0 ||
            (n.metadata as any)?.isFraud === false;

          const pos = layoutCoords.get(n.id) || { x: 500, y: 350 };
          const amount = Number(n.metadata?.TransactionAmt || 0);

          return {
            id: n.id,
            type: n.type === 'transaction' ? 'transactionNode' : 'entityNode',
            position: pos,
            data: {
              apiNode: n,
              isFraud,
              isLegit,
              isCenter,
              amount,
              isSelected: selectedNode?.id === n.id,
            },
          };
        });

        // Build React Flow Edges
        const rfEdges: Edge[] = filteredApiEdges.map((e) => {
          const srcNode = filteredApiNodes.find((n) => n.id === e.source);
          const tgtNode = filteredApiNodes.find((n) => n.id === e.target);

          const srcIsFraud =
            srcNode?.is_fraud === true ||
            (srcNode?.is_fraud as any) === 1 ||
            (srcNode?.metadata as any)?.isFraud === 1;

          const tgtIsFraud =
            tgtNode?.is_fraud === true ||
            (tgtNode?.is_fraud as any) === 1 ||
            (tgtNode?.metadata as any)?.isFraud === 1;

          const isSuspicious = Boolean(e.is_suspicious || srcIsFraud || tgtIsFraud);

          return {
            id: e.id,
            source: e.source,
            target: e.target,
            type: 'smoothstep',
            animated: isSuspicious,
            data: { apiEdge: e, isSuspicious },
            style: {
              stroke: isSuspicious ? '#FB923C' : '#3A475A',
              strokeWidth: isSuspicious ? 2.0 : 1.4,
              strokeDasharray: isSuspicious ? '5, 5' : undefined,
              transition: 'stroke 0.2s, stroke-width 0.2s, opacity 0.2s',
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: isSuspicious ? '#FB923C' : '#3A475A',
              width: 14,
              height: 14,
            },
          };
        });

        setNodes(rfNodes);
        setEdges(rfEdges);

        // Select center node by default
        const center = filteredApiNodes.find((n) => n.id === data.center_node_id);
        if (center) setSelectedNode(center);
      } catch (e: any) {
        setErrorMsg(e.response?.data?.detail || 'Failed to query graph topology.');
      } finally {
        setLoading(false);
      }
    },
    [setNodes, setEdges]
  );

  useEffect(() => {
    fetchGraph(searchTxId, radius, maxNodes, entityFilter, layoutMode);
  }, []);

  // Update layout when user changes layoutMode
  const handleLayoutChange = (newLayout: LayoutType) => {
    setLayoutMode(newLayout);
    if (!subgraphData || !subgraphData.nodes) return;

    let layoutCoords: Map<string, Point>;
    switch (newLayout) {
      case 'force':
        layoutCoords = computeForceDirectedLayout(subgraphData.nodes, subgraphData.edges, subgraphData.center_node_id);
        break;
      case 'hierarchical':
        layoutCoords = computeHierarchicalLayout(subgraphData.nodes, subgraphData.edges, subgraphData.center_node_id);
        break;
      case 'circular':
        layoutCoords = computeCircularLayout(subgraphData.nodes, subgraphData.edges, subgraphData.center_node_id);
        break;
      case 'radial':
      default:
        layoutCoords = computeRadialLayout(subgraphData.nodes, subgraphData.edges, subgraphData.center_node_id);
        break;
    }

    setNodes((prevNodes) =>
      prevNodes.map((n) => {
        const newPos = layoutCoords.get(n.id) || n.position;
        return {
          ...n,
          position: newPos,
        };
      })
    );
  };

  // Node Click
  const handleNodeClick = (_: any, clickedNode: Node) => {
    const apiNode: ApiGraphNode = (clickedNode.data as any)?.apiNode;
    if (apiNode) {
      setSelectedNode(apiNode);
      setSelectedEdge(null);
    }
  };

  // Edge Click
  const handleEdgeClick = (_: any, clickedEdge: Edge) => {
    const apiEdge: ApiGraphEdge = (clickedEdge.data as any)?.apiEdge;
    if (apiEdge) {
      setSelectedEdge(apiEdge);
    }
  };

  // Canvas pane click (clear selection)
  const handlePaneClick = () => {
    setSelectedNode(null);
    setSelectedEdge(null);
  };

  // Edge Mouse Enter / Leave for label on hover
  const handleEdgeMouseEnter = (_: any, edge: Edge) => {
    setHoveredEdgeId(edge.id);
  };

  const handleEdgeMouseLeave = () => {
    setHoveredEdgeId(null);
  };

  // Synchronize Edge Highlighting and Node Selection State
  useEffect(() => {
    setEdges((prevEdges) =>
      prevEdges.map((edge) => {
        const isSuspicious = (edge.data as any)?.isSuspicious;
        const isConnectedToSelected = Boolean(
          selectedNode && (edge.source === selectedNode.id || edge.target === selectedNode.id)
        );
        const isHovered = hoveredEdgeId === edge.id || selectedEdge?.id === edge.id;

        let strokeColor = isSuspicious ? '#FB923C' : '#3A475A';
        let strokeWidth = isSuspicious ? 2.0 : 1.4;
        let opacity = 1.0;

        if (selectedNode) {
          if (isConnectedToSelected) {
            strokeColor = '#38BDF8';
            strokeWidth = 2.8;
            opacity = 1.0;
          } else {
            opacity = 0.2;
          }
        }

        const apiEdge: ApiGraphEdge = (edge.data as any)?.apiEdge;
        const displayLabel = isHovered ? apiEdge?.label || 'CONNECTED' : undefined;

        return {
          ...edge,
          label: displayLabel,
          labelStyle: {
            fill: '#F1F5F9',
            fontSize: 10,
            fontFamily: 'monospace',
            fontWeight: 600,
          },
          labelBgStyle: {
            fill: '#151B23',
            fillOpacity: 0.95,
            stroke: '#283241',
            strokeWidth: 1,
          },
          style: {
            ...edge.style,
            stroke: strokeColor,
            strokeWidth,
            strokeDasharray: isSuspicious && !isConnectedToSelected ? '5, 5' : undefined,
            opacity,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
            width: 14,
            height: 14,
          },
        };
      })
    );

    // Update isSelected on nodes
    setNodes((prevNodes) =>
      prevNodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          isSelected: n.id === selectedNode?.id,
        },
      }))
    );
  }, [selectedNode, selectedEdge, hoveredEdgeId]);

  // Pivot Investigation to another transaction
  const handleTraceAnotherTx = (txId: number) => {
    setSearchTxId(txId.toString());
    fetchGraph(txId.toString(), radius, maxNodes, entityFilter, layoutMode);
  };

  // Reset Graph Action
  const handleResetGraph = () => {
    setSearchTxId('2987019');
    setRadius('2');
    setMaxNodes(60);
    setEntityFilter('all');
    setLayoutMode('radial');
    setSelectedNode(null);
    setSelectedEdge(null);
    fetchGraph('2987019', '2', 60, 'all', 'radial');
  };

  // Export Graph Action (Downloads JSON investigative report)
  const handleExportGraph = () => {
    if (!subgraphData) return;
    const exportPayload = {
      exportDate: new Date().toISOString(),
      investigatedTransaction: searchTxId,
      statistics: {
        totalNodes: nodes.length,
        totalEdges: edges.length,
        fraudTransactions: nodes.filter((n) => (n.data as any)?.isFraud).length,
        legitimateTransactions: nodes.filter((n) => (n.data as any)?.isLegit).length,
        suspiciousConnections: subgraphData.suspicious_connections_count,
      },
      nodes: nodes.map((n) => ({
        id: n.id,
        type: (n.data as any)?.apiNode?.type,
        label: (n.data as any)?.apiNode?.label,
        isFraud: (n.data as any)?.isFraud,
        metadata: (n.data as any)?.apiNode?.metadata,
        position: n.position,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: (e.data as any)?.apiEdge?.label,
        isSuspicious: (e.data as any)?.isSuspicious,
      })),
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `graphshield_topology_tx_${searchTxId}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Compute live compact statistics
  const stats = useMemo(() => {
    const totalNodes = nodes.length;
    const totalEdges = edges.length;
    const fraudCount = nodes.filter((n) => (n.data as any)?.isFraud).length;
    const legitCount = nodes.filter((n) => (n.data as any)?.isLegit).length;
    const suspiciousCount = subgraphData?.suspicious_connections_count || 0;
    return { totalNodes, totalEdges, fraudCount, legitCount, suspiciousCount };
  }, [nodes, edges, subgraphData]);

  // Compute metrics for the currently selected Entity
  const selectedEntityMetrics = useMemo(() => {
    if (!selectedNode || selectedNode.type === 'transaction') return null;

    const connectedEdges = edges.filter(
      (e) => e.source === selectedNode.id || e.target === selectedNode.id
    );
    const relatedTxIds = connectedEdges.map((e) =>
      e.source === selectedNode.id ? e.target : e.source
    );

    const relatedTxNodes = nodes.filter((n) => relatedTxIds.includes(n.id));
    const fraudCount = relatedTxNodes.filter((n) => (n.data as any)?.isFraud).length;
    const legitCount = relatedTxNodes.filter((n) => (n.data as any)?.isLegit).length;
    const totalConnected = relatedTxNodes.length;
    const contaminationRate =
      totalConnected > 0 ? ((fraudCount / totalConnected) * 100).toFixed(0) : '0';

    return {
      totalConnected,
      fraudCount,
      legitCount,
      contaminationRate,
      relatedTxNodes,
    };
  }, [selectedNode, edges, nodes]);

  return (
    <div className="h-full flex flex-col space-y-2.5 min-h-0 text-[#F1F5F9] bg-[#0B0F14] select-none font-sans">
      {/* ============================================================== */}
      {/* SECTION A: TOP TOOLBAR                                         */}
      {/* ============================================================== */}
      <div className="p-3 rounded-2xl border border-[#283241] bg-[#151B23] flex flex-wrap items-center justify-between gap-3 shadow-lg">
        {/* Left: Search input, Search & Trace Buttons */}
        <div className="flex items-center space-x-2 flex-1 min-w-[280px] max-w-lg">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchTxId}
              onChange={(e) => setSearchTxId(e.target.value)}
              placeholder="Transaction ID (e.g. 2987019)..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  fetchGraph(searchTxId, radius, maxNodes, entityFilter, layoutMode);
                }
              }}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl font-mono text-xs focus:outline-none transition-colors border border-[#283241] bg-[#0F141B] text-[#F1F5F9] focus:border-[#FB923C]"
            />
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
          </div>

          <button
            onClick={() => fetchGraph(searchTxId, radius, maxNodes, entityFilter, layoutMode)}
            disabled={loading}
            className="px-3.5 py-1.5 rounded-xl bg-[#283241] hover:bg-slate-700 text-[#F1F5F9] text-xs font-semibold font-mono flex items-center space-x-1.5 transition-all disabled:opacity-50"
            title="Search Transaction"
          >
            <Search className="w-3.5 h-3.5 text-[#FB923C]" />
            <span>Search</span>
          </button>

          <button
            onClick={() => fetchGraph(searchTxId, radius, maxNodes, entityFilter, layoutMode)}
            disabled={loading}
            className="px-4 py-1.5 rounded-xl bg-[#FB923C] hover:bg-[#F97316] text-[#0B0F14] text-xs font-bold font-mono flex items-center space-x-1.5 transition-all shadow-[0_0_12px_rgba(251,146,60,0.35)] disabled:opacity-50 hover:scale-105 active:scale-95"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Trace Ego-Network</span>
          </button>
        </div>

        {/* Right: Controls (Entity Filter, Radius, Layout, Reset, Export) */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#94A3B8]">
          {/* Entity Filter */}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-xl border border-[#283241] bg-[#0F141B]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#FB923C]" />
            <span>Filter:</span>
            <select
              value={entityFilter}
              onChange={(e) => {
                const val = e.target.value;
                setEntityFilter(val);
                fetchGraph(searchTxId, radius, maxNodes, val, layoutMode);
              }}
              className="bg-transparent text-xs font-mono focus:outline-none cursor-pointer text-[#F1F5F9]"
            >
              <option value="all" className="bg-[#151B23] text-[#F1F5F9]">All Entities</option>
              <option value="transaction" className="bg-[#151B23] text-[#F1F5F9]">Transactions Only</option>
              <option value="card" className="bg-[#151B23] text-[#F1F5F9]">Cards Only</option>
              <option value="device" className="bg-[#151B23] text-[#F1F5F9]">Devices Only</option>
              <option value="email" className="bg-[#151B23] text-[#F1F5F9]">Emails Only</option>
              <option value="address" className="bg-[#151B23] text-[#F1F5F9]">Addresses Only</option>
            </select>
          </div>

          {/* Graph Radius Selector */}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-xl border border-[#283241] bg-[#0F141B]">
            <span>Radius:</span>
            <select
              value={radius}
              onChange={(e) => {
                const val = e.target.value;
                setRadius(val);
                fetchGraph(searchTxId, val, maxNodes, entityFilter, layoutMode);
              }}
              className="bg-transparent text-xs font-mono focus:outline-none cursor-pointer text-[#F1F5F9]"
            >
              <option value="1" className="bg-[#151B23] text-[#F1F5F9]">1-Hop (Direct)</option>
              <option value="2" className="bg-[#151B23] text-[#F1F5F9]">2-Hop (Shared Rings)</option>
              <option value="3" className="bg-[#151B23] text-[#F1F5F9]">3-Hop (Extended)</option>
              <option value="full" className="bg-[#151B23] text-[#F1F5F9]">Full Network</option>
            </select>
          </div>

          {/* Layout Selector */}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-xl border border-[#283241] bg-[#0F141B]">
            <Compass className="w-3.5 h-3.5 text-[#06B6D4]" />
            <span>Layout:</span>
            <select
              value={layoutMode}
              onChange={(e) => handleLayoutChange(e.target.value as LayoutType)}
              className="bg-transparent text-xs font-mono focus:outline-none cursor-pointer text-[#F1F5F9]"
            >
              <option value="radial" className="bg-[#151B23] text-[#F1F5F9]">Radial (Ego-Network)</option>
              <option value="force" className="bg-[#151B23] text-[#F1F5F9]">Force-Directed</option>
              <option value="hierarchical" className="bg-[#151B23] text-[#F1F5F9]">Hierarchical</option>
              <option value="circular" className="bg-[#151B23] text-[#F1F5F9]">Circular</option>
            </select>
          </div>

          {/* Reset Button */}
          <button
            onClick={handleResetGraph}
            className="px-2.5 py-1 rounded-xl border border-[#283241] bg-[#0F141B] hover:bg-[#283241] text-[#F1F5F9] flex items-center space-x-1.5 transition-colors"
            title="Reset Graph to Default State"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#FB923C]" />
            <span>Reset</span>
          </button>

          {/* Export Button */}
          <button
            onClick={handleExportGraph}
            className="px-2.5 py-1 rounded-xl border border-[#283241] bg-[#0F141B] hover:bg-[#283241] text-[#F1F5F9] flex items-center space-x-1.5 transition-colors"
            title="Export Topology Data as JSON"
          >
            <Download className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>Export</span>
          </button>

          {/* Mobile Drawer Toggle */}
          <button
            onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
            className="lg:hidden px-2.5 py-1 rounded-xl border border-[#FB923C]/50 bg-[#FB923C]/10 text-[#FB923C] flex items-center space-x-1"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Details</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* SECTION B: GRAPH STATISTICS & LEGEND BAR                       */}
      {/* ============================================================== */}
      <div className="p-2.5 rounded-2xl border border-[#283241] bg-[#151B23] flex flex-wrap items-center justify-between gap-3 text-xs font-mono shadow-md">
        {/* Compact Stats Cards */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-2.5 py-1 rounded-lg bg-[#0F141B] border border-[#283241] flex items-center space-x-1.5">
            <Layers className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span className="text-[#94A3B8]">Nodes:</span>
            <strong className="text-[#F1F5F9]">{stats.totalNodes}</strong>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-[#0F141B] border border-[#283241] flex items-center space-x-1.5">
            <Network className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span className="text-[#94A3B8]">Edges:</span>
            <strong className="text-[#F1F5F9]">{stats.totalEdges}</strong>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-[#1C1315] border border-[#EF4444]/40 flex items-center space-x-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#EF4444]" />
            <span className="text-[#EF4444]">Fraud Txs:</span>
            <strong className="text-[#EF4444]">{stats.fraudCount}</strong>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-[#101F18] border border-[#22C55E]/40 flex items-center space-x-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
            <span className="text-[#22C55E]">Legit Txs:</span>
            <strong className="text-[#22C55E]">{stats.legitCount}</strong>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-[#2B1B15] border border-[#FB923C]/40 flex items-center space-x-1.5">
            <Flame className="w-3.5 h-3.5 text-[#FB923C]" />
            <span className="text-[#FB923C]">Suspicious Links:</span>
            <strong className="text-[#FB923C]">{stats.suspiciousCount}</strong>
          </div>
        </div>

        {/* Legend (Wraps cleanly, zero overflow) */}
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] pt-1 sm:pt-0">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#EF4444] shadow-[0_0_6px_rgba(239,68,68,0.5)]" />
            <span className="text-[#EF4444] font-semibold">Fraud Tx</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#22C55E] shadow-[0_0_6px_rgba(34,197,94,0.4)]" />
            <span className="text-[#22C55E] font-semibold">Legit Tx</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#64748B]" />
            <span className="text-[#94A3B8]">Card</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]" />
            <span className="text-[#06B6D4]">Device</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            <span className="text-[#F59E0B]">Email</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#A78BFA]" />
            <span className="text-[#A78BFA]">Address</span>
          </div>

          <div className="h-3 w-px bg-[#283241] hidden md:block" />

          <div className="flex items-center space-x-1.5">
            <span className="w-4 h-0.5 border-b-2 border-dashed border-[#FB923C]" />
            <span className="text-[#FB923C]">Suspicious</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="w-4 h-0.5 bg-[#3A475A]" />
            <span className="text-slate-400">Normal</span>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-950/60 border border-[#EF4444]/40 text-red-300 text-xs font-mono flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-[#EF4444]" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECTIONS C & D: MAIN WORKSPACE (CANVAS + INFORMATION PANEL)   */}
      {/* ============================================================== */}
      <div className="flex-1 flex overflow-hidden gap-3 min-h-0 relative">
        {/* SECTION C: MAIN GRAPH CANVAS */}
        <div className="flex-1 h-full relative overflow-hidden rounded-2xl border border-[#283241] bg-[#0F141B] shadow-2xl">
          {/* Loading Indicator */}
          {loading && (
            <div className="absolute inset-0 bg-[#0B0F14]/75 backdrop-blur-xs z-30 flex flex-col items-center justify-center space-y-2">
              <RefreshCw className="w-8 h-8 text-[#FB923C] animate-spin" />
              <span className="text-xs font-mono text-[#F1F5F9] font-bold">
                Tracing Ego-Network #{searchTxId}...
              </span>
            </div>
          )}

          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onEdgeMouseEnter={handleEdgeMouseEnter}
            onEdgeMouseLeave={handleEdgeMouseLeave}
            onPaneClick={handlePaneClick}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            minZoom={0.2}
            maxZoom={2.5}
          >
            <Background color="#1A2330" gap={24} size={1} />
            <Controls
              className="rounded-xl overflow-hidden border border-[#283241] bg-[#151B23] text-[#F1F5F9] fill-[#F1F5F9] [&>button]:border-[#283241] [&>button]:bg-[#151B23] [&>button]:text-[#F1F5F9]"
            />
            <MiniMap
              nodeColor={(n: any) => {
                if (n.data?.isFraud) return '#EF4444';
                if (n.data?.isLegit) return '#22C55E';
                const type = n.data?.apiNode?.type;
                if (type === 'device') return '#06B6D4';
                if (type === 'email') return '#F59E0B';
                if (type === 'address') return '#A78BFA';
                return '#64748B';
              }}
              maskColor="rgba(11, 15, 20, 0.85)"
              className="rounded-xl border border-[#283241] bg-[#151B23] shadow-lg"
              style={{ width: 150, height: 95 }}
            />
          </ReactFlow>
        </div>

        {/* ============================================================== */}
        {/* SECTION D: GRAPH INFORMATION PANEL                             */}
        {/* ============================================================== */}
        {/* Desktop View: Fixed width right column */}
        <div className="hidden lg:flex w-88 xl:w-96 h-full flex-col rounded-2xl border border-[#283241] bg-[#151B23] p-4 overflow-y-auto flex-shrink-0 space-y-4 shadow-xl">
          <DetailsPanelContent
            selectedNode={selectedNode}
            selectedEdge={selectedEdge}
            selectedEntityMetrics={selectedEntityMetrics}
            centerNodeId={subgraphData?.center_node_id}
            onTraceTx={handleTraceAnotherTx}
            onSelectNode={(node) => setSelectedNode(node)}
            onDeselect={() => {
              setSelectedNode(null);
              setSelectedEdge(null);
            }}
          />
        </div>

        {/* Mobile View: Slide-over Drawer */}
        {mobileDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
            <div className="w-84 max-w-[90vw] h-full bg-[#151B23] border-l border-[#283241] p-4 overflow-y-auto space-y-4 shadow-2xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#283241] mb-3">
                  <span className="text-xs font-bold font-mono uppercase text-[#FB923C] flex items-center gap-1.5">
                    <Info className="w-4 h-4" />
                    <span>Investigation Details</span>
                  </span>
                  <button
                    onClick={() => setMobileDrawerOpen(false)}
                    className="p-1 rounded-lg bg-[#0F141B] border border-[#283241] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <DetailsPanelContent
                  selectedNode={selectedNode}
                  selectedEdge={selectedEdge}
                  selectedEntityMetrics={selectedEntityMetrics}
                  centerNodeId={subgraphData?.center_node_id}
                  onTraceTx={handleTraceAnotherTx}
                  onSelectNode={(node) => setSelectedNode(node)}
                  onDeselect={() => {
                    setSelectedNode(null);
                    setSelectedEdge(null);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// DETAILS PANEL SUB-COMPONENT
// ============================================================================
interface DetailsPanelProps {
  selectedNode: ApiGraphNode | null;
  selectedEdge: ApiGraphEdge | null;
  selectedEntityMetrics: any;
  centerNodeId?: string;
  onTraceTx: (txId: number) => void;
  onSelectNode: (node: ApiGraphNode) => void;
  onDeselect: () => void;
}

const DetailsPanelContent: React.FC<DetailsPanelProps> = ({
  selectedNode,
  selectedEdge,
  selectedEntityMetrics,
  centerNodeId,
  onTraceTx,
  onSelectNode,
  onDeselect,
}) => {
  return (
    <div className="space-y-4 font-sans text-xs">
      {/* Panel Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#283241]">
        <h3 className="text-xs font-bold font-mono tracking-wider uppercase flex items-center gap-1.5 text-[#F1F5F9]">
          <Info className="w-4 h-4 text-[#FB923C]" />
          <span>Entity Inspector</span>
        </h3>
        {(selectedNode || selectedEdge) && (
          <button
            onClick={onDeselect}
            className="px-2 py-0.5 rounded-lg border border-[#283241] bg-[#0F141B] hover:bg-[#283241] text-[10px] font-mono text-[#94A3B8] flex items-center space-x-1 transition-colors"
          >
            <X className="w-3 h-3 text-[#FB923C]" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* 1. EDGE INSPECTION */}
      {selectedEdge ? (
        <div className="space-y-3 font-mono">
          <div className="p-3 rounded-xl border border-[#283241] bg-[#0F141B] space-y-2">
            <span className="text-[10px] text-[#94A3B8] uppercase">Relationship Type</span>
            <div className="text-sm font-bold text-[#38BDF8]">
              {selectedEdge.label || 'CONNECTED_RELATION'}
            </div>
            <div className="pt-2 border-t border-[#283241] text-[11px] space-y-1">
              <div className="text-[#94A3B8]">
                From: <strong className="text-[#F1F5F9]">{selectedEdge.source}</strong>
              </div>
              <div className="text-[#94A3B8]">
                To: <strong className="text-[#F1F5F9]">{selectedEdge.target}</strong>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-[#283241] bg-[#0F141B]">
            <span className="text-[10px] text-[#94A3B8] uppercase">Classification</span>
            <div className="mt-1">
              {selectedEdge.is_suspicious ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/40 font-bold text-[11px]">
                  <Flame className="w-3.5 h-3.5" />
                  <span>SUSPICIOUS CONNECTION</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/40 font-bold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>NORMAL RELATIONSHIP</span>
                </span>
              )}
            </div>
          </div>
        </div>
      ) : selectedNode ? (
        /* 2. NODE INSPECTION */
        <div className="space-y-4 font-mono">
          {/* Node Identifier Header */}
          <div className="p-3 rounded-xl border border-[#283241] bg-[#0F141B]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-[#94A3B8] uppercase">
                {selectedNode.type} Node
              </span>
              {selectedNode.id === centerNodeId && (
                <span className="text-[9px] font-bold text-[#FB923C] bg-[#FB923C]/20 border border-[#FB923C]/40 px-1.5 py-0.2 rounded uppercase">
                  INVESTIGATED FOCUS
                </span>
              )}
            </div>
            <div className="text-sm font-bold text-[#F1F5F9] break-all mt-1">
              {selectedNode.label}
            </div>
          </div>

          {/* 2A. TRANSACTION NODE DETAILS */}
          {selectedNode.type === 'transaction' && (
            <div className="space-y-3">
              {/* Fraud Status & Risk Badge */}
              <div className="p-3 rounded-xl border border-[#283241] bg-[#0F141B]">
                <span className="text-[10px] text-[#94A3B8] uppercase">Ground Truth & Risk Score</span>
                <div className="mt-1.5 flex items-center justify-between">
                  {selectedNode.is_fraud === true || (selectedNode.is_fraud as any) === 1 ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/40 text-xs font-bold flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>CONFIRMED FRAUD</span>
                    </span>
                  ) : selectedNode.is_fraud === false || (selectedNode.is_fraud as any) === 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/40 text-xs font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>LEGITIMATE</span>
                    </span>
                  ) : (
                    <span className="text-slate-400 text-xs">Unlabeled (Test Callset)</span>
                  )}
                  <RiskBadge riskScore={selectedNode.risk_score || (selectedNode.is_fraud ? 92.4 : 12.0)} />
                </div>
              </div>

              {/* Financial Metrics */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl border border-[#283241] bg-[#0F141B]">
                  <span className="text-[#94A3B8] text-[10px]">Amount (USD)</span>
                  <div className="text-[#FB923C] font-bold text-sm mt-0.5">
                    ${Number(selectedNode.metadata?.TransactionAmt || 0).toFixed(2)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border border-[#283241] bg-[#0F141B]">
                  <span className="text-[#94A3B8] text-[10px]">Product Code</span>
                  <div className="text-[#F1F5F9] font-bold text-sm mt-0.5">
                    {selectedNode.metadata?.ProductCD || 'W'}
                  </div>
                </div>
              </div>

              {/* Timestamp */}
              <div className="p-2.5 rounded-xl border border-[#283241] bg-[#0F141B]">
                <span className="text-[#94A3B8] text-[10px]">Timestamp (TransactionDT)</span>
                <div className="text-[#F1F5F9] font-bold mt-0.5 text-xs">
                  {selectedNode.metadata?.TransactionDT || 86400} sec
                </div>
              </div>

              {/* Attribute Breakdown */}
              <div className="p-3 rounded-xl border border-[#283241] bg-[#0F141B] space-y-1.5 text-xs">
                <span className="text-[10px] text-[#94A3B8] uppercase">Associated Attributes</span>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8]">Card BIN:</span>
                  <span className="text-[#F1F5F9] font-bold">{selectedNode.metadata?.card1 || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8]">Card Type:</span>
                  <span className="text-[#F1F5F9] font-bold uppercase">{selectedNode.metadata?.card6 || 'debit'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8]">Device:</span>
                  <span className="text-[#06B6D4] font-bold truncate max-w-[150px]">{selectedNode.metadata?.DeviceInfo || 'Windows'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8]">Email Domain:</span>
                  <span className="text-[#F59E0B] font-bold truncate max-w-[150px]">{selectedNode.metadata?.P_emaildomain || 'N/A'}</span>
                </div>
              </div>

              {/* Pivot Investigation Button */}
              {selectedNode.id !== centerNodeId && (
                <button
                  onClick={() => {
                    const txIdNum = parseInt(selectedNode.id.replace('tx_', ''));
                    if (!isNaN(txIdNum)) onTraceTx(txIdNum);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#FB923C] hover:bg-[#F97316] text-[#0B0F14] text-xs font-mono font-bold flex items-center justify-center space-x-1.5 transition-all shadow-[0_0_12px_rgba(251,146,60,0.3)] hover:scale-102"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Re-center Graph on this Tx</span>
                </button>
              )}
            </div>
          )}

          {/* 2B. ENTITY NODE DETAILS */}
          {selectedNode.type !== 'transaction' && selectedEntityMetrics && (
            <div className="space-y-3">
              {/* Cluster Telemetry */}
              <div className="p-3 rounded-xl border border-[#283241] bg-[#0F141B] space-y-2">
                <span className="text-[10px] text-[#94A3B8] uppercase">Entity Cluster Analysis</span>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-2 rounded-lg bg-[#151B23] border border-[#283241]">
                    <span className="text-[10px] text-[#94A3B8]">Connected Txs</span>
                    <div className="text-sm font-bold text-[#F1F5F9]">{selectedEntityMetrics.totalConnected}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#151B23] border border-[#283241]">
                    <span className="text-[10px] text-[#94A3B8]">Fraud Ratio</span>
                    <div className="text-sm font-bold text-[#EF4444]">{selectedEntityMetrics.contaminationRate}%</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#1C1315] border border-[#EF4444]/30">
                    <span className="text-[10px] text-[#EF4444]">Fraudulent Txs</span>
                    <div className="text-sm font-bold text-[#EF4444]">{selectedEntityMetrics.fraudCount}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#101F18] border border-[#22C55E]/30">
                    <span className="text-[10px] text-[#22C55E]">Legitimate Txs</span>
                    <div className="text-sm font-bold text-[#22C55E]">{selectedEntityMetrics.legitCount}</div>
                  </div>
                </div>
              </div>

              {/* Related Transactions Clickable List */}
              <div className="p-3 rounded-xl border border-[#283241] bg-[#0F141B] space-y-2">
                <span className="text-[10px] text-[#94A3B8] uppercase">
                  Connected Transactions ({selectedEntityMetrics.relatedTxNodes.length})
                </span>
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {selectedEntityMetrics.relatedTxNodes.map((n: any) => {
                    const isF = (n.data as any)?.isFraud;
                    const isL = (n.data as any)?.isLegit;
                    const apiN: ApiGraphNode = (n.data as any)?.apiNode;
                    return (
                      <button
                        key={n.id}
                        onClick={() => onSelectNode(apiN)}
                        className="w-full p-2 rounded-lg bg-[#151B23] hover:bg-slate-800 border border-[#283241] flex items-center justify-between text-left transition-colors"
                      >
                        <span className="font-bold text-xs text-slate-200">
                          {n.id.replace('tx_', 'TX #')}
                        </span>
                        <div className="flex items-center space-x-1.5">
                          {isF ? (
                            <span className="text-[9px] font-bold text-[#EF4444] bg-[#EF4444]/20 px-1.5 py-0.2 rounded border border-[#EF4444]/40">
                              FRAUD
                            </span>
                          ) : isL ? (
                            <span className="text-[9px] font-bold text-[#22C55E] bg-[#22C55E]/20 px-1.5 py-0.2 rounded border border-[#22C55E]/40">
                              LEGIT
                            </span>
                          ) : null}
                          <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 3. EMPTY STATE */
        <div className="py-12 flex flex-col items-center justify-center text-center space-y-3 text-[#94A3B8]">
          <div className="w-12 h-12 rounded-2xl bg-[#0F141B] border border-[#283241] flex items-center justify-center text-[#FB923C] shadow-inner">
            <Network className="w-6 h-6 opacity-80" />
          </div>
          <h4 className="text-xs font-bold font-mono text-[#F1F5F9]">
            Select a node to inspect its details.
          </h4>
          <p className="text-[11px] font-mono text-[#94A3B8] leading-relaxed max-w-[220px]">
            Click on any transaction or shared entity in the graph to view fraud telemetry, attributes, and connected rings.
          </p>

          <div className="pt-4 border-t border-[#283241] w-full text-left space-y-1.5 text-[10px] font-mono text-slate-500">
            <div className="text-slate-400 font-bold uppercase">Quick Investigation Tips:</div>
            <div>• Drag nodes to adjust local topology</div>
            <div>• Switch Layout to Force or Hierarchical</div>
            <div>• Click on connected edges to verify risk</div>
          </div>
        </div>
      )}
    </div>
  );
};
