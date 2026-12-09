'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export default function AmbulanceDeskPage() {
  const [trips, setTrips] = useState<any[]>([]);
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [tripType, setTripType] = useState('Incoming Emergency Pickup');
  const [route, setRoute] = useState('');
  const [crew, setCrew] = useState('');
  const [fee, setFee] = useState(3500);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [loading, setLoading] = useState(false);
  const fetchTrips = async () => {
    const { data } = await supabase.from('hospital_visits').select('*').ilike('chief_complaint', '[AMBULANCE]%').order('created_at', { ascending: false }).limit(50);
    if (data) setTrips(data);
  };
  useEffect(() => { fetchTrips(); }, []);
  const handleDispatch = async (e: any) => {
    e.preventDefault();
    if (!patientName.trim() || !route.trim()) return;
    setLoading(true);
    const nextStatus = tripType.includes('Incoming') ? 'triage' : 'accounts';
    const { error } = await supabase.from('hospital_visits').insert([{
      patient_name: patientName.trim(),
      patient_phone: phone.trim(),
      payment_mode: paymentMode,
      chief_complaint: `[AMBULANCE] ${tripType}: ${route.trim()} (Crew: ${crew.trim() || 'On-Duty'})`,
      total_amount: Number(fee || 0),
      status: nextStatus,
    }]);
    setLoading(false);
    if (!error) {
      setPatientName(''); setPhone(''); setRoute(''); setCrew(''); setFee(3500);
      fetchTrips();
    } else { alert(error.message); }
  };
  return React.createElement(React.Fragment, null,
    React.createElement('div', { className: 'p-6' },
      React.createElement('div', { className: 'mb-6 flex items-center justify-between border-b border-slate-200 pb-4' },
        React.createElement('div', null,
          React.createElement('h1', { className: 'text-2xl font-bold text-red-800' }, 'Ambulance & Emergency Dispatch'),
          React.createElement('p', { className: 'text-sm text-slate-500' }, 'Emergency Pickups, Inter-Facility Transfers (Kitui / Machakos / Nairobi) & Billing')
        ),
        React.createElement('span', { className: 'rounded-full bg-red-100 px-4 py-1 text-sm font-bold text-red-800' }, `Logged Trips: ${trips.length}`)
      ),
      React.createElement('div', { className: 'grid grid-cols-1 gap-6 lg:grid-cols-3' },
        React.createElement('form', { onSubmit: handleDispatch, className: 'space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm' },
          React.createElement('h2', { className: 'text-base font-bold text-slate-800' }, 'Log Ambulance Dispatch'),
          React.createElement('input', { type: 'text', required: true, placeholder: 'Patient Full Name *', value: patientName, onChange: (e: any) => setPatientName(e.target.value), className: 'w-full rounded border border-slate-300 p-2 text-xs' }),
          React.createElement('input', { type: 'text', placeholder: 'Caller / Next of Kin Phone', value: phone, onChange: (e: any) => setPhone(e.target.value), className: 'w-full rounded border border-slate-300 p-2 text-xs' }),
          React.createElement('select', { value: tripType, onChange: (e: any) => setTripType(e.target.value), className: 'w-full rounded border border-slate-300 p-2 text-xs' },
            React.createElement('option', { value: 'Incoming Emergency Pickup' }, 'Incoming Emergency Pickup (-> Desk 2 Triage)'),
            React.createElement('option', { value: 'Outgoing Hospital Referral' }, 'Outgoing Hospital Referral (-> Desk 13 Accounts)'),
            React.createElement('option', { value: 'Home Discharge Transfer' }, 'Home Discharge Transfer (-> Desk 13 Accounts)')
          ),
          React.createElement('input', { type: 'text', required: true, placeholder: 'Route (e.g., Kyuso -> Mwingi Specialist Hosp) *', value: route, onChange: (e: any) => setRoute(e.target.value), className: 'w-full rounded border border-slate-300 p-2 text-xs' }),
          React.createElement('input', { type: 'text', placeholder: 'Driver & EMT / Nurse Crew', value: crew, onChange: (e: any) => setCrew(e.target.value), className: 'w-full rounded border border-slate-300 p-2 text-xs' }),
          React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
            React.createElement('input', { type: 'number', placeholder: 'Fee (KES)', value: fee, onChange: (e: any) => setFee(Number(e.target.value)), className: 'rounded border border-slate-300 p-2 text-xs' }),
            React.createElement('select', { value: paymentMode, onChange: (e: any) => setPaymentMode(e.target.value), className: 'rounded border border-slate-300 p-2 text-xs' },
              React.createElement('option', { value: 'Cash' }, 'Cash / M-Pesa'),
              React.createElement('option', { value: 'SHA' }, 'SHA'),
              React.createElement('option', { value: 'Credit' }, 'Insurance / Credit')
            )
          ),
          React.createElement('button', { type: 'submit', disabled: loading, className: 'w-full rounded-lg bg-red-700 py-2.5 text-xs font-bold text-white hover:bg-red-800' }, loading ? 'Dispatching...' : 'Dispatch & Log Ambulance Trip')
        ),
        React.createElement('div', { className: 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2' },
          React.createElement('h2', { className: 'mb-3 text-base font-bold text-slate-800' }, 'Ambulance Trip Log'),
          trips.length === 0 ? React.createElement('p', { className: 'py-8 text-center text-xs text-slate-400' }, 'No ambulance dispatches recorded yet.')
          : React.createElement('div', { className: 'space-y-2.5' }, trips.map((t) =>
              React.createElement('div', { key: t.id, className: 'flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs' },
                React.createElement('div', null,
                  React.createElement('div', { className: 'font-bold text-slate-900' }, `${t.patient_name} (${t.patient_phone || 'No Tel'})`),
                  React.createElement('div', { className: 'mt-0.5 text-slate-600' }, t.chief_complaint),
                  React.createElement('div', { className: 'mt-0.5 text-[11px] text-slate-400' }, new Date(t.created_at).toLocaleString())
                ),
                React.createElement('div', { className: 'text-right' },
                  React.createElement('div', { className: 'font-bold text-red-800' }, `KES ${Number(t.total_amount || 0).toLocaleString()}`),
                  React.createElement('span', { className: 'rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700' }, t.status)
                )
              )
            ))
        )
      )
    )
  );
}


