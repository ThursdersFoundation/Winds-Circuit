import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { COMPONENT_LIBRARY, type ElectronicComponentSpec } from '../data/catalog';
import { useWorkspace } from '../context/WorkspaceContext';

const CATEGORIES: Array<'All' | ElectronicComponentSpec['category']> = [
  'All',
  'Microcontrollers',
  'Passives',
  'Semiconductors',
  'Sensors',
  'Industrial PLC',
];

export function LibraryView() {
  const { setActiveNav } = useWorkspace();
  const [queryText, setQueryText] = useState('');
  const [category, setCategory] = useState<'All' | ElectronicComponentSpec['category']>('All');
  const [selected, setSelected] = useState<ElectronicComponentSpec>(COMPONENT_LIBRARY[0]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return COMPONENT_LIBRARY.filter((item) => {
      const matchCat = category === 'All' || item.category === category;
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.partNumber.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [queryText, category]);

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Component Library & Pinout Reference
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Parametric parts supported across Circuit, PCB, Arduino, IoT, and PLC simulation modules.
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search component library"
              placeholder="Search part number, MCU, sensor, passive..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322] text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-white dark:bg-[#1A2336] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No matching components found
              </p>
              <button
                type="button"
                onClick={() => {
                  setQueryText('');
                  setCategory('All');
                }}
                className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className={`w-full text-left rounded-xl border p-4 transition-colors ${
                  selected.id === item.id
                    ? 'border-blue-500 bg-blue-500/5 dark:bg-blue-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{item.category} · {item.packageType}</span>
                  <span className="font-mono">{item.partNumber}</span>
                </div>
                <p className="text-base font-semibold text-slate-900 dark:text-white mt-1">
                  {item.name}
                </p>
                <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400 mt-1">
                  {item.keySpec}
                </p>
              </button>
            ))
          )}
        </div>

        <aside className="lg:col-span-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-5 space-y-4 sticky top-20">
            <div className="space-y-1">
              <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                {selected.partNumber}
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {selected.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selected.category} · {selected.packageType} · {selected.voltageRating}
              </p>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selected.description}
            </p>

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pinout Map ({selected.pins.length} pins)
              </p>
              <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
                {selected.pins.map((pin) => (
                  <div
                    key={pin}
                    className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 truncate"
                  >
                    {pin}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Open in compatible simulation studio:
              </p>
              <div className="flex flex-wrap gap-2">
                {selected.supportedModules.map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => setActiveNav(mod)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 uppercase"
                  >
                    {mod}
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
