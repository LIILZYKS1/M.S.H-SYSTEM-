'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { SidebarShell } from '@/components/SidebarShell';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export default function CashierPatientBillsPage() {
  const [visits, setVisits] = useState<any[]>([]);
  const [billFilter, setBillFilter] = useState<'all' | 'opd' | 'ipd' | 'paid'>('all');
  const [searchQ, setSearchQ] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [payMethod, setPayMethod] = useState('M-Pesa');
  const [mpesaRef, setMpesaRef] = useState('');
  const [discount, setDiscount] = useState(0);
  const [backdate, setBackdate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const loadVisits = async () => {
    const { data } = await supabase.from('hospital_visits').select('*').order('created_at', { ascending: false }).limit(300);
    if (data) setVisits(data);
  };
  useEffect(() => { loadVisits(); }, []);

  const isPaid = (v: any) => v.status === 'completed' || (v.nursing_notes || '').includes('SETTLED_DATE:');
  const isInpatient = (v: any) => Boolean(v.ward_name || v.admission_no || v.status === 'admitted' || v.status === 'discharged');

  const filteredBills = visits.filter((v) => {
    const paid = isPaid(v);
    const ipd = isInpatient(v);
    if (billFilter === 'paid' && !paid) return false;
    if (billFilter !== 'paid' && paid) return false;
    if (billFilter === 'opd' && ipd) return false;
    if (billFilter === 'ipd' && !ipd) return false;
    if (searchQ.trim()) {
      const q = searchQ.toLowerCase();
      return (v.patient_name || '').toLowerCase().includes(q) || (v.patient_no || '').toLowerCase().includes(q) || (v.admission_no || '').toLowerCase().includes(q);
    }
    return true;
  });

  const items = selected && Array.isArray(selected.itemized_bill) && selected.itemized_bill.length > 0
    ? selected.itemized_bill
    : selected ? [{ dept: isInpatient(selected) ? 'Inpatient' : 'Outpatient', item: 'Consultation & Clinical Services', qty: 1, price: Number(selected.total_amount || 0) }] : [];
  const gross = Number(selected?.total_amount || 0);
  const netPayable = Math.max(0, gross + (-1 * Number(discount || 0)));

  const handleFinalizeBill = async (e: any) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    const chosenDate = backdate || new Date().toISOString().slice(0, 10);
    const modeLabel = payMethod + (mpesaRef.trim() ? ' (' + mpesaRef.trim().toUpperCase() + ')' : '');
    const queuedDate = (selected.created_at || '').slice(0, 10);
    const auditLine = `[SETTLED_DATE:${chosenDate}] Queued:${queuedDate} | Paid KES ${netPayable} via ${modeLabel}`;
    const nextNotes = [selected.nursing_notes, auditLine].filter(Boolean).join('\n');
    const nextStatus = selected.status === 'admitted' ? 'discharged' : 'completed';

    const { error } = await supabase.from('hospital_visits').update({
      payment_mode: modeLabel,
      total_amount: netPayable,
      status: nextStatus,
      nursing_notes: nextNotes,
    }).eq('id', selected.id);

    if (!error) {
      const rcpNo = 'RCP-' + Date.now().toString().slice(-6);
      await supabase.from('invoices').insert([{
        patient_name: selected.patient_name,
        description: `${isInpatient(selected) ? 'Inpatient' : 'Outpatient'} Bill (Queued: ${queuedDate}, Finalized: ${chosenDate})`,
        amount: netPayable,
        payment_method: modeLabel,
        mpesa_ref: mpesaRef.trim().toUpperCase(),
        status: 'PAID',
        receipt_number: rcpNo,
        paid_at: chosenDate + 'T12:00:00Z',
      }]);
      setSaving(false);
      alert(`Bill finalized for ${selected.patient_name} on ${chosenDate} (KES ${netPayable.toLocaleString()}).`);
      setSelected(null); setMpesaRef(''); setDiscount(0);
      loadVisits();
    } else {
      setSaving(false);
      alert(error.message);
    }
  };

  const h = React.createElement;
  const tabs: Array<[any, string]> = [['all', 'All Pending'], ['opd', 'Outpatient Bills'], ['ipd', 'Inpatient Bills'], ['paid', 'Settled / Paid']];

  return h(SidebarShell, null,
    h('div', { style: { padding: '14px 16px', maxWidth: '1440px', margin: '0 auto', fontFamily: 'Segoe UI, Arial, sans-serif' } },
      h('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' } },
        h('div', null,
          h('h1', { style: { fontSize: '19px', fontWeight: 800, color: '#14532d', margin: 0 } }, 'Cashier POS & Patient Bills Tracker'),
          h('div', { style: { fontSize: '12px', color: '#475569' } }, 'Track Outpatient & Inpatient Bills • Preserve Queue Date • Backdate & Finalize Discharge Bills')
        ),
        h('input', { value: searchQ, onChange: (e: any) => setSearchQ(e.target.value), placeholder: 'Search patient, MSH No, or IPN...', style: { padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', minWidth: '240px' } })
      ),
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' } },
        tabs.map(([k, lbl]) => h('button', { key: k, type: 'button', onClick: () => { setBillFilter(k); setSelected(null); }, style: { padding: '7px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 700, cursor: 'pointer', backgroundColor: billFilter === k ? '#14532d' : '#fff', color: billFilter === k ? '#fff' : '#1e293b' } }, lbl))
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: selected ? '360px 1fr' : '1fr', gap: '12px' } },
        h('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', maxHeight: '72vh', overflowY: 'auto' } },
          filteredBills.length === 0 ? h('div', { style: { color: '#94a3b8', fontSize: '12px', textAlign: 'center', padding: '20px' } }, 'No patient bills in this category.')
          : filteredBills.map((v) => {
              const qDate = (v.created_at || '').slice(0, 10);
              const ipd = isInpatient(v);
              return h('div', { key: v.id, onClick: () => { setSelected(v); setPayMethod(v.payment_mode || 'M-Pesa'); setBackdate(new Date().toISOString().slice(0, 10)); }, style: { padding: '10px', borderRadius: '8px', cursor: 'pointer', marginBottom: '7px', border: selected?.id === v.id ? '2px solid #047857' : '1px solid #e2e8f0', backgroundColor: selected?.id === v.id ? '#ecfdf5' : '#f8fafc' } },
                h('div', { style: { display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '13px' } },
                  h('span', null, v.patient_name),
                  h('span', { style: { fontSize: '10px', padding: '2px 6px', borderRadius: '5px', backgroundColor: ipd ? '#fef3c7' : '#e0f2fe', color: ipd ? '#92400e' : '#075985' } }, ipd ? 'INPATIENT' : 'OUTPATIENT')
                ),
                h('div', { style: { fontSize: '11px', color: '#475569', marginTop: '3px' } }, `Queued: ${qDate} • Status: ${(v.status || '').toUpperCase()}`),
                h('div', { style: { fontSize: '12px', fontWeight: 800, color: '#047857', marginTop: '3px' } }, `Bill: KES ${Number(v.total_amount || 0).toLocaleString()} (${v.payment_mode || 'Cash'})`)
              );
            })
        ),

        selected && h('form', { onSubmit: handleFinalizeBill, style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' } },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: '8px', marginBottom: '10px' } },
            h('div', null,
              h('div', { style: { fontWeight: 800, fontSize: '15px' } }, 'MWINGI SPECIALIST HOSPITAL — PATIENT BILL'),
              h('div', { style: { fontSize: '11px', color: '#475569' } }, `${selected.patient_name} • Queued Date: ${(selected.created_at || '').slice(0, 10)} • ${selected.ward_name || 'Outpatient'}`)
            ),
            h('button', { type: 'button', onClick: () => window.print(), style: { backgroundColor: '#1e293b', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' } }, 'Print Bill / Receipt')
          ),
          h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '12px' } },
            h('thead', null, h('tr', { style: { backgroundColor: '#f1f5f9', textAlign: 'left' } }, ['Dept', 'Service / Item', 'Qty', 'Amount (KES)'].map((hd) => h('th', { key: hd, style: { padding: '7px' } }, hd)))),
            h('tbody', null, items.map((it: any, idx: number) => h('tr', { key: idx, style: { borderBottom: '1px solid #e2e8f0' } },
              h('td', { style: { padding: '7px', fontWeight: 700, color: '#0369a1' } }, it.dept || 'Clinical'),
              h('td', { style: { padding: '7px' } }, it.item),
              h('td', { style: { padding: '7px' } }, it.qty || 1),
              h('td', { style: { padding: '7px', fontWeight: 700 } }, Number(it.price || 0).toLocaleString())
            )))
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '12px' } },
            h('div', null,
              h('label', { style: { fontSize: '11px', fontWeight: 700, color: '#b45309' } }, 'Finalize / Discharge Date (Backdate)'),
              h('input', { type: 'date', value: backdate, onChange: (e: any) => setBackdate(e.target.value), style: { width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '3px' } })
            ),
            h('div', null,
              h('label', { style: { fontSize: '11px', fontWeight: 700 } }, 'Payment Mode'),
              h('select', { value: payMethod, onChange: (e: any) => setPayMethod(e.target.value), style: { width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '3px' } },
                ['M-Pesa', 'Cash', 'SHA / NHIF', 'Insurance / Credit'].map((m) => h('option', { key: m, value: m }, m))
              )
            ),
            h('div', null,
              h('label', { style: { fontSize: '11px', fontWeight: 700 } }, 'M-Pesa / Claim Ref'),
              h('input', { value: mpesaRef, onChange: (e: any) => setMpesaRef(e.target.value), placeholder: 'e.g. QK89X2...', style: { width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '3px' } })
            ),
            h('div', null,
              h('label', { style: { fontSize: '11px', fontWeight: 700 } }, 'Discount / Waiver (KES)'),
              h('input', { type: 'number', min: 0, value: discount || '', onChange: (e: any) => setDiscount(Number(e.target.value)), style: { width: '100%', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '3px' } })
            )
          ),
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            h('div', { style: { fontSize: '16px', fontWeight: 800, color: '#047857' } }, `Net Payable: KES ${netPayable.toLocaleString()}`),
            !isPaid(selected) && h('button', { type: 'submit', disabled: saving, style: { backgroundColor: '#14532d', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: 800, cursor: 'pointer' } }, saving ? 'Finalizing...' : `Finalize & Settle (${backdate})`)
          )
        )
      )
    )
  );
}
