import React, { useState } from "react";
import { replyEmail } from "../service/api";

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
  // Plain text: decode entities (e.g. &#39; → '), escape, preserve line breaks, linkify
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

function EmailViewer({ threadEmails, subject, onReplySent }) {
  const [replyBody, setReplyBody] = useState("");
  const [sending, setSending] = useState(false);

  if (!threadEmails || threadEmails.length === 0) {
    return (
      <div className="flex-1 p-6 text-gray-500">
        Select an email to view
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-white">
      <div className="shrink-0 px-6 py-4 border-b bg-white">
        <h2 className="text-lg font-semibold text-gray-900">
          {subject || threadEmails[0]?.subject}
        </h2>
      </div>

      <div className="shrink-0 px-6 py-4 border-b bg-gray-50">
        <label className="block text-sm font-medium text-gray-700 mb-2">Reply</label>
        <textarea
          value={replyBody}
          onChange={(e) => setReplyBody(e.target.value)}
          placeholder="Write your reply..."
          rows={3}
          className="w-full border rounded p-3 text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
        />
        <button
          onClick={async () => {
            if (!replyBody.trim()) return;
            const lastEmail = threadEmails[threadEmails.length - 1];
            if (!lastEmail?.thread_id || !lastEmail?.sender) return;
            setSending(true);
            try {
              await replyEmail({
                threadId: lastEmail.thread_id || "",
                to: lastEmail.sender || "",
                subject: subject || lastEmail.subject || "(no subject)",
                body: replyBody.trim(),
              });
              setReplyBody("");
              onReplySent?.();
            } catch (err) {
              console.error(err);
            } finally {
              setSending(false);
            }
          }}
          disabled={sending || !replyBody.trim()}
          className="mt-2 bg-blue-500 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? "Sending..." : "Send Reply"}
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-auto px-6 py-4">
          <div className="max-w-3xl space-y-8">
            {threadEmails.map((email) => (
              <article key={email.id} className="text-gray-800">
                <div className="text-sm text-gray-600 mb-4">
                  <span className="font-medium">From:</span> {email.sender}
                </div>

                <div
                  className="email-body text-[15px] leading-relaxed font-sans antialiased [&_a]:text-blue-600 [&_a]:underline [&_a:hover]:text-blue-800"
                  style={{ wordBreak: "break-word", overflowWrap: "anywhere" }}
                  dangerouslySetInnerHTML={renderBody(email.body || email.snippet)}
                />
              </article>
            ))}
          </div>
      </div>
    </div>
  );
}

export default EmailViewer;