import React, { useState } from "react";

const SearchIcon = () => (
  <svg className="w-5 h-5 text-gray-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

function SearchBar({ onSearch }) {
  const [query, setQuery] = useState("");

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onSearch?.(query.trim());
    }
  };

  return (
    <div className="flex items-center gap-2 w-full max-w-md bg-gray-100 hover:bg-gray-50 rounded-full pl-4 pr-3 py-2 transition-colors focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:shadow-sm">
      <SearchIcon />
      <input
        type="text"
        placeholder="Search emails..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        className="flex-1 min-w-0 bg-transparent text-gray-900 placeholder-gray-500 text-sm focus:outline-none"
      />
    </div>
  );
}

export default SearchBar;
