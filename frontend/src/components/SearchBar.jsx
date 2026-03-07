import React from "react";

function SearchBar() {
  return (
    <input
      type="text"
      placeholder="Search emails..."
      className="w-full md:w-96 border p-2 rounded"
    />
  );
}

export default SearchBar;