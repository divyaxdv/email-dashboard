import React, { useState } from "react";
import SearchBar from "./SearchBar";
import { syncEmails } from "../service/api";

function Header({ onSync, onSearch, days: daysProp, onDaysChange }) {
  const [localDays, setLocalDays] = useState(5);
  const days = daysProp ?? localDays;
  const handleDaysChange = onDaysChange ?? setLocalDays;
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);

  const handleSync = async () => {
    setSyncing(true);
    setError(null);
    try {
      await syncEmails(days);
      onSync?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row justify-between items-center p-4 border-b gap-3">

      <SearchBar onSearch={onSearch} />

      <div className="flex items-center gap-3">
        <select
          className="border p-2 rounded"
          value={days}
          onChange={(e) => handleDaysChange(Number(e.target.value))}
        >
          <option value={5}>5 days</option>
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
        </select>

        <button
          className="bg-blue-500 text-white px-3 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleSync}
          disabled={syncing}
        >
          {syncing ? "Syncing..." : "Sync"}
        </button>
      </div>
      {error && (
        <p className="text-red-600 text-sm w-full md:w-auto">{error}</p>
      )}
    </div>
  );
}

export default Header;