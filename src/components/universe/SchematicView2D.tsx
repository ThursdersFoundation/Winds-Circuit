import type { UniverseSimulationResult } from '../../engines/universeGraph';

interface SchematicView2DProps {
  simResult: UniverseSimulationResult;
  selectedInstanceId: string | null;
  onSelectComponent: (instanceId: string) => void;
}

export function SchematicView2D({
  simResult,
  selectedInstanceId,
  onSelectComponent,
}: SchematicView2DProps) {
  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 overflow-auto p-4 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 text-xs">
        <span className="font-semibold text-cyan-400">
          Synchronized 2D Electronic Schematic Mode
        </span>
        <span className="font-mono text-slate-400">
          {simResult.schematicSymbols.length} Symbols · {simResult.schematicWires.length} Nets · Mode: {simResult.analysis.mode}
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center min-h-[420px]">
        <svg
          viewBox="0 0 900 560"
          className="w-full max-w-[960px] h-auto border border-slate-800 rounded-xl bg-[#070B14]"
        >
          {/* Orthogonal grid */}
          <defs>
            <pattern id="schGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1e293b" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="900" height="560" fill="url(#schGrid)" />

          {/* Orthogonal Manhattan wires */}
          {simResult.schematicWires.map((w) => {
            const midX = Math.round((w.fromX + w.toX) / 2);
            const pathD = `M ${w.fromX} ${w.fromY} L ${midX} ${w.fromY} L ${midX} ${w.toY} L ${w.toX} ${w.toY}`;
            return (
              <g key={w.id}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={w.hex}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {w.label && (
                  <text
                    x={midX}
                    y={(w.fromY + w.toY) / 2 - 5}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#94a3b8"
                    fontFamily="monospace"
                  >
                    {w.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Component schematic blocks */}
          {simResult.schematicSymbols.map((sym) => {
            const isSel = sym.instanceId === selectedInstanceId;
            const left = sym.x - sym.width / 2;
            const top = sym.y - sym.height / 2;
            const glow = simResult.ledGlow[sym.instanceId] ?? 0;

            return (
              <g
                key={sym.instanceId}
                onClick={() => onSelectComponent(sym.instanceId)}
                className="cursor-pointer"
              >
                <rect
                  x={left}
                  y={top}
                  width={sym.width}
                  height={sym.height}
                  rx="6"
                  fill={isSel ? '#0f2544' : '#0f172a'}
                  stroke={isSel ? '#38bdf8' : glow > 0.2 ? '#22d3ee' : '#334155'}
                  strokeWidth={isSel ? 2.2 : 1.4}
                />
                <text
                  x={sym.x}
                  y={top + 14}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="#f8fafc"
                >
                  {sym.label}
                </text>
                <text
                  x={sym.x}
                  y={top + sym.height - 6}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#38bdf8"
                  fontFamily="monospace"
                >
                  {sym.valueLabel}
                </text>

                {sym.pins.map((pin) => {
                  const isLeft = pin.x < sym.x;
                  return (
                    <g key={pin.pinId}>
                      <circle cx={pin.x} cy={pin.y} r="3.5" fill="#f59e0b" />
                      <text
                        x={isLeft ? pin.x + 7 : pin.x - 7}
                        y={pin.y + 3}
                        textAnchor={isLeft ? 'start' : 'end'}
                        fontSize="8.5"
                        fill="#cbd5e1"
                        fontFamily="monospace"
                      >
                        {pin.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
