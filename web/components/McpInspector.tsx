"use client";

import { MCP_SIMULATION_LABEL, type SwiggyMcpLogEntry } from "@/lib/swiggyMcpMock";

export function McpLogList({ logs }: { logs: SwiggyMcpLogEntry[] }) {
  if (logs.length === 0) {
    return (
      <p className="text-xs text-zinc-300">
        No MCP calls yet. Trigger any step action to inspect simulated Food MCP payloads.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {logs.map((entry) => (
        <div
          key={entry.id}
          className="rounded-lg border border-zinc-800 bg-zinc-900 p-2.5 text-xs"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-mono font-semibold text-[#FDBA74] truncate">
                {entry.toolName}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase ${
                  entry.status === "pending"
                    ? "bg-amber-950 text-amber-200 border border-amber-700"
                    : entry.status === "success"
                      ? "bg-emerald-950 text-emerald-200 border border-emerald-700"
                      : "bg-red-950 text-red-200 border border-red-700"
                }`}
              >
                {entry.status}
              </span>
            </div>
            <span className="font-mono text-xs text-zinc-300 shrink-0">
              {entry.status === "pending" ? "..." : `${entry.durationMs}ms`}
            </span>
          </div>
          <div className="space-y-1.5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Request
              </div>
              <pre className="mt-0.5 overflow-x-auto rounded bg-zinc-950 p-2 font-mono text-xs text-zinc-200">
                {JSON.stringify(entry.requestPayload, null, 2)}
              </pre>
            </div>
            {entry.responsePayload !== null && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Response
                </div>
                <pre className="mt-0.5 overflow-x-auto rounded bg-zinc-950 p-2 font-mono text-xs text-emerald-300">
                  {JSON.stringify(entry.responsePayload, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

interface MobileMcpInspectorProps {
  logs: SwiggyMcpLogEntry[];
  open: boolean;
  onToggle: () => void;
}

export function MobileMcpInspector({ logs, open, onToggle }: MobileMcpInspectorProps) {
  return (
    <aside className="lg:hidden sticky bottom-0 z-20 border-t border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between px-4 py-1.5">
        <button
          type="button"
          onClick={onToggle}
          className="min-h-[44px] flex items-center gap-2 text-left cursor-pointer"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#FC8019]" />
          <span className="text-xs font-semibold">Swiggy MCP Inspector</span>
          <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-mono text-orange-200">
            {logs.length}
          </span>
        </button>
        <button
          type="button"
          onClick={onToggle}
          className="min-h-[44px] min-w-[44px] rounded-lg bg-zinc-800 px-3 text-xs font-semibold cursor-pointer"
        >
          {open ? "Hide" : "Inspect"}
        </button>
      </div>
      {open && (
        <div className="max-h-64 overflow-y-auto border-t border-zinc-800 px-4 py-3">
          <McpLogList logs={logs} />
        </div>
      )}
    </aside>
  );
}

interface DesktopMcpPanelProps {
  logs: SwiggyMcpLogEntry[];
  onClear: () => void;
}

export function DesktopMcpPanel({ logs, onClear }: DesktopMcpPanelProps) {
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FC8019]" />
            <span className="text-xs font-semibold">Swiggy MCP Inspector</span>
            <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-mono text-orange-200">
              {logs.length}
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">{MCP_SIMULATION_LABEL}</p>
        </div>
        {logs.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-[44px] min-w-[44px] text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
      <div className="max-h-[32rem] overflow-y-auto px-4 py-3">
        <McpLogList logs={logs} />
      </div>
    </section>
  );
}
