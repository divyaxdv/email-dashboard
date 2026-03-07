import React from "react";
import EmailItem from "./EmailItem";

function EmailList() {
  return (
    <div className="md:w-1/3 border-r overflow-y-auto">

      <EmailItem />
      <EmailItem />
      <EmailItem />

    </div>
  );
}

export default EmailList;