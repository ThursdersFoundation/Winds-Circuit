export type PcbLayer = 'top_copper' | 'bottom_copper' | 'silkscreen';

export interface PcbPad {
  id: string;
  label: string;
  dx: number;
  dy: number;
  net: string;
}

export interface PcbComponent {
  id: string;
  designator: string;
  footprint: string;
  x: number; // mm
  y: number; // mm
  width: number; // mm
  height: number; // mm
  rotation: 0 | 90 | 180 | 270;
  layer: 'top_copper' | 'bottom_copper';
  pads: PcbPad[];
}

export interface PcbTrace {
  id: string;
  net: string;
  layer: 'top_copper' | 'bottom_copper';
  widthMm: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PcbVia {
  id: string;
  net: string;
  x: number;
  y: number;
  drillMm: number;
}

export interface PcbBoard {
  widthMm: number;
  heightMm: number;
  minClearanceMm: number;
  components: PcbComponent[];
  traces: PcbTrace[];
  vias: PcbVia[];
}

export interface PcbRuleViolation {
  id: string;
  rule: 'DRC_BOUNDARY' | 'DRC_OVERLAP' | 'DRC_CLEARANCE' | 'ERC_UNROUTED_NET';
  severity: 'ERROR' | 'WARNING';
  message: string;
  x?: number;
  y?: number;
}

export interface PcbCheckReport {
  passed: boolean;
  errorCount: number;
  warningCount: number;
  violations: PcbRuleViolation[];
  netCount: number;
  routedNetCount: number;
}

export function snapToGrid(value: number, gridMm = 2.54): number {
  return Number((Math.round(value / gridMm) * gridMm).toFixed(2));
}

export function getAbsolutePadPosition(comp: PcbComponent, pad: PcbPad): { x: number; y: number } {
  const rad = (comp.rotation * Math.PI) / 180;
  const rx = pad.dx * Math.cos(rad) - pad.dy * Math.sin(rad);
  const ry = pad.dx * Math.sin(rad) + pad.dy * Math.cos(rad);
  return {
    x: Number((comp.x + rx).toFixed(2)),
    y: Number((comp.y + ry).toFixed(2)),
  };
}

function pointToSegmentDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function segmentsDistance(a: PcbTrace, b: PcbTrace): number {
  const d1 = pointToSegmentDistance(a.x1, a.y1, b.x1, b.y1, b.x2, b.y2);
  const d2 = pointToSegmentDistance(a.x2, a.y2, b.x1, b.y1, b.x2, b.y2);
  const d3 = pointToSegmentDistance(b.x1, b.y1, a.x1, a.y1, a.x2, a.y2);
  const d4 = pointToSegmentDistance(b.x2, b.y2, a.x1, a.y1, a.x2, a.y2);
  return Math.min(d1, d2, d3, d4);
}

export function runPcbDrcErc(board: PcbBoard): PcbCheckReport {
  const violations: PcbRuleViolation[] = [];

  // 1. Boundary checks
  for (const comp of board.components) {
    const halfW = (comp.rotation === 90 || comp.rotation === 270 ? comp.height : comp.width) / 2;
    const halfH = (comp.rotation === 90 || comp.rotation === 270 ? comp.width : comp.height) / 2;
    if (
      comp.x - halfW < 0 ||
      comp.y - halfH < 0 ||
      comp.x + halfW > board.widthMm ||
      comp.y + halfH > board.heightMm
    ) {
      violations.push({
        id: `bnd-${comp.id}`,
        rule: 'DRC_BOUNDARY',
        severity: 'ERROR',
        message: `${comp.designator} (${comp.footprint}) extends outside board outline (${board.widthMm}x${board.heightMm} mm).`,
        x: comp.x,
        y: comp.y,
      });
    }
  }

  // 2. Courtyard overlap checks (same layer)
  for (let i = 0; i < board.components.length; i++) {
    for (let j = i + 1; j < board.components.length; j++) {
      const a = board.components[i];
      const b = board.components[j];
      if (a.layer !== b.layer) continue;

      const aw = a.rotation === 90 || a.rotation === 270 ? a.height : a.width;
      const ah = a.rotation === 90 || a.rotation === 270 ? a.width : a.height;
      const bw = b.rotation === 90 || b.rotation === 270 ? b.height : b.width;
      const bh = b.rotation === 90 || b.rotation === 270 ? b.width : b.height;

      const overlapX = Math.abs(a.x - b.x) < (aw + bw) / 2 + board.minClearanceMm;
      const overlapY = Math.abs(a.y - b.y) < (ah + bh) / 2 + board.minClearanceMm;
      if (overlapX && overlapY) {
        violations.push({
          id: `ovl-${a.id}-${b.id}`,
          rule: 'DRC_OVERLAP',
          severity: 'ERROR',
          message: `Courtyard clearance violation between ${a.designator} and ${b.designator} on ${a.layer}.`,
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
        });
      }
    }
  }

  // 3. Trace-to-trace clearance checks on same layer for different nets
  for (let i = 0; i < board.traces.length; i++) {
    for (let j = i + 1; j < board.traces.length; j++) {
      const t1 = board.traces[i];
      const t2 = board.traces[j];
      if (t1.layer !== t2.layer || t1.net === t2.net) continue;
      const edgeDist = segmentsDistance(t1, t2) - (t1.widthMm + t2.widthMm) / 2;
      if (edgeDist < board.minClearanceMm) {
        violations.push({
          id: `clr-${t1.id}-${t2.id}`,
          rule: 'DRC_CLEARANCE',
          severity: 'ERROR',
          message: `Copper trace clearance (${edgeDist.toFixed(2)} mm) below ${board.minClearanceMm} mm minimum between nets ${t1.net} and ${t2.net}.`,
          x: t1.x1,
          y: t1.y1,
        });
      }
    }
  }

  // 4. ERC Net connectivity check (pads sharing a named net must be connected via traces)
  const netPads = new Map<string, Array<{ x: number; y: number; layer: string }>>();
  for (const comp of board.components) {
    for (const pad of comp.pads) {
      if (!pad.net || pad.net === 'NC') continue;
      const pos = getAbsolutePadPosition(comp, pad);
      const list = netPads.get(pad.net) ?? [];
      list.push({ x: pos.x, y: pos.y, layer: comp.layer });
      netPads.set(pad.net, list);
    }
  }

  let routedNetCount = 0;
  for (const [net, pads] of netPads.entries()) {
    if (pads.length <= 1) {
      routedNetCount++;
      continue;
    }
    const netTraces = board.traces.filter((t) => t.net === net);
    if (netTraces.length === 0) {
      violations.push({
        id: `erc-${net}`,
        rule: 'ERC_UNROUTED_NET',
        severity: 'WARNING',
        message: `Net "${net}" has ${pads.length} pads with 0 copper traces routed.`,
        x: pads[0].x,
        y: pads[0].y,
      });
    } else {
      // Check if every pad touches at least one trace endpoint on its net (within 1.5mm tolerance)
      const allPadsConnected = pads.every((pad) =>
        netTraces.some(
          (tr) =>
            pointToSegmentDistance(pad.x, pad.y, tr.x1, tr.y1, tr.x2, tr.y2) <= 1.5,
        ),
      );
      if (allPadsConnected) {
        routedNetCount++;
      } else {
        violations.push({
          id: `erc-part-${net}`,
          rule: 'ERC_UNROUTED_NET',
          severity: 'WARNING',
          message: `Net "${net}" is partially routed; one or more pads remain unlinked.`,
          x: pads[0].x,
          y: pads[0].y,
        });
      }
    }
  }

  const errorCount = violations.filter((v) => v.severity === 'ERROR').length;
  const warningCount = violations.filter((v) => v.severity === 'WARNING').length;

  return {
    passed: errorCount === 0,
    errorCount,
    warningCount,
    violations,
    netCount: netPads.size,
    routedNetCount,
  };
}
