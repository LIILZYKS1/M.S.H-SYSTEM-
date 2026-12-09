'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import HospitalPrintHeader from '@/components/HospitalPrintHeader';

export default function PatientsAndQueuePage() {
  const [tab, setTab] = useState<'register' | 'master' | 'queue'>('register');
  const [patients, setPatients] = useState<any[]>([]);
  const [activeVisits, setActiveVisits] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [queueFilter, setQueueFilter] = useState<'ALL' | 'triage' | 'doctor' | 'lab' | 'billing'>('ALL');
  const [loading, setLoading] = useState(false);

  // New Registration Form
  const [form, setForm] = useState({
    full_name: '',
    gender: 'Female',
    age: '',
    phone: '',
    residence: 'MWINGI CENTRAL',
    sha_number: '',
    nok_name: '',
    nok_phone: '',
    nok_relation: 'Spouse',
    pay_mode: 'SHA',
    scheme_name: 'SHA Social Health Authority',
    destination: 'triage',
    priority: 'Routine',
    consult_fee: 300,
    auto_queue: true,
  });

  // Returning Patient Quick Check-In Modal
  const [checkInPatient, setCheckInPatient] = useState<any | null>(null);
  const [ciPayMode, setCiPayMode] = useState('SHA');
  const [ciDestination, setCiDestination] = useState('triage');
  const [ciPriority, setCiPriority] = useState('Routine');
  const [ciFee, setCiFee] = useState(300);

  // Printable Queue Ticket
  const [ticketVisit, setTicketVisit] = useState<any | null>(null);

  const fetchAll = async () => {
    const { data: pData } = await supabase.from('patients').select('*').order('created_at', { ascending: false });
    if (pData) setPatients(pData);

    const { data: vData } = await supabase
      .from('hospital_visits')
      .select('*')
      .in('status', ['triage', 'doctor', 'lab', 'billing', 'pharmacy'])
      .order('created_at', { ascending: true });
    if (vData) setActiveVisits(vData);
  };

  useEffect(() => {
    fetchAll();
    const ch = supabase
      .channel('reg-queue-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hospital_visits' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patients' }, fetchAll)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const nextPatientNo = `MSH-${new Date().getFullYear()}-${String(patients.length + 1).padStart(4, '0')}`;

  const handleRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) return;
    setLoading(true);
    const cleanName = form.full_name.trim().toUpperCase();
    const { error } = await supabase.from('patients').insert([
      {
        full_name: cleanName,
        gender: form.gender,
        age: form.age,
        phone: form.phone.trim(),
        residence: form.residence.trim().toUpperCase(),
        sha_number: form.sha_number.trim(),
        nok_name: form.nok_name.trim().toUpperCase(),
        nok_phone: form.nok_phone.trim(),
        nok_relation: form.nok_relation,
      },
    ]);

    if (error) {
      setLoading(false);
      alert('Error registering patient: ' + error.message);
      return;
    }

    if (form.auto_queue) {
      const feeAmt = form.pay_mode === 'Cash' ? Number(form.consult_fee || 0) : 0;
      const visitPayload = {
        patient_no: nextPatientNo,
        patient_name: cleanName,
        patient_phone: form.phone.trim(),
        age: form.age || null,
        gender: form.gender,
        age_gender: `${form.age || '-'} Years / ${form.gender}`,
        payment_mode: form.pay_mode,
        status: form.destination,
        chief_complaint: form.destination === 'lab' ? 'Direct Lab Request' : 'Outpatient Consultation',
        total_amount: feeAmt,
        total_bill: feeAmt,
        amount_paid: 0,
        balance: feeAmt,
        bill_details: feeAmt > 0 ? [{ description: 'Outpatient Consultation Fee', amount: feeAmt, qty: 1, dept: 'Reception' }] : [],
      };
      const { data: vCreated, error: qErr } = await supabase.from('hospital_visits').insert([visitPayload]).select().single();
      if (qErr) {
        alert('Patient saved, but queue error: ' + qErr.message);
      } else {
        const deptMap: Record<string, string> = {
          triage: 'Triage & Nursing',
          doctor: 'Doctor Consultation',
          lab: 'Laboratory',
        };
        await supabase.from('patient_queue').insert([
          {
            patient_name: cleanName,
            department: deptMap[form.destination] || 'Triage & Nursing',
            priority: form.priority,
            status: 'waiting',
          },
        ]);
        if (vCreated) setTicketVisit({ ...vCreated, priority: form.priority, sha_number: form.sha_number });
      }
    }

    setLoading(false);
    setForm({
      full_name: '',
      gender: 'Female',
      age: '',
      phone: '',
      residence: 'MWINGI CENTRAL',
      sha_number: '',
      nok_name: '',
      nok_phone: '',
      nok_relation: 'Spouse',
      pay_mode: 'SHA',
      scheme_name: 'SHA Social Health Authority',
      destination: 'triage',
      priority: 'Routine',
      consult_fee: 300,
      auto_queue: true,
    });
    fetchAll();
  };
  const handleReturningCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInPatient) return;
    setLoading(true);
    const patNo = `MSH-${new Date().getFullYear()}-${String(checkInPatient.id || patients.length).padStart(4, '0')}`;
    const feeAmt = ciPayMode === 'Cash' ? Number(ciFee || 0) : 0;
    const visitPayload = {
      patient_no: patNo,
      patient_name: checkInPatient.full_name,
      patient_phone: checkInPatient.phone || '',
      age: checkInPatient.age || null,
      gender: checkInPatient.gender || 'Female',
      age_gender: `${checkInPatient.age || '-'} Years / ${checkInPatient.gender || '-'}`,
      payment_mode: ciPayMode,
      status: ciDestination,
      chief_complaint: ciDestination === 'lab' ? 'Direct Lab Request' : 'Returning Outpatient Visit',
      total_amount: feeAmt,
      total_bill: feeAmt,
      amount_paid: 0,
      balance: feeAmt,
      bill_details: feeAmt > 0 ? [{ description: 'Outpatient Consultation Fee', amount: feeAmt, qty: 1, dept: 'Reception' }] : [],
    };
    const { data: vCreated, error } = await supabase.from('hospital_visits').insert([visitPayload]).select().single();
    setLoading(false);
    if (!error && vCreated) {
      const deptMap: Record<string, string> = { triage: 'Triage & Nursing', doctor: 'Doctor Consultation', lab: 'Laboratory' };
      await supabase.from('patient_queue').insert([{ patient_name: checkInPatient.full_name, department: deptMap[ciDestination] || 'Triage & Nursing', priority: ciPriority, status: 'waiting' }]);
      setTicketVisit({ ...vCreated, priority: ciPriority, sha_number: checkInPatient.sha_number });
      setCheckInPatient(null);
      fetchAll();
    } else {
      alert('Check-in error: ' + (error?.message || 'Unknown error'));
    }
  };

  const handleUnqueueVisit = async (visit: any) => { if (!confirm('Remove ' + visit.patient_name + ' from the active queue? (Their patient record remains safely saved in the system.)')) return; const { error } = await supabase.from('hospital_visits').update({ status: 'unqueued' }).eq('id', visit.id); if (!error) { await supabase.from('patient_queue').update({ status: 'cancelled' }).eq('patient_name', visit.patient_name).eq('status', 'waiting'); fetchAll(); } else { alert('Error unqueuing patient: ' + error.message); } };
  const handleMoveStation = async (visit: any, newStatus: string) => {
    const { error } = await supabase.from('hospital_visits').update({ status: newStatus }).eq('id', visit.id);
    if (!error) {
      const deptMap: Record<string, string> = { triage: 'Triage & Nursing', doctor: 'Doctor Consultation', lab: 'Laboratory', billing: 'Billing & Cashier' };
      await supabase.from('patient_queue').update({ department: deptMap[newStatus] || newStatus, status: 'waiting' }).eq('patient_name', visit.patient_name);
      fetchAll();
    }
  };

  const filteredPatients = patients.filter((p) =>
    (p.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.phone || '').includes(search) ||
    (p.sha_number || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.residence || '').toLowerCase().includes(search.toLowerCase())
  );

  const filteredVisits = activeVisits.filter((v) =>
    (queueFilter === 'ALL' || v.status === queueFilter) &&
    ((v.patient_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (v.patient_no || '').toLowerCase().includes(search.toLowerCase()) ||
      (v.patient_phone || '').includes(search))
  );

  const inp = { width: '100%', padding: '8px 10px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' as const };
  const lbl = { display: 'block', fontSize: '11px', fontWeight: 800, color: '#334155', marginBottom: '4px' };

  return (
    <div style={{ padding: '22px 26px', maxWidth: '1480px', margin: '0 auto' }}>
      {/* Top Banner */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', background: 'linear-gradient(135deg, #043927 0%, #065f46 65%, #ea580c 100%)', color: '#fff', padding: '18px 24px', borderRadius: '16px', marginBottom: '16px', boxShadow: '0 10px 25px rgba(4,57,39,0.16)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '21px', fontWeight: 900, margin: 0 }}>Patient Registration & Live Queue Command</h1>
            <span style={{ backgroundColor: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.35)', padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700 }}>Next ID: {nextPatientNo}</span>
          </div>
          <p style={{ fontSize: '12px', color: '#fed7aa', margin: '4px 0 0 0' }}>Master Patient Index â€¢ SHA / Insurance / Cash Verification â€¢ Instant Queue Token & Department Routing</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ backgroundColor: '#fff7ed', color: '#c2410c', padding: '7px 14px', borderRadius: '999px', fontSize: '12px', fontWeight: 800 }}>Registered Patients: {patients.length}</span>
          <span style={{ backgroundColor: '#ecfdf5', color: '#065f46', padding: '7px 14px', borderRadius: '999px', fontSize: '12px', fontWeight: 800 }}>Active In Queue: {activeVisits.length}</span>
        </div>
      </div>

      {/* 3 Command Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
        <button type="button" onClick={() => setTab('register')} style={{ padding: '9px 16px', borderRadius: '10px', border: tab === 'register' ? '2px solid #ea580c' : '1px solid #cbd5e1', backgroundColor: tab === 'register' ? '#fff7ed' : '#fff', color: tab === 'register' ? '#c2410c' : '#334155', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>+ New Patient Registration</button>
        <button type="button" onClick={() => setTab('master')} style={{ padding: '9px 16px', borderRadius: '10px', border: tab === 'master' ? '2px solid #065f46' : '1px solid #cbd5e1', backgroundColor: tab === 'master' ? '#ecfdf5' : '#fff', color: tab === 'master' ? '#065f46' : '#334155', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>Returning Patients & Check-In ({patients.length})</button>
        <button type="button" onClick={() => setTab('queue')} style={{ padding: '9px 16px', borderRadius: '10px', border: tab === 'queue' ? '2px solid #ea580c' : '1px solid #cbd5e1', backgroundColor: tab === 'queue' ? '#fff7ed' : '#fff', color: tab === 'queue' ? '#c2410c' : '#334155', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>Live Waiting Queue Board ({activeVisits.length})</button>
      </div>
      {/* TAB 1: NEW PATIENT REGISTRATION */}
      {tab === 'register' && (
        <form onSubmit={handleRegisterPatient} style={{ backgroundColor: '#fff', border: '1px solid #fed7aa', borderTop: '4px solid #f97316', borderRadius: '14px', padding: '20px', boxShadow: '0 6px 20px rgba(234,88,12,0.06)' }}>
          <div style={{ fontSize: '15px', fontWeight: 900, color: '#043927', marginBottom: '14px' }}>Patient Demographics, Payer & Queue Routing</div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.3fr', gap: '12px', marginBottom: '12px' }}>
            <div><label style={lbl}>PATIENT FULL NAME *</label><input required placeholder="e.g. FAITH MWENDE MUTUA" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} style={inp} /></div>
            <div><label style={lbl}>AGE (YEARS) *</label><input required placeholder="e.g. 29" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} style={inp} /></div>
            <div><label style={lbl}>GENDER *</label><select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} style={inp}><option value="Female">Female</option><option value="Male">Male</option></select></div>
            <div><label style={lbl}>PHONE NUMBER *</label><input required placeholder="07XX XXX XXX" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={inp} /></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1.3fr 1.4fr', gap: '12px', marginBottom: '12px' }}>
            <div><label style={lbl}>RESIDENCE / VILLAGE / WARD</label><input placeholder="MWINGI CENTRAL / KYUSO / MIGWANI" value={form.residence} onChange={(e) => setForm({ ...form, residence: e.target.value })} style={inp} /></div>
            <div><label style={lbl}>PAYMENT MODE *</label><select value={form.pay_mode} onChange={(e) => setForm({ ...form, pay_mode: e.target.value })} style={{ ...inp, fontWeight: 700 }}><option value="SHA">SHA (Social Health Authority)</option><option value="Insurance">Private / Corporate Insurance</option><option value="Cash">Cash / M-Pesa</option></select></div>
            <div><label style={lbl}>SHA / MEMBER / NATIONAL ID NO.</label><input placeholder="Enter SHA ID or National ID" value={form.sha_number} onChange={(e) => setForm({ ...form, sha_number: e.target.value })} style={inp} /></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.2fr 1fr', gap: '12px', backgroundColor: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '14px' }}>
            <div><label style={lbl}>NEXT OF KIN NAME</label><input placeholder="Emergency contact full name" value={form.nok_name} onChange={(e) => setForm({ ...form, nok_name: e.target.value })} style={inp} /></div>
            <div><label style={lbl}>NEXT OF KIN PHONE</label><input placeholder="07XX XXX XXX" value={form.nok_phone} onChange={(e) => setForm({ ...form, nok_phone: e.target.value })} style={inp} /></div>
            <div><label style={lbl}>RELATIONSHIP</label><select value={form.nok_relation} onChange={(e) => setForm({ ...form, nok_relation: e.target.value })} style={inp}><option value="Spouse">Spouse</option><option value="Parent">Parent</option><option value="Child">Child</option><option value="Sibling">Sibling</option><option value="Guardian">Guardian</option></select></div>
          </div>

          {/* Queue Routing Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr auto', gap: '12px', alignItems: 'end', backgroundColor: '#ecfdf5', padding: '14px', borderRadius: '10px', border: '1px solid #a7f3d0', marginBottom: '16px' }}>
            <div>
              <label style={lbl}>SEND PATIENT TO STATION</label>
              <select value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} style={{ ...inp, fontWeight: 800, color: '#065f46' }}>
                <option value="triage">1. Triage & Nursing Station (Standard OPD)</option>
                <option value="doctor">2. Doctor Consultation Room (Direct)</option>
                <option value="lab">3. Laboratory (Direct Walk-In Lab)</option>
              </select>
            </div>
            <div>
              <label style={lbl}>ACUITY / PRIORITY</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} style={inp}>
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="Emergency">Emergency (Red Flag)</option>
              </select>
            </div>
            <div>
              <label style={lbl}>CONSULTATION FEE (KES)</label>
              <input type="number" disabled={form.pay_mode !== 'Cash'} value={form.pay_mode === 'Cash' ? form.consult_fee : 0} onChange={(e) => setForm({ ...form, consult_fee: Number(e.target.value) })} style={inp} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 800, color: '#043927', paddingBottom: '8px', cursor: 'pointer' }}>
              <input type="checkbox" checked={form.auto_queue} onChange={(e) => setForm({ ...form, auto_queue: e.target.checked })} /> Auto-Issue Queue Token
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="submit" disabled={loading} style={{ padding: '11px 22px', borderRadius: '10px', border: 'none', backgroundColor: '#ea580c', color: '#fff', fontWeight: 900, fontSize: '14px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(234,88,12,0.25)' }}>
              {loading ? 'Registering & Queuing...' : 'âœ“ Register Patient, Issue Token & Route to Queue'}
            </button>
          </div>
        </form>
      )}
      {/* TAB 2: RETURNING PATIENTS & 1-CLICK CHECK-IN */}
      {tab === 'master' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <strong style={{ fontSize: '15px', color: '#0f172a' }}>Master Patient Register ({filteredPatients.length} patients)</strong>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by patient name, phone, SHA #, or residence..." style={{ ...inp, maxWidth: '340px' }} />
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ backgroundColor: '#043927', color: '#fff', textAlign: 'left' }}>
                  <th style={{ padding: '9px 10px' }}>Patient Name</th>
                  <th style={{ padding: '9px 10px' }}>Age / Sex</th>
                  <th style={{ padding: '9px 10px' }}>Phone</th>
                  <th style={{ padding: '9px 10px' }}>SHA / ID No.</th>
                  <th style={{ padding: '9px 10px' }}>Residence</th>
                  <th style={{ padding: '9px 10px' }}>Next of Kin</th>
                  <th style={{ padding: '9px 10px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>No matching patients found.</td></tr>
                ) : (
                  filteredPatients.map((p) => (
                    <tr key={p.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '9px 10px', fontWeight: 800, color: '#0f172a' }}>{p.full_name}</td>
                      <td style={{ padding: '9px 10px' }}>{p.age || '-'} yrs / {p.gender || '-'}</td>
                      <td style={{ padding: '9px 10px' }}>{p.phone || '-'}</td>
                      <td style={{ padding: '9px 10px', color: '#065f46', fontWeight: 700 }}>{p.sha_number || '-'}</td>
                      <td style={{ padding: '9px 10px' }}>{p.residence || '-'}</td>
                      <td style={{ padding: '9px 10px', color: '#475569' }}>{p.nok_name ? `${p.nok_name} (${p.nok_phone || ''})` : '-'}</td>
                      <td style={{ padding: '9px 10px', textAlign: 'right' }}>
                        <button type="button" onClick={() => { setCheckInPatient(p); setCiPayMode(p.sha_number ? 'SHA' : 'Cash'); setCiDestination('triage'); setCiPriority('Routine'); }} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', backgroundColor: '#ea580c', color: '#fff', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>
                          + Check-In & Queue
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE WAITING QUEUE BOARD */}
      {tab === 'queue' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['ALL', 'triage', 'doctor', 'lab', 'billing'] as const).map((st) => (
                <button key={st} type="button" onClick={() => setQueueFilter(st)} style={{ padding: '6px 12px', borderRadius: '8px', border: queueFilter === st ? '2px solid #065f46' : '1px solid #cbd5e1', backgroundColor: queueFilter === st ? '#ecfdf5' : '#fff', color: queueFilter === st ? '#065f46' : '#475569', fontWeight: 800, fontSize: '11px', cursor: 'pointer', textTransform: 'uppercase' }}>
                  {st === 'ALL' ? `All Stations (${activeVisits.length})` : `${st} (${activeVisits.filter((x) => x.status === st).length})`}
                </button>
              ))}
            </div>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search active queue..." style={{ ...inp, maxWidth: '280px' }} />
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left', color: '#334155' }}>
                  <th style={{ padding: '9px 10px' }}>Token / ID</th>
                  <th style={{ padding: '9px 10px' }}>Patient Name</th>
                  <th style={{ padding: '9px 10px' }}>Payer</th>
                  <th style={{ padding: '9px 10px' }}>Current Station</th>
                  <th style={{ padding: '9px 10px' }}>Check-In Time</th>
                  <th style={{ padding: '9px 10px', textAlign: 'right' }}>Route / Ticket</th>
                </tr>
              </thead>
              <tbody>
                {filteredVisits.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>No patients currently waiting in this station.</td></tr>
                ) : (
                  filteredVisits.map((v, idx) => (
                    <tr key={v.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '9px 10px', fontWeight: 900, color: '#065f46' }}>#{idx + 1} â€¢ {v.patient_no || `VIS-${String(v.id).slice(-4)}`}</td>
                      <td style={{ padding: '9px 10px', fontWeight: 800 }}>{v.patient_name}</td>
                      <td style={{ padding: '9px 10px' }}><span style={{ backgroundColor: v.payment_mode === 'SHA' ? '#dcfce7' : '#ffedd5', color: v.payment_mode === 'SHA' ? '#15803d' : '#c2410c', padding: '2px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '11px' }}>{v.payment_mode || 'Cash'}</span></td>
                      <td style={{ padding: '9px 10px', fontWeight: 800, textTransform: 'uppercase', color: '#0f172a' }}>{v.status}</td>
                      <td style={{ padding: '9px 10px', color: '#64748b' }}>{v.created_at ? new Date(v.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                      <td style={{ padding: '9px 10px', textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                        <select value={v.status} onChange={(e) => handleMoveStation(v, e.target.value)} style={{ ...inp, width: '135px', padding: '4px 6px', fontSize: '11px', fontWeight: 700 }}>
                          <option value="triage">Move: Triage</option>
                          <option value="doctor">Move: Doctor</option>
                          <option value="lab">Move: Laboratory</option>
                          <option value="billing">Move: Billing</option>
                        </select>
                        <button type="button" onClick={() => handleUnqueueVisit(v)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #fca5a5', backgroundColor: '#fef2f2', color: '#dc2626', fontWeight: 800, fontSize: '11px', cursor: 'pointer' }}>âœ• Unqueue</button> <button type="button" onClick={() => setTicketVisit(v)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#fff', fontWeight: 700, fontSize: '11px', cursor: 'pointer' }}>ðŸ–¨ï¸ Ticket</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* RETURNING PATIENT CHECK-IN MODAL */}
      {checkInPatient && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 50 }}>
          <form onSubmit={handleReturningCheckIn} style={{ backgroundColor: '#fff', borderRadius: '14px', maxWidth: '480px', width: '100%', padding: '22px', boxShadow: '0 20px 40px rgba(0,0,0,0.25)' }}>
            <h3 style={{ margin: '0 0 6px 0', fontSize: '17px', fontWeight: 900, color: '#043927' }}>Returning Patient Check-In</h3>
            <p style={{ margin: '0 0 14px 0', fontSize: '12px', color: '#475569' }}><strong>{checkInPatient.full_name}</strong> â€¢ {checkInPatient.age || '-'} yrs / {checkInPatient.gender}</p>
            <div style={{ display: 'grid', gap: '10px', marginBottom: '16px' }}>
              <div><label style={lbl}>PAYMENT MODE</label><select value={ciPayMode} onChange={(e) => setCiPayMode(e.target.value)} style={inp}><option value="SHA">SHA Cover</option><option value="Insurance">Insurance</option><option value="Cash">Cash / M-Pesa</option></select></div>
              <div><label style={lbl}>DESTINATION STATION</label><select value={ciDestination} onChange={(e) => setCiDestination(e.target.value)} style={inp}><option value="triage">Triage & Nursing Station</option><option value="doctor">Doctor Consultation</option><option value="lab">Direct Laboratory</option></select></div>
              <div><label style={lbl}>PRIORITY</label><select value={ciPriority} onChange={(e) => setCiPriority(e.target.value)} style={inp}><option value="Routine">Routine</option><option value="Urgent">Urgent</option><option value="Emergency">Emergency</option></select></div>
              {ciPayMode === 'Cash' && <div><label style={lbl}>CONSULTATION FEE (KES)</label><input type="number" value={ciFee} onChange={(e) => setCiFee(Number(e.target.value))} style={inp} /></div>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" onClick={() => setCheckInPatient(null)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" disabled={loading} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#ea580c', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{loading ? 'Queuing...' : 'Issue Queue Token'}</button>
            </div>
          </form>
        </div>
      )}

      {/* PRINTABLE PATIENT QUEUE TOKEN SLIP */}
      {ticketVisit && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 60 }}>
          <div style={{ backgroundColor: '#fff', borderRadius: '14px', maxWidth: '460px', width: '100%', padding: '24px' }}>
            <HospitalPrintHeader documentTitle="OUTPATIENT QUEUE TOKEN SLIP" compact />
            <div style={{ border: '1.5px dashed #065f46', borderRadius: '10px', padding: '14px', backgroundColor: '#f8fafc', fontSize: '13px', lineHeight: 1.7 }}>
              <div><strong>Patient No:</strong> {ticketVisit.patient_no || 'MSH-OPD'}</div>
              <div><strong>Patient Name:</strong> {ticketVisit.patient_name}</div>
              <div><strong>Payer Mode:</strong> {ticketVisit.payment_mode || 'Cash'} {ticketVisit.sha_number ? `(${ticketVisit.sha_number})` : ''}</div>
              <div><strong>Assigned Station:</strong> <span style={{ textTransform: 'uppercase', fontWeight: 900, color: '#c2410c' }}>{ticketVisit.status}</span></div>
              <div><strong>Priority:</strong> {ticketVisit.priority || 'Routine'}</div>
              <div><strong>Time Issued:</strong> {new Date().toLocaleString()}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
              <button type="button" onClick={() => setTicketVisit(null)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Close</button>
              <button type="button" onClick={() => window.print()} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#065f46', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>ðŸ–¨ï¸ Print Queue Slip</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
