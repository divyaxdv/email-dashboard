import React from "react";
//import PriorityToggle from "./PriorityToggle";
//import NoteModal from "./NoteModal";

function EmailViewer() {
  return (
    <div className="flex-1 p-5">

      <h2 className="text-xl font-bold mb-2">
        Email Subject
      </h2>

      <div className="mb-4">
        Email body content here
      </div>

      {/* <PriorityToggle /> */}

      {/* <NoteModal /> */}

      <textarea
        placeholder="Reply..."
        className="w-full border p-2 mt-4 rounded"
      />

    </div>
  );
}

export default EmailViewer;