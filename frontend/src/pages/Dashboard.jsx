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

  return (
    <div className="flex flex-col h-screen">
      <Header onSync={doSync} onSearch={handleSearch} days={days} onDaysChange={setDays} />

      <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
        <EmailList threads={threads} setSelectedEmail={setSelectedEmail} selectedEmail={selectedEmail} />
        <EmailViewer threadEmails={selectedEmail ? threadEmails : []} subject={selectedEmail?.subject} onReplySent={handleReplySent} />
      </div>
    </div>
  );
}

export default Dashboard;