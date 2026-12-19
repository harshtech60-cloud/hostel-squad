"use client";

import { useState } from "react";
import {
  MCP_SIMULATION_LABEL,
  type SwiggyFoodMcpToolName,
  type SwiggyMcpLogEntry,
} from "@/lib/swiggyMcpMock";

const ALL_TOOL_FILTERS: readonly ("ALL" | SwiggyFoodMcpToolName)[] = [
  "ALL",
  "search_restaurants",
  "search_menu",
  "get_addresses",
  "get_food_cart",
  "update_food_cart",
  "fetch_food_coupons",
  "apply_food_coupon",
  "place_food_order",
  "check_payment_status",
  "track_food_order",
  "get_food_orders",
] as const;

function McpInspectorLogList({
  logs,
  toolFilter,
}: {
  logs: SwiggyMcpLogEntry[];
  toolFilter: "ALL" | SwiggyFoodMcpToolName;
}) {
  const visibleLogs =
    toolFilter === "ALL" ? logs : logs.filter((entry) => entry.toolName === toolFilter);

  if (visibleLogs.length === 0) {
    return (
      <p className="text-xs text-zinc-300">
        {logs.length === 0
          ? "No MCP calls yet. Trigger any step action to inspect simulated Food MCP payloads."
          : `No calls logged for ${toolFilter} yet.`}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {visibleLogs.map((entry, idx) => {
        const isHot = entry.status === "pending" || idx === 0;
        const statusLabel =
          entry.status === "pending"
            ? "PENDING"
            : entry.status === "success"
              ? "200 OK"
              : "ERROR";

        return (
          <div
            key={entry.id}
            className={`rounded-lg border p-2.5 text-xs transition-all ${
              isHot
                ? "border-[#FC8019] bg-zinc-900 shadow-[0_0_14px_rgba(252,128,25,0.28)]"
                : "border-zinc-800 bg-zinc-900"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`rounded-md px-2 py-0.5 font-mono font-bold truncate transition-colors ${
                    entry.status === "pending"
                      ? "bg-[#C2410C] text-white ring-2 ring-[#FC8019] animate-pulse"
                      : idx === 0
                        ? "bg-orange-950/80 text-[#FDBA74] border border-[#FC8019]/60"
                        : "bg-zinc-800 text-[#FDBA74] border border-zinc-700"
                  }`}
                >
                  {entry.toolName}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    entry.status === "pending"
                      ? "bg-amber-950 text-amber-200 border border-amber-600 animate-pulse"
                      : entry.status === "success"
                        ? "bg-emerald-950 text-emerald-200 border border-emerald-600"
                        : "bg-red-950 text-red-200 border border-red-600"
                  }`}
                >
                  {statusLabel}
                </span>
              </div>

              <span className="rounded-md bg-zinc-800 border border-zinc-700 px-2 py-0.5 font-mono text-xs text-zinc-200 shrink-0">
                {entry.status === "pending" ? "..." : `${entry.durationMs} ms`}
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
        );
      })}
    </div>
  );
}

interface MobileMcpInspectorDrawerProps {
  logs: SwiggyMcpLogEntry[];
  open: boolean;
  onToggle: () => void;
}

export function MobileMcpInspectorDrawer({
  logs,
  open,
  onToggle,
}: MobileMcpInspectorDrawerProps) {
  const [toolFilter, setToolFilter] = useState<"ALL" | SwiggyFoodMcpToolName>("ALL");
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
        <div className="max-h-64 overflow-y-auto border-t border-zinc-800 px-4 py-3 space-y-2.5">
          <select
            aria-label="Filter MCP tool calls"
            value={toolFilter}
            onChange={(e) => setToolFilter(e.target.value as "ALL" | SwiggyFoodMcpToolName)}
            className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-xs font-mono text-zinc-100"
          >
            {ALL_TOOL_FILTERS.map((tool) => (
              <option key={tool} value={tool}>
                {tool === "ALL" ? "All Food MCP tools (11)" : tool}
              </option>
            ))}
          </select>
          <McpInspectorLogList logs={logs} toolFilter={toolFilter} />
        </div>
      )}
    </aside>
  );
}

interface DesktopMcpInspectorPanelProps {
  logs: SwiggyMcpLogEntry[];
  onClear: () => void;
}

export function DesktopMcpInspectorPanel({ logs, onClear }: DesktopMcpInspectorPanelProps) {
  const [toolFilter, setToolFilter] = useState<"ALL" | SwiggyFoodMcpToolName>("ALL");
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-sm overflow-hidden flex flex-col">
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
      <div className="px-4 pt-2.5">
        <select
          aria-label="Filter MCP tool calls"
          value={toolFilter}
          onChange={(e) => setToolFilter(e.target.value as "ALL" | SwiggyFoodMcpToolName)}
          className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-xs font-mono text-zinc-100"
        >
          {ALL_TOOL_FILTERS.map((tool) => (
            <option key={tool} value={tool}>
              {tool === "ALL" ? "All Food MCP tools (11)" : tool}
            </option>
          ))}
        </select>
      </div>
      <div className="max-h-[calc(100vh-12rem)] overflow-y-auto px-4 py-3">
        <McpInspectorLogList logs={logs} toolFilter={toolFilter} />
      </div>
    </section>
  );
}
