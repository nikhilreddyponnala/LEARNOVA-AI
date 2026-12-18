import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  useReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ChevronDown, ChevronRight, Download, Maximize2, Volume2, ZoomIn, ZoomOut } from 'lucide-react';
import type { MindMapNodeItem, StudyPack } from '../types/learnova';

interface MindMapViewProps {
  pack: StudyPack;
  onSpeak: (text: string, label: string) => void;
}

const BRANCH_PALETTES = [
  { bg: 'rgba(59, 130, 246, 0.22)', border: '#60A5FA', text: '#DBEAFE' },
  { bg: 'rgba(139, 92, 246, 0.22)', border: '#A78BFA', text: '#EDE9FE' },
  { bg: 'rgba(16, 185, 129, 0.22)', border: '#34D399', text: '#D1FAE5' },
  { bg: 'rgba(245, 158, 11, 0.22)', border: '#FBBF24', text: '#FEF3C7' },
];

function buildLayout(
  items: MindMapNodeItem[],
  collapsedIds: Set<string>
): { nodes: Node[]; edges: Edge[] } {
  const root = items.find((n) => n.category === 'root') || items[0];
  if (!root) return { nodes: [], edges: [] };

  const childrenMap = new Map<string, MindMapNodeItem[]>();
  for (const item of items) {
    if (item.id === root.id) continue;
    const pid = item.parentId || root.id;
    const list = childrenMap.get(pid) || [];
    list.push(item);
    childrenMap.set(pid, list);
  }

  const nodes: Node[] = [];
  const edges: Edge[] = [];

  nodes.push({
    id: root.id,
    position: { x: 0, y: 0 },
    data: {
      label: root.label,
      item: root,
      hasChildren: (childrenMap.get(root.id)?.length || 0) > 0,
    },
    style: {
      background: '#4778E8',
      color: '#FFFFFF',
      border: '2px solid #93C5FD',
      borderRadius: 16,
      padding: '12px 18px',
      fontWeight: 700,
      fontSize: 14,
      width: 210,
      textAlign: 'center' as const,
      boxShadow: '0 8px 24px rgba(71,120,232,0.35)',
    },
  });

  const branches = childrenMap.get(root.id) || [];
  const angleStep = branches.length > 0 ? (2 * Math.PI) / branches.length : 0;

  branches.forEach((branch, bIdx) => {
    const palette = BRANCH_PALETTES[bIdx % BRANCH_PALETTES.length];
    const angle = bIdx * angleStep - Math.PI / 2;
    const bx = Math.round(Math.cos(angle) * 290);
    const by = Math.round(Math.sin(angle) * 230);
    const branchChildren = childrenMap.get(branch.id) || [];
    const isCollapsed = collapsedIds.has(branch.id);

    nodes.push({
      id: branch.id,
      position: { x: bx, y: by },
      data: {
        label: `${branch.label}${branchChildren.length > 0 ? (isCollapsed ? ' (+)' : '') : ''}`,
        item: branch,
        hasChildren: branchChildren.length > 0,
      },
      style: {
        background: palette.bg,
        color: palette.text,
        border: `1.5px solid ${palette.border}`,
        borderRadius: 14,
        padding: '10px 14px',
        fontWeight: 600,
        fontSize: 13,
        width: 190,
        textAlign: 'center' as const,
        backdropFilter: 'blur(12px)',
      },
    });

    edges.push({
      id: `e-${root.id}-${branch.id}`,
      source: root.id,
      target: branch.id,
      animated: false,
      style: { stroke: palette.border, strokeWidth: 2 },
    });

    if (!isCollapsed) {
      branchChildren.forEach((child, cIdx) => {
        const spread = (cIdx - (branchChildren.length - 1) / 2) * 0.48;
        const childAngle = angle + spread;
        const cx = Math.round(Math.cos(childAngle) * 540);
        const cy = Math.round(Math.sin(childAngle) * 430);

        nodes.push({
          id: child.id,
          position: { x: cx, y: cy },
          data: {
            label: child.label,
            item: child,
            hasChildren: (childrenMap.get(child.id)?.length || 0) > 0,
          },
          style: {
            background: 'rgba(15, 21, 34, 0.88)',
            color: '#E2E8F0',
            border: `1px solid ${palette.border}`,
            borderRadius: 12,
            padding: '8px 12px',
            fontWeight: 500,
            fontSize: 12,
            width: 175,
            textAlign: 'center' as const,
            backdropFilter: 'blur(10px)',
          },
        });

        edges.push({
          id: `e-${branch.id}-${child.id}`,
          source: branch.id,
          target: child.id,
          style: { stroke: palette.border, strokeWidth: 1.5, strokeDasharray: '4 2' },
        });
      });
    }
  });

  return { nodes, edges };
}

