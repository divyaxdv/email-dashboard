import React, { useState } from "react";
import { replyEmail, downloadAttachment } from "../service/api";

function decodeHtmlEntities(str) {
  const el = document.createElement("textarea");
  el.innerHTML = str;
  return el.value;
}

function renderBody(body) {
  const content = body || "";
  const isHtml = /<\s*[a-z][a-z0-9]*[\s>/]/i.test(content) || content.trim().startsWith("<!");

  if (isHtml) {
    return { __html: content };
  }
  const decoded = decodeHtmlEntities(content);
  const escaped = decoded
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const withBreaks = escaped.replace(/\n/g, "<br>");
  const withLinks = withBreaks.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline hover:text-blue-800 break-all">$1</a>'
  );
  return { __html: withLinks };
}

const AttachmentIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path fillRule="evenodd" d="M18.97 3.659a2.25 2.25 0 00-3.182 0l-10.94 10.94a3.75 3.75 0 105.304 5.303l7.693-7.693a.75.75 0 011.06 1.06l-7.693 7.693a5.25 5.25 0 11-7.424-7.424l10.939-10.94a3.75 3.75 0 115.303 5.303L9.097 18.835a2.25 2.25 0 01-3.182-3.182l7.81-7.81a.75.75 0 011.061 1.06l-7.81 7.81a.75.75 0 001.054 1.068L18.97 6.84a2.25 2.25 0 000-3.182z" clipRule="evenodd" />
  </svg>
);

const SendIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
  </svg>
);

function formatDateTime(dateStr) {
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

const BackIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);
const XIcon = () => (
  <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

function EmailViewer({ threadEmails, subject, onReplySent, onBack }) {
  const [replyBody, setReplyBody] = useState("");
  const [replyFiles, setReplyFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);
  const fileInputRef = React.useRef(null);

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!threadEmails || threadEmails.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gray-50/50">
        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-gray-500 text-sm">Select an email to view</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-white relative">
      {/* Toast */}
      {toast && (
        <div
          className={`absolute top-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-20 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg transition-all ${
            toast.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
          role="alert"
        >
          {toast.type === "success" ? (
            <CheckIcon className="text-emerald-600 shrink-0" />
          ) : (
            <XIcon className="text-red-600 shrink-0" />
          )}
          <p className="text-sm font-medium flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            className={`p-1 rounded hover:bg-black/5 ${toast.type === "success" ? "text-emerald-600" : "text-red-600"}`}
            aria-label="Dismiss"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      )}
      {/* Subject header */}
      <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-2 -ml-2 rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors md:hidden"
              aria-label="Back to list"
            >
              <BackIcon />
            </button>
          )}
          <h2 className="text-base sm:text-lg font-semibold text-gray-900 truncate flex-1">
            {subject || threadEmails[0]?.subject}
          </h2>
        </div>
      </div>

      {/* Reply composer */}
      <div className="shrink-0 px-4 sm:px-6 py-4 border-b border-gray-200 bg-gray-50/80">
        <label className="block text-sm font-medium text-gray-700 mb-2">Reply</label>
        <div className="relative">
          <textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder="Write your reply..."
            rows={3}
            className="w-full border border-gray-300 rounded-lg p-3 pr-12 text-sm resize-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white transition-shadow placeholder-gray-400"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute right-2 bottom-2 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
            title="Attach files"
          >
            <AttachmentIcon className="w-5 h-5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => setReplyFiles(Array.from(e.target.files || []))}
          />
        </div>
        {replyFiles.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {replyFiles.map((f, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-200 rounded-lg text-xs text-gray-700"
              >
                <AttachmentIcon className="w-3.5 h-3.5 text-gray-500" />
                <span className="truncate max-w-30 sm:max-w-45">{f.name}</span>
                <button
                  type="button"
                  onClick={() => setReplyFiles((prev) => prev.filter((_, j) => j !== i))}
                  className="ml-0.5 p-0.5 rounded hover:bg-gray-300 text-gray-600 hover:text-red-600 transition-colors"
                  aria-label="Remove"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <button
          onClick={async () => {
            if (!replyBody.trim() && replyFiles.length === 0) return;
            const lastEmail = threadEmails[threadEmails.length - 1];
            if (!lastEmail?.thread_id || !lastEmail?.sender) return;
            setSending(true);
            try {
              await replyEmail({
                threadId: lastEmail.thread_id || "",
                to: lastEmail.sender || "",
                subject: subject || lastEmail.subject || "(no subject)",
                body: replyBody.trim(),
                files: replyFiles,
              });
              setReplyBody("");
              setReplyFiles([]);
              if (fileInputRef.current) fileInputRef.current.value = "";
              setToast({ message: "Reply sent successfully!", type: "success" });
              onReplySent?.(lastEmail.thread_id);
            } catch (err) {
              setToast({ message: err?.message || "Failed to send reply.", type: "error" });
            } finally {
              setSending(false);
            }
          }}
          disabled={sending || (!replyBody.trim() && replyFiles.length === 0)}
          className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow"
        >
          <SendIcon />
          {sending ? "Sending..." : "Send"}
        </button>
      </div>

      {/* Thread content */}
      <div className="flex-1 min-h-0 overflow-auto px-4 sm:px-6 py-4 bg-white">
        <div className="max-w-3xl space-y-8">
          {threadEmails.map((email) => (
            <article key={email.id} className="text-gray-800">
              <div className="text-sm text-gray-600 mb-4 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><span className="font-medium text-gray-700">From:</span> {email.sender}</div>
                  <span className="text-gray-500">{formatDateTime(email.internal_date || email.created_at)}</span>
                </div>
                {email.receiver && (
                  <div><span className="font-medium text-gray-700">To:</span> {email.receiver}</div>
                )}
              </div>

              <div
                className="email-body text-[15px] leading-relaxed font-sans antialiased [&_a]:text-blue-600 [&_a]:underline [&_a:hover]:text-blue-800"
                style={{ wordBreak: "break-word", overflowWrap: "anywhere" }}
                dangerouslySetInnerHTML={renderBody(email.body || email.snippet)}
              />

              {email.attachments && email.attachments.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <AttachmentIcon />
                    <span>Attachments</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {email.attachments.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => downloadAttachment(email.message_id, att.attachment_id, att.filename)}
                        className="inline-flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm text-gray-800 transition-colors cursor-pointer"
                      >
                        <AttachmentIcon className="w-4 h-4 text-gray-500 shrink-0" />
                        <span className="truncate max-w-35 sm:max-w-50">{att.filename}</span>
                        {att.size > 0 && (
                          <span className="text-gray-500 text-xs shrink-0">
                            ({(att.size / 1024).toFixed(1)} KB)
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export default EmailViewer;
