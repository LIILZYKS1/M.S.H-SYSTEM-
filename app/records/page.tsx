'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { SidebarShell } from '@/components/SidebarShell';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export default function HealthRecordsMohPage() {
  const [visits, setVisits] = useState<any[]>([]);
  const [stock, setStock] = useState<any[]>([]);
  const [mohTab, setMohTab] = useState<'705' | '717' | '711'>('705');
  const [period, setPeriod] = useState<'all' | 'today' | 'month' | 'custom'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    Promise.all([
      supabase.from('hospital_visits').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.from('hospital_stock').select('*'),
    ]).then(([v, s]) => {
      if (v.data) setVisits(v.data);
      if (s.data) setStock(s.data);
    });
  }, []);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthStr = now.toISOString().slice(0, 7);

  const filtered = visits.filter((v) => {
    const d = (v.created_at || '').slice(0, 10);
    if (period === 'today') return d === todayStr;
    if (period === 'month') return d.startsWith(monthStr);
    if (period === 'custom') {
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
    }
    return true;
  });

  const completed = filtered.filter((v) => v.status === 'completed' || v.status === 'discharged');
  const admittedCnt = filtered.filter((v) => v.status === 'admitted').length;
  const dischargedCnt = filtered.filter((v) => v.status === 'discharged').length;
  const cashRev = completed.filter((v) => !(v.payment_mode || '').includes('SHA')).reduce((a, b) => a + Number(b.total_amount || 0), 0);
  const shaRev = completed.filter((v) => (v.payment_mode || '').includes('SHA')).reduce((a, b) => a + Number(b.total_amount || 0), 0);
  const lowStock = stock.filter((s) => Number(s.quantity || 0) < 20).length;

  const dxCounts: Record<string, number> = {};
  filtered.forEach((v) => {
    if (v.diagnosis && v.diagnosis !== 'Pending Investigation') {
      const k = (v.icd10_code ? v.icd10_code + ' : ' : '') + v.diagnosis;
      dxCounts[k] = (dxCounts[k] || 0) + 1;
    }
  });
  const topDx = Object.entries(dxCounts).sort((a, b) => b[1] - a[1]);

  const downloadBlob = (content: string, mime: string, filename: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const rows = [['Diagnosis / Indicator', 'Count / Value']];
    if (mohTab === '705') topDx.forEach(([dx, cnt]) => rows.push([`"${dx.replace(/"/g, '""')}"`, String(cnt)]));
    else if (mohTab === '717') {
      rows.push(['Total Visits', String(filtered.length)], ['Cash & M-Pesa Revenue (KES)', String(cashRev)], ['SHA & Insurance Claims (KES)', String(shaRev)], ['Total Revenue (KES)', String(cashRev + shaRev)]);
    } else {
      rows.push(['Total Outpatient & Inpatient Visits', String(filtered.length)], ['Active Ward Admissions', String(admittedCnt)], ['Completed Discharges', String(dischargedCnt)], ['Low Stock Items (<20)', String(lowStock)]);
    }
    const csv = rows.map((r) => r.join(',')).join('\r\n');
    downloadBlob(csv, 'text/csv;charset=utf-8;', `MSH_MOH_${mohTab}_${todayStr}.csv`);
  };

  const handleExportWord = () => {
    const title = mohTab === '705' ? 'MOH 705A/B MORBIDITY SURVEILLANCE' : mohTab === '717' ? 'MOH 717 WORKLOAD & REVENUE' : 'MOH 711 INTEGRATED SUMMARY';
    const lines = [
      'MWINGI SPECIALIST HOSPITAL',
      `OFFICIAL ${title} REPORT`,
      `Reporting Period: ${period.toUpperCase()} | Generated: ${new Date().toLocaleString('en-KE')}`,
      '------------------------------------------------------------',
      `Total Visits: ${filtered.length} | Active Admissions: ${admittedCnt} | Discharges: ${dischargedCnt}`,
      `Cash / M-Pesa Revenue: KES ${cashRev.toLocaleString()} | SHA / Insurance: KES ${shaRev.toLocaleString()}`,
      '------------------------------------------------------------',
      'DIAGNOSIS / INDICATOR BREAKDOWN:',
      ...(topDx.length ? topDx.map(([dx, cnt], i) => `${i + 1}. ${dx}  --->  ${cnt} case(s)`) : ['No confirmed diagnoses recorded for this period.']),
    ];
    downloadBlob(lines.join('\r\n'), 'application/msword;charset=utf-8;', `MSH_MOH_${mohTab}_${todayStr}.doc`);
  };

  const h = React.createElement;
  const kpis = [
    ['Total Visits Recorded', filtered.length, '#0f172a', '#f8fafc'],
    ['Cash / M-Pesa Collected', 'KES ' + cashRev.toLocaleString(), '#047857', '#ecfdf5'],
    ['SHA / Insurance Claims', 'KES ' + shaRev.toLocaleString(), '#0369a1', '#f0f9ff'],
    ['Active Ward Admissions', admittedCnt + ' (' + dischargedCnt + ' Discharged)', '#b45309', '#fffbeb'],
  ];

  return h(SidebarShell, null, h('div', { style: { padding: '16px', maxWidth: '1400px', margin: '0 auto', fontFamily: 'Segoe UI, Arial, sans-serif' } },
    h('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' } },
      h('div', null,
        h('h1', { style: { fontSize: '19px', fontWeight: 800, color: '#14532d', margin: 0 } }, 'Health Records & Official MOH Reporting'),
        h('div', { style: { fontSize: '12px', color: '#475569' } }, 'Mwingi Specialist Hospital • DHIS2 / KHIS Export Suite')
      ),
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
        h('button', { type: 'button', onClick: () => window.print(), style: { backgroundColor: '#14532d', color: '#fff', border: 'none', padding: '8px 13px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' } }, 'Print / Save PDF'),
        h('button', { type: 'button', onClick: handleExportWord, style: { backgroundColor: '#1d4ed8', color: '#fff', border: 'none', padding: '8px 13px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' } }, 'Export Word (.doc)'),
        h('button', { type: 'button', onClick: handleExportCsv, style: { backgroundColor: '#d97706', color: '#fff', border: 'none', padding: '8px 13px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' } }, 'Export Excel / CSV')
      )
    ),

    h('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px', marginBottom: '12px' } },
      h('div', { style: { display: 'flex', gap: '6px' } },
        [['705', 'MOH 705A/B Morbidity'], ['717', 'MOH 717 Workload & Revenue'], ['711', 'MOH 711 Integrated Summary']].map(([k, lbl]: any) =>
          h('button', { key: k, type: 'button', onClick: () => setMohTab(k), style: { padding: '7px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 700, cursor: 'pointer', backgroundColor: mohTab === k ? '#14532d' : '#fff', color: mohTab === k ? '#fff' : '#1e293b' } }, lbl)
        )
      ),
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' } },
        h('select', { value: period, onChange: (e: any) => setPeriod(e.target.value), style: { padding: '6px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12px' } },
          h('option', { value: 'all' }, 'All Time'),
          h('option', { value: 'today' }, 'Today'),
          h('option', { value: 'month' }, 'This Month'),
          h('option', { value: 'custom' }, 'Custom Date Range')
        ),
        period === 'custom' && h('input', { type: 'date', value: fromDate, onChange: (e: any) => setFromDate(e.target.value), style: { padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' } }),
        period === 'custom' && h('input', { type: 'date', value: toDate, onChange: (e: any) => setToDate(e.target.value), style: { padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' } })
      )
    ),
    h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', marginBottom: '14px' } },
      kpis.map(([title, val, col, bg]: any) => h('div', { key: title, style: { backgroundColor: bg, border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
        h('div', { style: { fontSize: '11px', fontWeight: 700, color: '#64748b' } }, title),
        h('div', { style: { fontSize: '19px', fontWeight: 800, color: col, marginTop: '4px' } }, val)
      ))
    ),
    h('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' } },
      h('div', { style: { fontSize: '14px', fontWeight: 800, marginBottom: '10px', color: '#14532d' } },
        mohTab === '705' ? 'MOH 705 Outpatient & Inpatient Disease Surveillance (WHO ICD 11)' : mohTab === '717' ? 'MOH 717 Monthly Service Workload & Revenue Summary' : 'MOH 711 Integrated Facility Summary'
      ),
      mohTab === '705'
        ? (topDx.length === 0 ? h('div', { style: { color: '#94a3b8', fontSize: '12px' } }, 'No confirmed diagnoses recorded for selected period.')
          : h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' } },
              h('thead', null, h('tr', { style: { backgroundColor: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' } }, ['WHO ICD 11 Diagnosis', 'Total Cases'].map((hd) => h('th', { key: hd, style: { padding: '8px' } }, hd)))),
              h('tbody', null, topDx.map(([dx, cnt]) => h('tr', { key: dx, style: { borderBottom: '1px solid #f1f5f9' } },
                h('td', { style: { padding: '8px', fontWeight: 700 } }, dx),
                h('td', { style: { padding: '8px', fontWeight: 800, color: '#047857' } }, cnt)
              )))
            ))
        : h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' } },
            h('thead', null, h('tr', { style: { backgroundColor: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' } }, ['MOH Indicator', 'Figure'].map((hd) => h('th', { key: hd, style: { padding: '8px' } }, hd)))),
            h('tbody', null, (mohTab === '717'
              ? [['Total Patient Visits', filtered.length], ['Completed & Discharged Visits', completed.length], ['Cash & M-Pesa Revenue', 'KES ' + cashRev.toLocaleString()], ['SHA & Insurance Claims', 'KES ' + shaRev.toLocaleString()], ['Combined Gross Revenue', 'KES ' + (cashRev + shaRev).toLocaleString()]]
              : [['Total Facility Encounters', filtered.length], ['Currently Admitted Inpatients', admittedCnt], ['Total Inpatient Discharges', dischargedCnt], ['Pharmacy / Store Low Stock Alerts (<20)', lowStock + ' items']]
            ).map(([ind, fig]: any) => h('tr', { key: ind, style: { borderBottom: '1px solid #f1f5f9' } },
              h('td', { style: { padding: '8px', fontWeight: 700 } }, ind),
              h('td', { style: { padding: '8px', fontWeight: 800, color: '#047857' } }, fig)
            )))
          )
    )
  ));
}

