import React, { useState } from "react";

function SearchBar({ onSearch }) {
  const [query, setQuery] = useState("");

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onSearch?.(query.trim());
    }
  };

  return (
    <input
      type="text"
      placeholder="Search emails..."
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      onKeyDown={handleKeyDown}
      className="w-full md:w-96 border p-2 rounded"
    />
  );
}

export default SearchBar;