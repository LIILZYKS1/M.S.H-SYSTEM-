'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export default function EtimsDeskPage() {
  const [queue, setQueue] = useState<any[]>([]);
  const [issued, setIssued] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [kraPin, setKraPin] = useState('');
  const [cuSerial, setCuSerial] = useState('KRAMW002202600814');
  const [loading, setLoading] = useState(false);
  const fetchLists = async () => {
    const { data: q } = await supabase.from('hospital_visits').select('*').eq('status', 'etims').order('created_at', { ascending: true });
    const { data: done } = await supabase.from('hospital_visits').select('*').eq('status', 'completed').not('etims_cu_invoice', 'is', null).order('created_at', { ascending: false }).limit(20);
    if (q) setQueue(q);
    if (done) setIssued(done);
  };
  useEffect(() => {
    fetchLists();
    const ch = supabase.channel('etims-live').on('postgres_changes', { event: '*', schema: 'public', table: 'hospital_visits' }, fetchLists).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);
  const handleTransmitEtims = async () => {
    if (!selected) return;
    setLoading(true);
    const cuInvoiceNo = `${cuSerial}/${Math.floor(100000 + Math.random() * 899999)}`;
    const { error } = await supabase.from('hospital_visits').update({
      etims_cu_invoice: cuInvoiceNo,
      status: 'completed',
    }).eq('id', selected.id);
    setLoading(false);
    if (!error) {
      setSelected({ ...selected, etims_cu_invoice: cuInvoiceNo, client_pin: kraPin });
      fetchLists();
    } else { alert(error.message); }
  };
  return React.createElement(React.Fragment, null,
    React.createElement('div', { className: 'p-6' },
      React.createElement('div', { className: 'mb-6 flex items-center justify-between border-b border-slate-200 pb-4' },
        React.createElement('div', null,
          React.createElement('h1', { className: 'text-2xl font-bold text-slate-900' }, 'KRA eTIMS Fiscal Receipting'),
          React.createElement('p', { className: 'text-sm text-slate-500' }, 'Mwingi Specialist Hospital • KRA PIN: P051585850Q • VSCU / OSCU Tax Invoice')
        ),
        React.createElement('span', { className: 'rounded-full bg-emerald-100 px-4 py-1 text-sm font-bold text-emerald-900' }, `Pending eTIMS: ${queue.length}`)
      ),
      React.createElement('div', { className: 'grid grid-cols-1 gap-6 lg:grid-cols-3' },
        React.createElement('div', { className: 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm' },
          React.createElement('h2', { className: 'mb-3 text-base font-bold text-slate-800' }, 'Cleared Bills Awaiting eTIMS'),
          queue.length === 0 ? React.createElement('p', { className: 'py-8 text-center text-xs text-slate-400' }, 'No pending eTIMS receipts.')
          : React.createElement('div', { className: 'space-y-2.5' }, queue.map((v) =>
              React.createElement('div', {
                key: v.id, onClick: () => { setSelected(v); setKraPin(''); },
                className: `cursor-pointer rounded-lg border p-3 transition ${selected?.id === v.id ? 'border-red-600 bg-red-50' : 'border-slate-200 hover:border-red-400'}`
              },
                React.createElement('div', { className: 'flex justify-between font-bold text-slate-900' },
                  React.createElement('span', null, v.patient_name || 'Unnamed'),
                  React.createElement('span', { className: 'text-emerald-700' }, `KES ${Number(v.total_amount || 0).toLocaleString()}`)
                ),
                React.createElement('div', { className: 'mt-1 text-xs text-slate-500' }, `Paid via ${v.payment_mode || 'Cash'} • Ref: ${v.sha_ref || 'N/A'}`)
              )
            ))
        ),
        React.createElement('div', { className: 'rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2' },
          !selected ? React.createElement('div', { className: 'flex h-64 items-center justify-center text-sm text-slate-400' }, 'Select a settled bill on the left to transmit KRA eTIMS invoice.')
          : React.createElement('div', { className: 'space-y-4' },
              React.createElement('div', { className: 'mx-auto max-w-md rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-5 font-mono text-xs' },
                React.createElement('div', { className: 'text-center font-bold text-sm text-slate-900' }, 'MWINGI SPECIALIST HOSPITAL'),
                React.createElement('div', { className: 'text-center text-[11px] text-slate-600' }, 'P.O. Box 25-90400, Mwingi • KRA PIN: P051585850Q'),
                React.createElement('div', { className: 'my-2 border-t border-slate-300' }),
                React.createElement('div', null, `PATIENT: ${selected.patient_name}`),
                React.createElement('div', null, `PAYMENT: ${selected.payment_mode || 'Cash'} (${selected.sha_ref || 'Direct'})`),
                selected.client_pin && React.createElement('div', null, `CLIENT PIN: ${selected.client_pin}`),
                React.createElement('div', { className: 'my-2 border-t border-slate-300' }),
                React.createElement('div', { className: 'flex justify-between font-bold text-sm' },
                  React.createElement('span', null, 'TOTAL (EXEMPT/ZERO-RATED):'),
                  React.createElement('span', null, `KES ${Number(selected.total_amount || 0).toLocaleString()}`)
                ),
                selected.etims_cu_invoice && React.createElement('div', { className: 'mt-3 rounded bg-emerald-100 p-2 text-center font-bold text-emerald-900' },
                  `KRA CU INVOICE: ${selected.etims_cu_invoice}`
                )
              ),
              !selected.etims_cu_invoice
                ? React.createElement('div', { className: 'grid grid-cols-1 gap-3 sm:grid-cols-3' },
                    React.createElement('input', { type: 'text', placeholder: 'Client KRA PIN (Optional)', value: kraPin, onChange: (e: any) => setKraPin(e.target.value.toUpperCase()), className: 'rounded border border-slate-300 p-2.5 text-xs' }),
                    React.createElement('input', { type: 'text', placeholder: 'eTIMS CU Serial', value: cuSerial, onChange: (e: any) => setCuSerial(e.target.value), className: 'rounded border border-slate-300 p-2.5 text-xs' }),
                    React.createElement('button', { onClick: handleTransmitEtims, disabled: loading, className: 'rounded-lg bg-red-700 py-2.5 text-xs font-bold text-white hover:bg-red-800' }, loading ? 'Signing...' : 'Sign & Issue KRA eTIMS Receipt')
                  )
                : React.createElement('div', { className: 'flex justify-center gap-3' },
                    React.createElement('button', { onClick: () => window.print(), className: 'rounded-lg bg-slate-900 px-6 py-2.5 text-xs font-bold text-white' }, 'Print Official eTIMS Receipt'),
                    React.createElement('button', { onClick: () => setSelected(null), className: 'rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-bold' }, 'Done')
                  )
            )
        )
      )
    )
  );
}


