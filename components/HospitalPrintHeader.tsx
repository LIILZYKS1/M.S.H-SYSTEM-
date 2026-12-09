'use client';

import React from 'react';

interface PrintHeaderProps {
  documentTitle?: string;
  compact?: boolean;
}

export function HospitalPrintHeader({ documentTitle, compact = false }: PrintHeaderProps) {
  return (
    <div style={{ textAlign: 'center', borderBottom: '1px dashed #666', paddingBottom: compact ? 8 : 14, marginBottom: compact ? 8 : 14, fontSize: compact ? 11 : 12 }}>
      {/* Official Green/Orange MSH Emblem */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
        <svg width={compact ? 40 : 54} height={compact ? 40 : 54} viewBox="0 0 64 64" fill="none">
          <rect width="64" height="64" rx="14" fill="#15803d" />
          <path d="M28 16H36V28H48V36H36V48H28V36H16V28H28V16Z" fill="#ffffff" />
          <circle cx="48" cy="16" r="6" fill="#f97316" />
        </svg>
      </div>

      <div style={{ fontWeight: 800, fontSize: compact ? 14 : 18, color: '#14532d', letterSpacing: '0.5px' }}>
        MWINGI SPECIALIST HOSPITAL
      </div>
      <div style={{ fontStyle: 'italic', color: '#374151', fontWeight: 500 }}>
        Quality Care . Close To Home
      </div>

      <div style={{ marginTop: 6, color: '#111827', lineHeight: 1.4 }}>
        <div>P.O.Box 25-90400, Mwingi, Kenya</div>
        <div>Tel: +254712022222 | mshealthcareltd@gmail.com</div>
        <div>www.mshealth.co.ke</div>
        <div style={{ fontWeight: 700, marginTop: 2 }}>Tax Number (KRA PIN): P051585850Q</div>
      </div>

      {documentTitle && (
        <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid #d1d5db', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>
          {documentTitle}
        </div>
      )}
    </div>
  );
}
