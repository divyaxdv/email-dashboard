import React from "react";

function decodeSnippet(str) {
  if (!str) return "";
  const el = document.createElement("textarea");
  el.innerHTML = str;
  return el.value;
}

function EmailItem({ email, messageCount, onClick, isSelected }) {
  return (
    <div
      onClick={onClick}
      className={`p-4 border-b hover:bg-gray-100 cursor-pointer ${isSelected ? "bg-blue-50 border-l-4 border-l-blue-500" : ""}`}
    >
      <div className="font-semibold">{email.sender}</div>

      <div className="text-sm text-gray-700">
        {email.subject}
      </div>

      <div className="text-xs text-gray-500">
        {decodeSnippet(email.snippet)}
      </div>
      {messageCount > 1 && (
        <div className="text-xs text-blue-600 mt-1">
          {messageCount} messages
        </div>
      )}
    </div>
  );
}

export default EmailItem;