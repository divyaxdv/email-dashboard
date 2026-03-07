import React from "react";

import Header from "../components/Header.jsx";
import EmailList from "../components/EmailList.jsx";
import EmailViewer from "../components/EmailVeiwer.jsx";

function Dashboard() {
  return (
    <div className="flex flex-col h-screen">

      <Header />

      <div className="flex flex-col md:flex-row flex-1">

        <EmailList />

        <EmailViewer />

      </div>

    </div>
  );
}

export default Dashboard;