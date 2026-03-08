import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import EmailList from "../components/EmailList";
import EmailViewer from "../components/EmailVeiwer";
import { getEmails, getThread, searchEmails, syncEmails, exchangeAuthKey } from "../service/api";

function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [threadEmails, setThreadEmails] = useState([]);
  const [days, setDays] = useState(5);
  const [mobileView, setMobileView] = useState("list"); // "list" | "reader"

  const loadEmails = useCallback(async () => {
    try {
      const data = await getEmails();
      setEmails(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const handleSearch = useCallback(async (query) => {
    if (!query) {
      loadEmails();
      return;
    }
    try {
      const data = await searchEmails(query);
      setEmails(data);
    } catch (err) {
      console.error(err);
    }
  }, [loadEmails]);

  useEffect(() => {
    const authKey = searchParams.get("auth_key");
    if (authKey) {
      exchangeAuthKey(authKey)
        .then(() => setSearchParams({}, { replace: true }))
        .catch(console.error);
      return;
    }
    let cancelled = false;
    getEmails()
      .then((data) => { if (!cancelled) setEmails(data); })
      .catch(console.error);
    return () => { cancelled = true; };
  }, [searchParams, setSearchParams]);

  const loadThread = useCallback(async () => {
    if (!selectedEmail) return;
    try {
      const data = await getThread(selectedEmail.thread_id);
      setThreadEmails(data);
    } catch (err) {
      console.error(err);
      setThreadEmails(selectedEmail ? [selectedEmail] : []);
    }
  }, [selectedEmail]);

  const doSync = useCallback(async () => {
    try {
      await syncEmails(days);
      loadEmails();
    } catch (err) {
      console.error(err);
    }
  }, [days, loadEmails]);

  const handleReplySent = useCallback(async () => {
    await doSync();
    loadThread();
  }, [doSync, loadThread]);

  const handleSelectEmail = useCallback((email) => {
    setSelectedEmail(email);
    setMobileView("reader");
  }, []);

  const handleBackToList = useCallback(() => {
    setMobileView("list");
  }, []);

  useEffect(() => {
    if (!selectedEmail) return;
    let cancelled = false;
    getThread(selectedEmail.thread_id)
      .then((data) => { if (!cancelled) setThreadEmails(data); })
      .catch(() => { if (!cancelled) setThreadEmails([selectedEmail]); });
    return () => { cancelled = true; };
  }, [selectedEmail]);

  const threads = React.useMemo(() => {
    const byThread = {};
    for (const email of emails) {
      const tid = email.thread_id;
      if (!byThread[tid]) byThread[tid] = [];
      byThread[tid].push(email);
    }
    return Object.values(byThread)
      .map((threadEmails) => {
        const sorted = [...threadEmails].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        return { thread_id: sorted[0].thread_id, latest: sorted[0], count: sorted.length };
      })
      .sort((a, b) => new Date(b.latest.created_at) - new Date(a.latest.created_at));
  }, [emails]);

  const showListOnMobile = mobileView === "list";
  const showReaderOnMobile = mobileView === "reader";

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Header onSync={doSync} onSearch={handleSearch} days={days} onDaysChange={setDays} />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Email list - hidden on mobile when viewing email */}
        <div
          className={`
            ${showListOnMobile ? "flex" : "hidden"} md:flex
            flex-col w-full md:w-90 lg:w-100 shrink-0
          `}
        >
          <EmailList
            threads={threads}
            setSelectedEmail={handleSelectEmail}
            selectedEmail={selectedEmail}
          />
        </div>

        {/* Email viewer - full width on mobile when selected, always visible on desktop */}
        <div
          className={`
            ${showReaderOnMobile ? "flex" : "hidden"} md:flex
            flex-1 min-w-0 min-h-0
          `}
        >
          <EmailViewer
            threadEmails={selectedEmail ? threadEmails : []}
            subject={selectedEmail?.subject}
            onReplySent={handleReplySent}
            onBack={handleBackToList}
          />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
