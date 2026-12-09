'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const PROC_LIST = [
  { name: 'Wound Cleaning & Sterile Dressing', fee: 500 },
  { name: 'IV Cannulation & IV Fluid Setup', fee: 600 },
  { name: 'IM / IV Injection Administration', fee: 300 },
  { name: 'Nebulization Therapy (Salbutamol/Saline)', fee: 500 },
  { name: 'Minor Suturing / Laceration Repair', fee: 1500 },
  { name: 'Suture / Stitch Removal', fee: 400 },
  { name: 'Urinary Catheterization (Foleys)', fee: 1000 },
  { name: 'Incision & Drainage (Abscess I&D)', fee: 2000 },
  { name: 'POP / Orthopedic Splint Application', fee: 2500 },
  { name: '12-Lead ECG Recording', fee: 1000 },
];
export default function ProceduresPage() {
  const [queue, setQueue] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [procDone, setProcDone] = useState('');
  const [fee, setFee] = useState(500);
  const [nextStation, setNextStation] = useState('doctor');
  const [loading, setLoading] = useState(false);

  const loadQ = async () => {
    const { data } = await supabase.from('hospital_visits').select('*').eq('status', 'procedures').order('created_at', { ascending: true });
    if (data) setQueue(data);
  };
  useEffect(() => { loadQ(); }, []);

  const handleComplete = async (e: any) => {
    e.preventDefault();
    if (!selected || !procDone.trim()) return;
    setLoading(true);
    const feeNum = Number(fee || 0);
    const prevBill = Array.isArray(selected.itemized_bill) ? selected.itemized_bill : [];
    const { error } = await supabase.from('hospital_visits').update({
      procedures_ordered: procDone.trim(),
      itemized_bill: feeNum > 0 ? [...prevBill, { dept: 'Procedures', item: procDone.trim(), qty: 1, price: feeNum }] : prevBill,
      total_amount: Number(selected.total_amount || 0) + feeNum, status: nextStation,
    }).eq('id', selected.id);
    setLoading(false);
    if (!error) { setSelected(null); setProcDone(''); loadQ(); } else { alert(error.message); }
  };

  return React.createElement('div', { style: { padding: '12px 16px', maxWidth: '1440px', margin: '0 auto' } },
    React.createElement('h1', { style: { fontSize: '18px', fontWeight: 800, marginBottom: '10px' } }, 'Nursing Procedures & Minor Theatre (' + queue.length + ' Waiting)'),
    React.createElement('div', { style: { display: 'grid', gridTemplateColumns: selected ? '280px 1fr' : '1fr', gap: '12px' } },
      React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
        queue.length === 0 ? React.createElement('div', { style: { color: '#94a3b8', fontSize: '12px' } }, 'No patients waiting for procedures.')
        : queue.map((v) => React.createElement('div', { key: v.id, onClick: () => { setSelected(v); setProcDone(v.procedures_ordered || ''); }, style: { padding: '8px', borderRadius: '7px', cursor: 'pointer', marginBottom: '6px', border: selected?.id === v.id ? '2px solid #047857' : '1px solid #e2e8f0', backgroundColor: selected?.id === v.id ? '#ecfdf5' : '#f8fafc', fontSize: '12px', fontWeight: 700 } }, v.patient_name + (v.procedures_ordered ? ' • ' + v.procedures_ordered : '')))
      ),
      selected && React.createElement('form', { onSubmit: handleComplete, style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' } },
        React.createElement('div', { style: { fontWeight: 800, fontSize: '14px', marginBottom: '8px' } }, selected.patient_name + ' — Quick-Select Procedure'),
        React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '8px' } },
          PROC_LIST.map((p) => React.createElement('button', { key: p.name, type: 'button', onClick: () => { setProcDone(p.name); setFee(p.fee); }, style: { padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', fontSize: '11px', fontWeight: 600 } }, p.name + ' (KES ' + p.fee + ')'))
        ),
        React.createElement('input', { required: true, placeholder: 'Procedure performed & clinical notes...', value: procDone, onChange: (e: any) => setProcDone(e.target.value), style: { width: '100%', padding: '7px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12px', marginBottom: '8px', boxSizing: 'border-box' } }),
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
          React.createElement('div', { style: { display: 'flex', gap: '8px' } },
            React.createElement('input', { type: 'number', value: fee, onChange: (e: any) => setFee(Number(e.target.value)), style: { width: '90px', padding: '7px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12px' } }),
            React.createElement('select', { value: nextStation, onChange: (e: any) => setNextStation(e.target.value), style: { padding: '7px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 700 } },
              React.createElement('option', { value: 'doctor' }, 'Send to: Doctor'),
              React.createElement('option', { value: 'pharmacy' }, 'Send to: Pharmacy'),
              React.createElement('option', { value: 'accounts' }, 'Send to: Accounts')
            )
          ),
          React.createElement('button', { type: 'submit', disabled: loading, style: { backgroundColor: '#047857', color: '#fff', padding: '8px 16px', borderRadius: '7px', fontSize: '12px', fontWeight: 700 } }, 'Complete Procedure')
        )
      )
    )
  );
}
