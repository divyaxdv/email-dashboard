import React from "react";
import SearchBar from "./SearchBar";

function Header() {
  return (
    <div className="flex flex-col md:flex-row justify-between items-center p-4 border-b gap-3">

      <SearchBar />

      <div className="flex items-center gap-3">
        <select className="border p-2 rounded">
          <option>5 days</option>
          <option>7 days</option>
          <option>30 days</option>
        </select>

        <button className="bg-blue-500 text-white px-3 py-2 rounded">
          Sync
        </button>
      </div>

    </div>
  );
}

export default Header;