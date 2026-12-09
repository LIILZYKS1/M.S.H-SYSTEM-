'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export default function HealthRecordsAnalyticsPage() {
  const [visits, setVisits] = useState<any[]>([]);
  const [stock, setStock] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([
      supabase.from('hospital_visits').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('hospital_stock').select('*'),
    ]).then(([v, s]) => { if (v.data) setVisits(v.data); if (s.data) setStock(s.data); });
  }, []);

  const completed = visits.filter((v) => v.status === 'completed');
  const cashRev = completed.filter((v) => !(v.payment_mode || '').includes('SHA')).reduce((a, b) => a + Number(b.total_amount || 0), 0);
  const shaRev = visits.filter((v) => (v.payment_mode || '').includes('SHA')).reduce((a, b) => a + Number(b.total_amount || 0), 0);
  const lowStock = stock.filter((s) => Number(s.quantity || 0) < 20).length;

  const dxCounts: Record<string, number> = {};
  visits.forEach((v) => { if (v.diagnosis && v.diagnosis !== 'Pending Investigation') { const k = (v.icd10_code ? v.icd10_code + ' — ' : '') + v.diagnosis; dxCounts[k] = (dxCounts[k] || 0) + 1; } });
  const topDx = Object.entries(dxCounts).sort((a, b) => b[1] - a[1]);

  return React.createElement('div', { style: { padding: '12px 16px', maxWidth: '1440px', margin: '0 auto' } },
    React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' } },
      React.createElement('h1', { style: { fontSize: '18px', fontWeight: 800, margin: 0 } }, 'Executive Hospital Analytics & MOH 705 Morbidity Summary'),
      React.createElement('button', { type: 'button', onClick: () => window.print(), style: { backgroundColor: '#1e293b', color: '#fff', padding: '7px 12px', borderRadius: '7px', fontSize: '12px', fontWeight: 700 } }, '🖨️ Print MOH Report')
    ),
    React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '14px' } },
      [
        ['Total Visits Recorded', visits.length, '#0f172a', '#f8fafc'],
        ['Cash / M-Pesa Collected', 'KES ' + cashRev.toLocaleString(), '#047857', '#ecfdf5'],
        ['SHA / Insurance Claims', 'KES ' + shaRev.toLocaleString(), '#0369a1', '#eff6ff'],
        ['Low-Stock Store Alerts', lowStock + ' Items', lowStock > 0 ? '#dc2626' : '#047857', lowStock > 0 ? '#fef2f2' : '#f8fafc'],
      ].map(([title, val, col, bg]: any) => React.createElement('div', { key: title, style: { backgroundColor: bg, border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
        React.createElement('div', { style: { fontSize: '11px', fontWeight: 700, color: '#64748b' } }, title),
        React.createElement('div', { style: { fontSize: '20px', fontWeight: 800, color: col, marginTop: '4px' } }, val)
      ))
    ),
    React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' } },
      React.createElement('div', { style: { fontSize: '14px', fontWeight: 800, marginBottom: '8px' } }, 'MOH 705 Outpatient & Inpatient Disease Surveillance (WHO ICD-11)'),
      topDx.length === 0 ? React.createElement('div', { style: { color: '#94a3b8', fontSize: '12px' } }, 'No confirmed diagnoses recorded yet.')
      : React.createElement('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' } },
          React.createElement('thead', null, React.createElement('tr', { style: { backgroundColor: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' } },
            ['WHO ICD-11 Diagnosis', 'Total Cases'].map((h) => React.createElement('th', { key: h, style: { padding: '7px 8px' } }, h))
          )),
          React.createElement('tbody', null, topDx.map(([dx, cnt]) => React.createElement('tr', { key: dx, style: { borderBottom: '1px solid #f1f5f9' } },
            React.createElement('td', { style: { padding: '7px 8px', fontWeight: 700 } }, dx),
            React.createElement('td', { style: { padding: '7px 8px', fontWeight: 800, color: '#047857' } }, cnt)
          )))
        )
    )
  );
}

