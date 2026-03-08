import React, { useState } from "react";
import SearchBar from "./SearchBar";
import { syncEmails } from "../service/api";

const SyncIcon = ({ spin }) => (
  <svg className={`w-5 h-5 shrink-0 ${spin ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const PRESETS = [5, 7, 14, 30, 90];

function Header({ onSync, onSearch, days: daysProp, onDaysChange }) {
  const [localDays, setLocalDays] = useState(5);
  const days = daysProp ?? localDays;
  const handleDaysChange = onDaysChange ?? setLocalDays;
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [inputVal, setInputVal] = useState(String(days));
  const [showPresets, setShowPresets] = useState(false);
  const containerRef = React.useRef(null);

  React.useEffect(() => {
    setInputVal(String(days));
  }, [days]);

  React.useEffect(() => {
    const fn = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setShowPresets(false);
    };
    document.addEventListener("click", fn);
    return () => document.removeEventListener("click", fn);
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setError(null);
    try {
      await syncEmails(days);
      await onSync?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <header className="shrink-0 border-b border-gray-200 bg-white">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 sm:p-4">
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 order-2 sm:order-1">
          <SearchBar onSearch={onSearch} />
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0 order-1 sm:order-2">
          <div ref={containerRef} className="flex items-center gap-2">
            <div className="relative shrink-0">
              <input
                type="number"
                min={1}
                max={365}
                value={inputVal}
                onChange={(e) => {
                  const raw = e.target.value;
                  setInputVal(raw);
                  const n = parseInt(raw, 10);
                  if (!isNaN(n) && n >= 1 && n <= 365) handleDaysChange(n);
                }}
                onBlur={() => {
                  const n = parseInt(inputVal, 10);
                  if (isNaN(n) || n < 1 || n > 365) setInputVal(String(days));
                }}
                className="w-20 pl-3 pr-9 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-700 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                title="Type days or use dropdown for presets"
              />
              <button
                type="button"
                onClick={() => setShowPresets((v) => !v)}
                className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                title="Preset options"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {showPresets && (
                <div className="absolute top-full left-0 mt-1 py-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-20">
                  {PRESETS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        handleDaysChange(d);
                        setInputVal(String(d));
                        setShowPresets(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100"
                    >
                      {d} days
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="text-sm text-gray-600 shrink-0">days</span>
          </div>

          <button
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow"
            title="Sync emails"
          >
            <SyncIcon spin={syncing} />
            <span>{syncing ? "Syncing..." : "Sync"}</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="px-4 pb-3 text-red-600 text-sm">{error}</p>
      )}
    </header>
  );
}

export default Header;
