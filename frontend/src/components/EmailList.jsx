import React from "react";
import EmailItem from "./EmailItem";

function EmailList({ threads, setSelectedEmail, selectedEmail }) {
  return (
    <div className="md:w-1/3 border-r overflow-y-auto">

      {threads.map((thread) => (
        <EmailItem
          key={thread.thread_id}
          email={thread.latest}
          messageCount={thread.count}
          onClick={() => setSelectedEmail(thread.latest)}
          isSelected={selectedEmail?.thread_id === thread.thread_id}
        />
      ))}

    </div>
  );
}

export default EmailList;