function MindMapCanvas({ pack, onSpeak }: MindMapViewProps) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [selectedItem, setSelectedItem] = useState<MindMapNodeItem | null>(
    pack.mindMap.nodes[0] || null
  );

  const layout = useMemo(
    () => buildLayout(pack.mindMap.nodes || [], collapsedIds),
    [pack.mindMap.nodes, collapsedIds]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(layout.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layout.edges);

  useEffect(() => {
    setNodes(layout.nodes);
    setEdges(layout.edges);
  }, [layout, setNodes, setEdges]);

  useEffect(() => {
    setSelectedItem(pack.mindMap.nodes[0] || null);
    setCollapsedIds(new Set());
    setTimeout(() => fitView({ padding: 0.2 }), 80);
  }, [pack.id, pack.mindMap.nodes, fitView]);

  const handleNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const item = (node.data as { item?: MindMapNodeItem })?.item;
    if (item) {
      setSelectedItem(item);
    }
  }, []);

  const toggleCollapse = (nodeId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(pack.mindMap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-mindmap.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* Header Toolbar */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            {pack.mindMap.centralTopic || pack.topic} — Mind Map
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Drag nodes to rearrange, scroll or use buttons to zoom, and click any node to inspect and listen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => zoomIn()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-slate-100 hover:bg-white/10"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            Zoom In
          </button>
          <button
            type="button"
            onClick={() => zoomOut()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-slate-100 hover:bg-white/10"
          >
            <ZoomOut className="w-3.5 h-3.5" />
            Zoom Out
          </button>
          <button
            type="button"
            onClick={() => fitView({ padding: 0.2 })}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-slate-100 hover:bg-white/10"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fit Screen
          </button>
          <button
            type="button"
            onClick={() =>
              onSpeak(
                `Mind map for ${pack.mindMap.centralTopic}. Branches cover: ${pack.mindMap.nodes
                  .filter((n) => n.category === 'branch')
                  .map((n) => `${n.label}: ${n.description}`)
                  .join('. ')}`,
                `Mind Map: ${pack.topic}`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-200 text-xs font-semibold hover:bg-violet-500/25"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Listen Overview
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
          >
            <Download className="w-3.5 h-3.5" />
            Export Map
          </button>
        </div>
      </div>

      {/* Main Split: Interactive React Flow Canvas + Node Concept Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 h-[540px] glass-card rounded-2xl overflow-hidden bg-[#070B14]/90">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            fitView
          >
            <Background color="rgba(255,255,255,0.08)" gap={20} />
            <Controls showInteractive={false} />
            <MiniMap
              pannable
              zoomable
              style={{ backgroundColor: '#0A0F1A', border: '1px solid rgba(255,255,255,0.1)' }}
              nodeColor="#4778E8"
              maskColor="rgba(5, 7, 12, 0.75)"
            />
          </ReactFlow>
        </div>

        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          {selectedItem ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-blue-300 capitalize">{selectedItem.category} Concept</p>
                <h2 className="text-xl font-bold text-white mt-1">{selectedItem.label}</h2>
              </div>

              <div className="p-4 rounded-xl glass-subcard text-sm text-slate-200 leading-relaxed">
                {selectedItem.description}
              </div>

              {selectedItem.example && (
                <div className="p-4 rounded-xl bg-violet-500/15 border border-violet-400/25 text-violet-100 text-xs sm:text-sm leading-relaxed">
                  <span className="font-bold text-violet-200 block mb-1">Example</span>
                  {selectedItem.example}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSpeak(
                      `${selectedItem.label}. ${selectedItem.description} ${
                        selectedItem.example ? `Example: ${selectedItem.example}` : ''
                      }`,
                      selectedItem.label
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4778E8] text-white text-xs font-semibold hover:bg-[#3A68D4]"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Listen to Concept
                </button>

                {selectedItem.category === 'branch' && (
                  <button
                    type="button"
                    onClick={() => toggleCollapse(selectedItem.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-100 hover:bg-white/10"
                  >
                    {collapsedIds.has(selectedItem.id) ? (
                      <>
                        <ChevronRight className="w-3.5 h-3.5" />
                        Expand Subtopics
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        Collapse Subtopics
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Click any node in the mind map to explore details.</p>
          )}

          <div className="pt-4 mt-6 border-t border-white/10">
            <p className="text-xs font-semibold text-slate-400 mb-2">Branch Quick Expand/Collapse</p>
            <div className="flex flex-wrap gap-1.5">
              {pack.mindMap.nodes
                .filter((n) => n.category === 'branch')
                .map((b) => {
                  const collapsed = collapsedIds.has(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => toggleCollapse(b.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        collapsed
                          ? 'bg-white/5 border-white/10 text-slate-400'
                          : 'bg-blue-500/15 border-blue-400/30 text-blue-200'
                      }`}
                    >
                      {b.label} {collapsed ? '(+)' : '(−)'}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MindMapView(props: MindMapViewProps) {
  return (
    <ReactFlowProvider>
      <MindMapCanvas {...props} />
    </ReactFlowProvider>
  );
}
