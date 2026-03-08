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
  const [replyFiles, setReplyFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const fileInputRef = React.useRef(null);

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
        <div className="relative">
          <textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder="Write your reply..."
            rows={3}
            className="w-full border rounded p-3 pr-10 text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
          />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => setReplyFiles(Array.from(e.target.files || []))}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute right-2 bottom-2 p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
            title="Attach files"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M18.97 3.659a2.25 2.25 0 00-3.182 0l-10.94 10.94a3.75 3.75 0 105.304 5.303l7.693-7.693a.75.75 0 011.06 1.06l-7.693 7.693a5.25 5.25 0 11-7.424-7.424l10.939-10.94a3.75 3.75 0 115.303 5.303L9.097 18.835l-.008.008-.007.007-.002.002-.003.002A2.25 2.25 0 015.91 15.44l7.81-7.81a.75.75 0 011.061 1.06l-7.81 7.81a.75.75 0 001.054 1.068L18.97 6.84a2.25 2.25 0 000-3.182z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
        {replyFiles.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {replyFiles.map((f, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-200 rounded text-xs">
                {f.name}
                <button type="button" onClick={() => setReplyFiles((prev) => prev.filter((_, j) => j !== i))} className="hover:text-red-600">×</button>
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
              onReplySent?.();
            } catch (err) {
              console.error(err);
            } finally {
              setSending(false);
            }
          }}
          disabled={sending || (!replyBody.trim() && replyFiles.length === 0)}
          className="mt-2 bg-blue-500 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? "Sending..." : "Send Reply"}
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-auto px-6 py-4">
          <div className="max-w-3xl space-y-8">
            {threadEmails.map((email) => (
              <article key={email.id} className="text-gray-800">
                <div className="text-sm text-gray-600 mb-4 space-y-1">
                  <div><span className="font-medium">From:</span> {email.sender}</div>
                  {email.receiver && (
                    <div><span className="font-medium">To:</span> {email.receiver}</div>
                  )}
                </div>

                <div
                  className="email-body text-[15px] leading-relaxed font-sans antialiased [&_a]:text-blue-600 [&_a]:underline [&_a:hover]:text-blue-800"
                  style={{ wordBreak: "break-word", overflowWrap: "anywhere" }}
                  dangerouslySetInnerHTML={renderBody(email.body || email.snippet)}
                />
                {email.attachments && email.attachments.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0">
                        <path fillRule="evenodd" d="M18.97 3.659a2.25 2.25 0 00-3.182 0l-10.94 10.94a3.75 3.75 0 105.304 5.303l7.693-7.693a.75.75 0 011.06 1.06l-7.693 7.693a5.25 5.25 0 11-7.424-7.424l10.939-10.94a3.75 3.75 0 115.303 5.303L9.097 18.835l-.008.008-.007.007-.002.002-.003.002A2.25 2.25 0 015.91 15.44l7.81-7.81a.75.75 0 011.061 1.06l-7.81 7.81a.75.75 0 001.054 1.068L18.97 6.84a2.25 2.25 0 000-3.182z" clipRule="evenodd" />
                      </svg>
                      Attachments
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {email.attachments.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => downloadAttachment(email.message_id, att.attachment_id, att.filename)}
                          className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-800 cursor-pointer"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0 text-gray-500">
                            <path fillRule="evenodd" d="M18.97 3.659a2.25 2.25 0 00-3.182 0l-10.94 10.94a3.75 3.75 0 105.304 5.303l7.693-7.693a.75.75 0 011.06 1.06l-7.693 7.693a5.25 5.25 0 11-7.424-7.424l10.939-10.94a3.75 3.75 0 115.303 5.303L9.097 18.835l-.008.008-.007.007-.002.002-.003.002A2.25 2.25 0 015.91 15.44l7.81-7.81a.75.75 0 011.061 1.06l-7.81 7.81a.75.75 0 001.054 1.068L18.97 6.84a2.25 2.25 0 000-3.182z" clipRule="evenodd" />
                          </svg>
                          <span className="truncate max-w-[180px]">{att.filename}</span>
                          {att.size > 0 && (
                            <span className="text-gray-500 text-xs">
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