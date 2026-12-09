'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { SidebarShell } from '@/components/SidebarShell';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export default function HospitalAccountingLedgerPage() {
  const [visits, setVisits] = useState<any[]>([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL');

  useEffect(() => {
    supabase.from('hospital_visits').select('*').order('created_at', { ascending: false }).limit(500).then(({ data }) => {
      if (data) setVisits(data);
    });
  }, []);

  const getEffectiveDate = (v: any) => {
    const m = (v.nursing_notes || '').match(/SETTLED_DATE:(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : (v.created_at || '').slice(0, 10);
  };

  const settled = visits.filter((v) => v.status === 'completed' || (v.nursing_notes || '').includes('SETTLED_DATE:'));
  const pendingReceivables = visits.filter((v) => v.status !== 'completed' && !(v.nursing_notes || '').includes('SETTLED_DATE:') && Number(v.total_amount || 0) > 0);

  const ledgerRows = settled.filter((v) => {
    const d = getEffectiveDate(v);
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    if (modeFilter !== 'ALL' && !(v.payment_mode || '').toLowerCase().includes(modeFilter.toLowerCase())) return false;
    return true;
  });

  const sumBy = (kw: string) => ledgerRows.filter((v) => (v.payment_mode || '').toLowerCase().includes(kw)).reduce((s, v) => s + Number(v.total_amount || 0), 0);
  const totalCollected = ledgerRows.reduce((s, v) => s + Number(v.total_amount || 0), 0);
  const mpesaTotal = sumBy('mpesa') + sumBy('m-pesa');
  const cashTotal = sumBy('cash');
  const shaTotal = sumBy('sha') + sumBy('nhif') + sumBy('insurance') + sumBy('credit');
  const unbilledTotal = pendingReceivables.reduce((s, v) => s + Number(v.total_amount || 0), 0);


  const exportLedgerCsv = () => {
    const rows = [['Settled Date', 'Queued Date', 'Patient Name', 'Department', 'Payment Mode', 'Amount (KES)']];
    ledgerRows.forEach((v) => rows.push([getEffectiveDate(v), (v.created_at || '').slice(0, 10), `"${(v.patient_name || '').replace(/"/g, '""')}"`, v.ward_name ? 'Inpatient' : 'Outpatient', v.payment_mode || 'Cash', String(v.total_amount || 0)]));
    const blob = new Blob([rows.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'MSH_Accounting_Ledger.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  const h = React.createElement;
  const cards = [
    ['Total Settled Revenue', 'KES ' + totalCollected.toLocaleString(), '#047857', '#ecfdf5'],
    ['M-Pesa Collections', 'KES ' + mpesaTotal.toLocaleString(), '#0369a1', '#f0f9ff'],
    ['Cash Collections', 'KES ' + cashTotal.toLocaleString(), '#14532d', '#f0fdf4'],
    ['SHA / Insurance Claims', 'KES ' + shaTotal.toLocaleString(), '#7c2d12', '#fff7ed'],
    ['Unsettled Bills (OPD + IPD)', 'KES ' + unbilledTotal.toLocaleString(), '#991b1b', '#fef2f2'],
  ];

  return h(SidebarShell, null,
    h('div', { style: { padding: '14px 16px', maxWidth: '1440px', margin: '0 auto', fontFamily: 'Segoe UI, Arial, sans-serif' } },
      h('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' } },
        h('div', null,
          h('h1', { style: { fontSize: '19px', fontWeight: 800, color: '#14532d', margin: 0 } }, 'Hospital Accounting & Financial Ledger'),
          h('div', { style: { fontSize: '12px', color: '#475569' } }, 'Back-Office Revenue Reconciliation • Backdated Discharge Ledger • Unsettled Receivables')
        ),
        h('div', { style: { display: 'flex', gap: '8px' } },
          h('button', { type: 'button', onClick: () => window.print(), style: { backgroundColor: '#14532d', color: '#fff', border: 'none', padding: '8px 13px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' } }, 'Print Statement'),
          h('button', { type: 'button', onClick: exportLedgerCsv, style: { backgroundColor: '#d97706', color: '#fff', border: 'none', padding: '8px 13px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' } }, 'Export Ledger CSV')
        )
      ),

      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '12px' } },
        h('span', { style: { fontSize: '12px', fontWeight: 700 } }, 'Settled Date From:'),
        h('input', { type: 'date', value: fromDate, onChange: (e: any) => setFromDate(e.target.value), style: { padding: '6px 9px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' } }),
        h('span', { style: { fontSize: '12px', fontWeight: 700 } }, 'To:'),
        h('input', { type: 'date', value: toDate, onChange: (e: any) => setToDate(e.target.value), style: { padding: '6px 9px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' } }),
        h('select', { value: modeFilter, onChange: (e: any) => setModeFilter(e.target.value), style: { padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' } },
          ['ALL', 'M-Pesa', 'Cash', 'SHA', 'Insurance'].map((m) => h('option', { key: m, value: m }, m === 'ALL' ? 'All Payment Modes' : m))
        )
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginBottom: '14px' } },
        cards.map(([lbl, val, col, bg]: any) => h('div', { key: lbl, style: { backgroundColor: bg, border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
          h('div', { style: { fontSize: '11px', fontWeight: 700, color: '#64748b' } }, lbl),
          h('div', { style: { fontSize: '17px', fontWeight: 800, color: col, marginTop: '4px' } }, val)
        ))
      ),
      h('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px', overflowX: 'auto' } },
        h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' } },
          h('thead', null, h('tr', { style: { backgroundColor: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' } }, ['Settled / Backdated', 'Queued Date', 'Patient Name', 'Type', 'Payment Mode', 'Amount (KES)'].map((hd) => h('th', { key: hd, style: { padding: '8px' } }, hd)))),
          h('tbody', null, ledgerRows.length === 0 ? h('tr', null, h('td', { colSpan: 6, style: { padding: '20px', textAlign: 'center', color: '#94a3b8' } }, 'No settled transactions match filter.'))
            : ledgerRows.map((v) => h('tr', { key: v.id, style: { borderBottom: '1px solid #f1f5f9' } },
                h('td', { style: { padding: '8px', fontWeight: 700, color: '#047857' } }, getEffectiveDate(v)),
                h('td', { style: { padding: '8px', color: '#64748b' } }, (v.created_at || '').slice(0, 10)),
                h('td', { style: { padding: '8px', fontWeight: 700 } }, v.patient_name),
                h('td', { style: { padding: '8px' } }, v.ward_name ? 'Inpatient (' + v.ward_name + ')' : 'Outpatient'),
                h('td', { style: { padding: '8px' } }, v.payment_mode || 'Cash'),
                h('td', { style: { padding: '8px', fontWeight: 800 } }, Number(v.total_amount || 0).toLocaleString())
              ))
          )
        )
      )
    )
  );
}
