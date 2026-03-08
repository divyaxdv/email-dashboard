const BASE_URL = "http://localhost:8000/api";

export async function exchangeAuthKey(key) {
  const res = await fetch(`${BASE_URL}/auth/exchange-key?key=${encodeURIComponent(key)}`, {
    method: "GET",
    credentials: "include",
  });
  return parseResponse(res);
}

async function parseResponse(res) {
  const text = await res.text();
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(text || "Invalid JSON response");
    }
  }
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error("Please connect your Gmail account first");
    }
    if (res.status === 422) {
      try {
        const err = JSON.parse(text);
        const msg = err.message || (err.errors && Object.values(err.errors).flat().join(", ")) || "Validation failed";
        throw new Error(msg);
      } catch (e) {
        if (e instanceof Error && e.message !== "Validation failed") throw e;
      }
      throw new Error("Validation failed");
    }
    throw new Error(text || `Request failed (${res.status})`);
  }
  return text ? JSON.parse(text) : null;
}

export async function syncEmails(days = 5) {
  const res = await fetch(`${BASE_URL}/sync-emails`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ days }),
  });

  return parseResponse(res);
}

export async function getEmails() {
  const res = await fetch(`${BASE_URL}/emails`, {
    method: "GET",
    credentials: "include",
  });

  return parseResponse(res);
}

export async function getThread(threadId) {
  const res = await fetch(`${BASE_URL}/emails/${threadId}`, {
    method: "GET",
    credentials: "include",
  });

  return parseResponse(res);
}

export async function searchEmails(query) {
  const res = await fetch(`${BASE_URL}/search?q=${encodeURIComponent(query)}`, {
    method: "GET",
    credentials: "include",
  });

  return parseResponse(res);
}

export async function replyEmail({ threadId, to, subject, body }) {
  const res = await fetch(`${BASE_URL}/reply`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      thread_id: threadId,
      to,
      subject,
      body,
    }),
  });

  return parseResponse(res);
}