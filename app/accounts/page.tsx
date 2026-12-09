'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { SidebarShell } from '@/components/SidebarShell';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export default function CashierAccountsPage() {
  const [queue, setQueue] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [payMethod, setPayMethod] = useState('M-Pesa');
  const [mpesaRef, setMpesaRef] = useState('');
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadBills = async () => {
    const { data } = await supabase.from('hospital_visits').select('*').in('status', ['accounts', 'discharge', 'discharged', 'admitted']).order('created_at', { ascending: true });
    if (data) setQueue(data.filter((v: any) => v.status !== 'admitted' || Number(v.total_amount || 0) > 0));
  };
  useEffect(() => { loadBills(); }, []);

  const items = selected && Array.isArray(selected.itemized_bill) && selected.itemized_bill.length > 0
    ? selected.itemized_bill
    : selected ? [{ dept: 'Hospital Services', item: 'Consolidated Clinical & Consultation Bill', qty: 1, price: Number(selected.total_amount || 0) }] : [];
  const gross = Number(selected?.total_amount || 0);
  const netPayable = Math.max(0, gross - Number(discount || 0));

  const settleBill = async (e: any) => {
    e.preventDefault();
    if (!selected) return;
    setLoading(true);
    const { error } = await supabase.from('hospital_visits').update({
      payment_mode: payMethod + (mpesaRef.trim() ? ' (' + mpesaRef.trim().toUpperCase() + ')' : ''),
      total_amount: netPayable, status: 'completed',
    }).eq('id', selected.id);
    setLoading(false);
    if (!error) { alert('Payment of KES ' + netPayable.toLocaleString() + ' confirmed! Patient automatically checked out.'); setSelected(null); setMpesaRef(''); setDiscount(0); loadBills(); }
    else { alert(error.message); }
  };

  return React.createElement(SidebarShell, null, React.createElement('div', { style: { padding: '12px 16px', maxWidth: '1440px', margin: '0 auto' } },
    React.createElement('h1', { style: { fontSize: '18px', fontWeight: 800, marginBottom: '10px' } }, 'Accounts, Itemized Cashier & Auto Check-Out (' + queue.length + ' Bills)'),
    React.createElement('div', { style: { display: 'grid', gridTemplateColumns: selected ? '300px 1fr' : '1fr', gap: '12px' } },
      React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
        queue.length === 0 ? React.createElement('div', { style: { color: '#94a3b8', fontSize: '12px' } }, 'No pending bills at cashier.')
        : queue.map((v) => React.createElement('div', { key: v.id, onClick: () => { setSelected(v); setPayMethod(v.payment_mode || 'M-Pesa'); }, style: { padding: '9px', borderRadius: '7px', cursor: 'pointer', marginBottom: '6px', border: selected?.id === v.id ? '2px solid #047857' : '1px solid #e2e8f0', backgroundColor: selected?.id === v.id ? '#ecfdf5' : '#f8fafc' } },
            React.createElement('div', { style: { fontWeight: 700, fontSize: '12px' } }, v.patient_name),
            React.createElement('div', { style: { fontSize: '11px', color: '#047857', fontWeight: 800 } }, 'Bill: KES ' + Number(v.total_amount || 0).toLocaleString() + ' • ' + (v.payment_mode || 'Cash'))
          ))
      ),
      selected && React.createElement('form', { onSubmit: settleBill, style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' } },
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: '8px', marginBottom: '10px' } },
          React.createElement('div', null,
            React.createElement('strong', { style: { fontSize: '15px' } }, 'MWINGI SPECIALIST HOSPITAL — ITEMIZED INVOICE'),
            React.createElement('div', { style: { fontSize: '11px', color: '#475569' } }, 'Patient: ' + selected.patient_name + ' • No: ' + (selected.patient_no || selected.id.slice(0, 8)))
          ),
          React.createElement('button', { type: 'button', onClick: () => window.print(), style: { backgroundColor: '#1e293b', color: '#fff', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 700 } }, '🖨️ Print Receipt')
        ),
        React.createElement('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '10px' } },
          React.createElement('thead', null, React.createElement('tr', { style: { backgroundColor: '#f1f5f9', textAlign: 'left' } },
            ['Department', 'Service / Drug Description', 'Qty', 'Amount (KES)'].map((h) => React.createElement('th', { key: h, style: { padding: '6px 8px' } }, h))
          )),
          React.createElement('tbody', null, items.map((it: any, i: number) => React.createElement('tr', { key: i, style: { borderBottom: '1px solid #e2e8f0' } },
            React.createElement('td', { style: { padding: '6px 8px', fontWeight: 700, color: '#0369a1' } }, it.dept),
            React.createElement('td', { style: { padding: '6px 8px' } }, it.item),
            React.createElement('td', { style: { padding: '6px 8px' } }, it.qty),
            React.createElement('td', { style: { padding: '6px 8px', fontWeight: 700 } }, Number(it.price || 0).toLocaleString())
          )))
        ),
        React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 0.8fr auto', gap: '8px', alignItems: 'end', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '8px' } },
          React.createElement('div', null, React.createElement('label', { style: { fontSize: '11px', fontWeight: 700, display: 'block' } }, 'Payment Mode'),
            React.createElement('select', { value: payMethod, onChange: (e: any) => setPayMethod(e.target.value), style: { width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 700 } },
              ['M-Pesa', 'Cash', 'SHA Claim', 'Insurance / Corporate'].map((m) => React.createElement('option', { key: m, value: m }, m))
            )
          ),
          React.createElement('div', null, React.createElement('label', { style: { fontSize: '11px', fontWeight: 700, display: 'block' } }, 'M-Pesa / SHA Ref Code'),
            React.createElement('input', { placeholder: 'e.g. QWE89RT12', value: mpesaRef, onChange: (e: any) => setMpesaRef(e.target.value), style: { width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' } })
          ),
          React.createElement('div', null, React.createElement('label', { style: { fontSize: '11px', fontWeight: 700, display: 'block' } }, 'Discount (KES)'),
            React.createElement('input', { type: 'number', min: 0, value: discount, onChange: (e: any) => setDiscount(Number(e.target.value)), style: { width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', boxSizing: 'border-box' } })
          ),
          React.createElement('button', { type: 'submit', disabled: loading, style: { backgroundColor: '#047857', color: '#fff', padding: '8px 16px', borderRadius: '7px', fontSize: '12px', fontWeight: 800 } }, loading ? '...' : '✓ Receive KES ' + netPayable.toLocaleString() + ' & Check Out')
        )
      )
    )
  ));
}

