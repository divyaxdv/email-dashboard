import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import EmailList from "../components/EmailList";
import EmailViewer from "../components/EmailVeiwer";
import { getEmails, getThread, searchEmails, syncEmails, syncThread, exchangeAuthKey } from "../service/api";

function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [emails, setEmails] = useState([]);
  const [totalEmails, setTotalEmails] = useState(0);
  const [page, setPage] = useState(1);
  const perPage = 50;
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [threadEmails, setThreadEmails] = useState([]);
  const [days, setDays] = useState(5);
  const [mobileView, setMobileView] = useState("list");
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [showDaysModal, setShowDaysModal] = useState(false);
  const [daysInput, setDaysInput] = useState("");
  const [daysModalLoading, setDaysModalLoading] = useState(false);

  const loadEmails = useCallback(async (pageNum = 1) => {
    try {
      const res = await getEmails(pageNum, perPage);
      setEmails(res?.data ?? []);
      setTotalEmails(res?.total ?? 0);
      setPage(res?.page ?? 1);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const handleSearch = useCallback(async (query) => {
    if (!query) {
      setIsSearchMode(false);
      loadEmails(1);
      return;
    }
    setIsSearchMode(true);
    try {
      const data = await searchEmails(query);
      setEmails(Array.isArray(data) ? data : []);
      setTotalEmails(Array.isArray(data) ? data.length : 0);
      setPage(1);
    } catch (err) {
      console.error(err);
    }
  }, [loadEmails]);

  useEffect(() => {
    const authKey = searchParams.get("auth_key");
    if (authKey) {
      setShowDaysModal(true);
      return;
    }
    let cancelled = false;
    getEmails(1, perPage)
      .then((res) => {
        if (!cancelled && res) {
          setEmails(res.data ?? []);
          setTotalEmails(res.total ?? 0);
          setPage(res.page ?? 1);
        }
      })
      .catch(console.error);
    return () => { cancelled = true; };
  }, [searchParams, setSearchParams]);

  const handleDaysModalSubmit = useCallback(async () => {
    const d = parseInt(daysInput, 10);
    if (isNaN(d) || d < 1 || d > 365) return;
    const authKey = searchParams.get("auth_key");
    if (!authKey) return;
    setDaysModalLoading(true);
    try {
      await exchangeAuthKey(authKey);
      await syncEmails(d);
      const res = await getEmails(1, perPage);
      setEmails(res?.data ?? []);
      setTotalEmails(res?.total ?? 0);
      setPage(res?.page ?? 1);
      setDays(d);
      setSearchParams({}, { replace: true });
      setShowDaysModal(false);
      setDaysInput("");
    } catch (err) {
      console.error(err);
    } finally {
      setDaysModalLoading(false);
    }
  }, [daysInput, searchParams, setSearchParams]);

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
      await loadEmails(1);
      if (selectedEmail) await loadThread();
    } catch (err) {
      console.error(err);
      throw err;
    }
  }, [days, loadEmails, loadThread, selectedEmail]);

  const handleReplySent = useCallback(async (threadId) => {
    try {
      if (threadId) await syncThread(threadId);
      await loadEmails(1);
      await loadThread();
    } catch (err) {
      console.error(err);
    }
  }, [loadEmails, loadThread]);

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
    const dateFor = (e) => new Date(e.internal_date || e.created_at);
    return Object.values(byThread)
      .map((threadEmails) => {
        const sorted = [...threadEmails].sort((a, b) => dateFor(b) - dateFor(a));
        return { thread_id: sorted[0].thread_id, latest: sorted[0], count: sorted.length };
      })
      .sort((a, b) => dateFor(b.latest) - dateFor(a.latest));
  }, [emails]);

  const showListOnMobile = mobileView === "list";
  const showReaderOnMobile = mobileView === "reader";

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {showDaysModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              How many days of emails do you want to sync?
            </h3>
            <input
              type="number"
              min={1}
              max={365}
              value={daysInput}
              onChange={(e) => setDaysInput(e.target.value)}
              placeholder="Enter number"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 mb-4 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <button
              onClick={handleDaysModalSubmit}
              disabled={daysModalLoading || !daysInput.trim() || parseInt(daysInput, 10) < 1}
              className="w-full py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {daysModalLoading ? "Syncing..." : "Continue"}
            </button>
          </div>
        </div>
      )}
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
            totalEmails={totalEmails}
            page={page}
            perPage={perPage}
            onPageChange={(p) => { setPage(p); loadEmails(p); }}
            isSearchMode={isSearchMode}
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
