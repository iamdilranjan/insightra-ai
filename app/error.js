"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }) {
  useEffect(() => {
    // hook up to your error tracker (Sentry, etc.) here
    console.error(error);
  }, [error]);

  return (
    <div className="err-page">
      <div className="err-card">
        <span className="err-mark"><i className="ti ti-alert-triangle" /></span>
        <h1>Something went wrong</h1>
        <p>An unexpected error occurred. You can try again, or head back to your notebooks.</p>
        <div className="err-actions">
          <button className="err-btn primary" onClick={() => reset()}><i className="ti ti-refresh" /> Try again</button>
          <Link href="/home" className="err-btn"><i className="ti ti-home" /> My notebooks</Link>
        </div>
      </div>
    </div>
  );
}
