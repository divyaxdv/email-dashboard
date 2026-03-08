import React from "react";

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  if (sameDay) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const diffMs = now - d;
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined });
}

function decodeSnippet(str) {
  if (!str) return "";
  const el = document.createElement("textarea");
  el.innerHTML = str;
  return el.value;
}

function getInitials(sender) {
  if (!sender || !sender.trim()) return "?";
  const parts = sender.split(/[\s@]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase().slice(0, 2);
  }
  return sender.slice(0, 2).toUpperCase();
}

function EmailItem({ email, messageCount, onClick, isSelected }) {
  const initials = getInitials(email.sender);
  const snippet = decodeSnippet(email.snippet);
  const colors = ["bg-blue-500", "bg-emerald-500", "bg-violet-500", "bg-amber-500", "bg-rose-500"];
  const colorIndex = Math.abs(email.sender?.split("").reduce((a, c) => a + c.charCodeAt(0), 0)) % colors.length;
  const avatarBg = colors[colorIndex];

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      className={`
        flex gap-3 px-4 py-3 cursor-pointer transition-colors border-b border-gray-100
        hover:bg-gray-50 active:bg-gray-100
        ${isSelected ? "bg-blue-50/80 border-l-4 border-l-blue-600 -ml-px pl-[calc(1rem-1px)]" : "border-l-4 border-l-transparent"}
      `}
    >
      <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-medium ${avatarBg}`}>
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-sm truncate ${isSelected ? "font-semibold text-gray-900" : "font-medium text-gray-800"}`}>
            {email.sender}
          </span>
          <span className="text-xs text-gray-500 shrink-0">
            {formatDate(email.internal_date || email.created_at)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span className="text-sm text-gray-700 truncate flex-1 min-w-0">
            {email.subject || "(no subject)"}
          </span>
          {messageCount > 1 && (
            <span className="shrink-0 text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
              {messageCount}
            </span>
          )}
        </div>
        {snippet && (
          <div className="text-xs text-gray-500 truncate mt-0.5">
            {snippet}
          </div>
        )}
      </div>
    </div>
  );
}

export default EmailItem;
