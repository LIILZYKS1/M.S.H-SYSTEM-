"use client";

import Link from "next/link";

export default function Header() {
  return (
    <header className="topbar">
      <Link href="/" style={{ display: "flex", alignItems: "center", gap: 12, textDecoration: "none", color: "inherit" }}>
        <svg width="46" height="52" viewBox="0 0 100 112" xmlns="http://w3.org" aria-label="MSH Logo">
          <polygon points="50,4 94,30 94,82 50,108 6,82 6,30" fill="#2ea836" />
          <polygon points="6,82 94,82 50,108" fill="#f39200" />
          <circle cx="34" cy="34" r="5.5" fill="#ffffff" />
          <circle cx="66" cy="34" r="5.5" fill="#ffffff" />
          <circle cx="50" cy="52" r="4.2" fill="#ffffff" />
          <path d="M23,76 C24,52 36,44 50,50 C41,51 32,60 30,76 Z" fill="#ffffff" />
          <path d="M77,76 C76,52 64,44 50,50 C59,51 68,60 70,76 Z" fill="#ffffff" />
          <path d="M44,76 C45,62 50,58 55,61 C51,63 49,68 49,76 Z" fill="#ffffff" />
          <text x="50" y="96" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800" fontFamily="Arial, sans-serif">MSH</text>
        </svg>
        <div>
          <div style={{ fontWeight: 900, fontSize: 21, letterSpacing: 0.6, color: "#2ea836", lineHeight: 1.1 }}>
            MWINGI
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>
            Specialist Hospital
          </div>
        </div>
      </Link>

      <div className="actions">
        <Link href="/" className="btn">Home</Link>
        <Link href="/staff" className="btn">Staff Portal</Link>
      </div>
    </header>
  );
}
