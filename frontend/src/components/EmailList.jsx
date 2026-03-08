import React from "react";
import EmailItem from "./EmailItem";

const MailIcon = () => (
  <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const ChevronLeft = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
);
const ChevronRight = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

function EmailList({ threads, setSelectedEmail, selectedEmail, totalEmails, page, perPage, onPageChange, isSearchMode }) {
  const start = totalEmails === 0 ? 0 : (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, totalEmails);
  const canPrev = page > 1;
  const canNext = end < totalEmails;

  return (
    <div className="flex flex-col w-full h-full border-r border-gray-200 bg-white overflow-hidden">
      {/* Pagination bar - Gmail style */}
      {totalEmails > 0 && (
        <div className="shrink-0 flex items-center justify-between px-4 py-2 border-b border-gray-200 text-sm text-gray-600">
          <span>
            {start}–{end} of {totalEmails.toLocaleString()}
          </span>
          {!isSearchMode && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onPageChange?.(page - 1)}
                disabled={!canPrev}
                className="p-1.5 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                onClick={() => onPageChange?.(page + 1)}
                disabled={!canNext}
                className="p-1.5 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
                aria-label="Next page"
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      )}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {threads.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <MailIcon />
            <p className="mt-3 text-sm text-gray-500">No emails yet</p>
            <p className="text-xs text-gray-400 mt-1">Sync to load your inbox</p>
          </div>
        ) : (
          threads.map((thread) => (
            <EmailItem
              key={thread.thread_id}
              email={thread.latest}
              messageCount={thread.count}
              onClick={() => setSelectedEmail(thread.latest)}
              isSelected={selectedEmail?.thread_id === thread.thread_id}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default EmailList;
