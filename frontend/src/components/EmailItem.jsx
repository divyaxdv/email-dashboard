import React from "react";

function EmailItem() {
  return (
    <div className="p-4 border-b hover:bg-gray-100 cursor-pointer">

      <div className="font-semibold">John Doe</div>

      <div className="text-sm text-gray-600">
        Project proposal attached
      </div>

    </div>
  );
}

export default EmailItem;