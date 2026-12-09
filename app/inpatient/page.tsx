'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

const WARDS = [
  { name: 'FEMALE WARD', rooms: ['FEMALE WARD ROOM 1', 'FEMALE WARD ROOM 2'], beds: ['BED 1', 'BED 2', 'BED 3', 'BED 4', 'BED 5', 'BED 6', 'BED 7', 'BED 8'], rate: 1500 },
  { name: 'MALE WARD', rooms: ['MALE WARD ROOM 1', 'MALE WARD ROOM 2'], beds: ['BED 1', 'BED 2', 'BED 3', 'BED 4', 'BED 5', 'BED 6', 'BED 7', 'BED 8'], rate: 1500 },
  { name: 'CHILDREN WARD', rooms: ['CHILDREN WARD ROOM 1'], beds: ['BED 1', 'BED 2', 'BED 3', 'BED 4', 'BED 5', 'BED 6'], rate: 1500 },
  { name: 'MATERNITY WARD', rooms: ['MATERNITY ROOM 1', 'LABOUR SUITE'], beds: ['BED 1', 'BED 2', 'BED 3', 'BED 4', 'BED 5', 'BED 6'], rate: 2000 },
  { name: 'PRIVATE SUITE', rooms: ['PRIVATE ROOM 1', 'PRIVATE ROOM 2'], beds: ['BED 1', 'BED 2'], rate: 3500 },
];

export default function SmartInpatientAdmissions() {
  const [tab, setTab] = useState<'admissions' | 'board' | 'requests' | 'create'>('admissions');
  const [visits, setVisits] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [filterQ, setFilterQ] = useState('');
  const [filterWard, setFilterWard] = useState('');
  const [selectedPt, setSelectedPt] = useState<any | null>(null);
  const [cardexTab, setCardexTab] = useState<'notes' | 'vitals' | 'mar' | 'transfer' | 'discharge'>('notes');
  const [roundNote, setRoundNote] = useState('');
  const [daysAdd, setDaysAdd] = useState(0);
  const [vBp, setVBp] = useState('');
  const [vTemp, setVTemp] = useState('');
  const [vPulse, setVPulse] = useState('');
  const [vSpo2, setVSpo2] = useState('');
  const [marDrug, setMarDrug] = useState('');
  const [marDose, setMarDose] = useState('');
  const [marRoute, setMarRoute] = useState('IV');
  const [trWard, setTrWard] = useState('FEMALE WARD');
  const [trRoom, setTrRoom] = useState('FEMALE WARD ROOM 1');
  const [trBed, setTrBed] = useState('BED 1');
  const [disDiag, setDisDiag] = useState('');
  const [disMeds, setDisMeds] = useState('');
  const [disFollowUp, setDisFollowUp] = useState('');
  const [ptSearch, setPtSearch] = useState('');
  const [pickedPt, setPickedPt] = useState<any | null>(null);
  const [admType, setAdmType] = useState('Normal');
  const [refSource, setRefSource] = useState('Self Referral');
  const [ward, setWard] = useState('FEMALE WARD');
  const [room, setRoom] = useState('FEMALE WARD ROOM 1');
  const [bed, setBed] = useState('BED 1');
  const [doctor, setDoctor] = useState('Dr. Wanjiku Salim Aishah');
  const [kinName, setKinName] = useState('');
  const [kinRel, setKinRel] = useState('Spouse');
  const [kinPhone, setKinPhone] = useState('');
  const [payMode, setPayMode] = useState('Credit');
  const [admReason, setAdmReason] = useState('');
  const [admNotes, setAdmNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    const [vRes, pRes] = await Promise.all([
      supabase.from('hospital_visits').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('patients').select('*').order('full_name', { ascending: true }).limit(200),
    ]);
    if (vRes.data) setVisits(vRes.data);
    if (pRes.data) setPatients(pRes.data);
  };
  useEffect(() => { loadAll(); }, []);

  const admitted = visits.filter((v) => v.status === 'admitted');
  const requests = visits.filter((v) => v.status === 'admission_request');
  const wardObj = WARDS.find((w) => w.name === ward) || WARDS[0];
  const trWardObj = WARDS.find((w) => w.name === trWard) || WARDS[0];
  const occupiedKeys = new Set(admitted.map((a) => `${a.ward_name}|${a.bed_number}`));
  const ptPool = [
    ...patients.map((p) => ({ id: p.id, name: p.full_name, no: p.patient_number, phone: p.phone, gender: p.gender || 'Female', age_gender: 'Adult / ' + (p.gender || 'Female'), residence: p.county_subcounty || 'Mwingi', visitId: null })),
    ...visits.filter((v) => !patients.some((p) => p.full_name?.toLowerCase() === v.patient_name?.toLowerCase())).map((v) => ({ id: v.id, name: v.patient_name, no: v.patient_no || v.id.slice(0, 8), phone: v.patient_phone, gender: v.gender || 'Female', age_gender: v.age_gender || 'Adult', residence: v.residence || 'Mwingi', visitId: v.status === 'admission_request' ? v.id : null })),
  ];
  const ptMatches = ptSearch.trim() ? ptPool.filter((p) => p.name?.toLowerCase().includes(ptSearch.toLowerCase()) || p.no?.toLowerCase().includes(ptSearch.toLowerCase()) || p.phone?.includes(ptSearch)).slice(0, 8) : [];

  const syncSelected = async (updatedRow: any) => {
    setSelectedPt(updatedRow);
    await loadAll();
  };

  const handleCreateAdmission = async (e: any) => {
    e.preventDefault();
    const targetName = pickedPt ? pickedPt.name : ptSearch.trim();
    if (!targetName) { alert('Please select or enter a patient name.'); return; }
    setLoading(true);
    const ipNo = 'IPN-' + Math.floor(10000 + Math.random() * 90000);
    const fullBed = `${room}|${bed}`;
    const kinStr = kinName ? `NOK: ${kinName} (${kinRel}) ${kinPhone}` : '';
    const notesStr = [`Type: ${admType} (${refSource})`, `Doctor: ${doctor}`, kinStr, admNotes].filter(Boolean).join(' | ');
    const chargeLine = { dept: 'Inpatient', item: `Admission & Day 1 Bed (${ward} - ${fullBed})`, qty: 1, price: wardObj.rate };
    if (pickedPt?.visitId) {
      const prev = visits.find((v) => v.id === pickedPt.visitId);
      const prevBill = Array.isArray(prev?.itemized_bill) ? prev.itemized_bill : [];
      const payload = { status: 'admitted', ward_name: ward, bed_number: fullBed, admission_no: ipNo, payment_mode: payMode, diagnosis: admReason.trim() || prev?.diagnosis || 'Inpatient Admission', nursing_notes: notesStr, itemized_bill: [...prevBill, chargeLine], total_amount: Number(prev?.total_amount || 0) + wardObj.rate };
      const { error } = await supabase.from('hospital_visits').update(payload).eq('id', pickedPt.visitId);
      setLoading(false);
      if (!error) { setTab('admissions'); setPickedPt(null); setPtSearch(''); loadAll(); } else { alert(error.message); }
    } else {
      const payload = { patient_no: pickedPt?.no || 'MSH-' + Math.floor(100000 + Math.random() * 899999), patient_name: targetName, gender: pickedPt?.gender || 'Female', age_gender: pickedPt?.age_gender || 'Adult', patient_phone: pickedPt?.phone || kinPhone || '', residence: pickedPt?.residence || 'Mwingi', payment_mode: payMode, status: 'admitted', ward_name: ward, bed_number: fullBed, admission_no: ipNo, diagnosis: admReason.trim() || 'Inpatient Admission', nursing_notes: notesStr, itemized_bill: [chargeLine], total_amount: wardObj.rate };
      const { error } = await supabase.from('hospital_visits').insert([payload]);
      setLoading(false);
      if (!error) { setTab('admissions'); setPickedPt(null); setPtSearch(''); loadAll(); } else { alert(error.message); }
    }
  };

  const appendNote = async (entry: string) => {
    if (!selectedPt) return;
    const stamp = new Date().toLocaleString('en-KE', { dateStyle: 'short', timeStyle: 'short' });
    const updatedNotes = [selectedPt.nursing_notes, `[${stamp}] ${entry}`].filter(Boolean).join('\n');
    const { error } = await supabase.from('hospital_visits').update({ nursing_notes: updatedNotes }).eq('id', selectedPt.id);
    if (!error) await syncSelected({ ...selectedPt, nursing_notes: updatedNotes });
  };

  const handleAddRoundNote = async () => {
    if (!roundNote.trim()) return;
    await appendNote(`WARD ROUND: ${roundNote.trim()}`);
    setRoundNote('');
  };

  const handleLogVitals = async () => {
    if (!vBp && !vTemp && !vPulse && !vSpo2) return;
    await appendNote(`VITALS: BP ${vBp || '-'} mmHg | Temp ${vTemp || '-'} C | Pulse ${vPulse || '-'} bpm | SpO2 ${vSpo2 || '-'}%`);
    setVBp(''); setVTemp(''); setVPulse(''); setVSpo2('');
  };

  const handleLogMar = async () => {
    if (!marDrug.trim()) return;
    await appendNote(`MAR DRUG: ${marDrug.trim()} (${marDose.trim() || 'Standard'} - ${marRoute}) - Administered`);
    setMarDrug(''); setMarDose('');
  };

  const handleTransferBed = async () => {
    if (!selectedPt) return;
    const nextBed = `${trRoom}|${trBed}`;
    if (occupiedKeys.has(`${trWard}|${nextBed}`)) { alert('That bed is currently occupied.'); return; }
    const stamp = new Date().toLocaleString('en-KE', { dateStyle: 'short', timeStyle: 'short' });
    const updatedNotes = [selectedPt.nursing_notes, `[${stamp}] BED TRANSFER: ${selectedPt.ward_name} (${selectedPt.bed_number}) -> ${trWard} (${nextBed})`].filter(Boolean).join('\n');
    const { error } = await supabase.from('hospital_visits').update({ ward_name: trWard, bed_number: nextBed, nursing_notes: updatedNotes }).eq('id', selectedPt.id);
    if (!error) await syncSelected({ ...selectedPt, ward_name: trWard, bed_number: nextBed, nursing_notes: updatedNotes });
  };

  const handleAddBedCharge = async () => {
    if (!selectedPt || daysAdd < 1) return;
    const wInfo = WARDS.find((w) => w.name === selectedPt.ward_name) || WARDS[0];
    const amt = wInfo.rate * daysAdd;
    const prevBill = Array.isArray(selectedPt.itemized_bill) ? selectedPt.itemized_bill : [];
    const nextBill = [...prevBill, { dept: 'Inpatient', item: `Daily Ward Bed x${daysAdd} (${selectedPt.ward_name})`, qty: daysAdd, price: wInfo.rate }];
    const nextTotal = Number(selectedPt.total_amount || 0) + amt;
    const { error } = await supabase.from('hospital_visits').update({ itemized_bill: nextBill, total_amount: nextTotal }).eq('id', selectedPt.id);
    if (!error) { setDaysAdd(0); await syncSelected({ ...selectedPt, itemized_bill: nextBill, total_amount: nextTotal }); }
  };

  const printDischargeSummary = (pt: any, finalDiag: string, meds: string, followUp: string) => {
    const win = window.open('', '_blank', 'width=820,height=920');
    if (!win) return;
    const doc = win.document;
    doc.title = 'MSH Discharge Summary - ' + (pt.patient_name || '');
    const style = doc.createElement('style');
    style.textContent = 'body{font-family:Segoe UI,Arial,sans-serif;padding:28px;color:#111}h1{color:#14532d;margin:0}h3{border-bottom:1px solid #cbd5e1;padding-bottom:4px;color:#14532d}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0;font-size:13px}.box{border:1px solid #cbd5e1;padding:10px;border-radius:6px;margin-bottom:12px;font-size:13px;white-space:pre-wrap}';
    doc.head.appendChild(style);
    const addEl = (tag: string, txt: string, cls?: string) => {
      const el = doc.createElement(tag);
      if (cls) el.className = cls;
      el.textContent = txt;
      doc.body.appendChild(el);
      return el;
    };
    addEl('h1', 'MWINGI SPECIALIST HOSPITAL');
    addEl('div', 'INPATIENT DISCHARGE SUMMARY & CLINICAL CARDEX');
    const g = addEl('div', '', 'grid');
    [`Patient Name: ${pt.patient_name}`, `Patient / IP No: ${pt.patient_no || '-'} / ${pt.admission_no || '-'}`, `Ward / Bed: ${pt.ward_name || '-'} (${pt.bed_number || '-'})`, `Payment Mode: ${pt.payment_mode || '-'}`, `Discharge Date: ${new Date().toLocaleDateString('en-KE')}`, `Total Interim Bill: KES ${Number(pt.total_amount || 0).toLocaleString()}`].forEach((line) => {
      const item = doc.createElement('div');
      item.textContent = line;
      g.appendChild(item);
    });
    addEl('h3', 'Final Discharge Diagnosis');
    addEl('div', finalDiag || pt.diagnosis || 'N/A', 'box');
    addEl('h3', 'Discharge Medications & Instructions');
    addEl('div', meds || 'Continue prescribed outpatient medications.', 'box');
    addEl('h3', 'Follow-Up Review');
    addEl('div', followUp || 'Review at MSH Outpatient Clinic in 2 weeks.', 'box');
    addEl('h3', 'Inpatient Clinical & Nursing Summary');
    addEl('div', pt.nursing_notes || 'No notes recorded.', 'box');
    win.focus();
    win.print();
  };

  const handleDischarge = async () => {
    if (!selectedPt) return;
    const finalDiag = disDiag.trim() || selectedPt.diagnosis || 'Discharged';
    const stamp = new Date().toLocaleString('en-KE', { dateStyle: 'short', timeStyle: 'short' });
    const summaryLog = `[${stamp}] DISCHARGED | Final Dx: ${finalDiag} | Meds: ${disMeds || 'None'} | Follow-Up: ${disFollowUp || 'OPD'}`;
    const updatedNotes = [selectedPt.nursing_notes, summaryLog].filter(Boolean).join('\n');
    const { error } = await supabase.from('hospital_visits').update({ status: 'discharged', diagnosis: finalDiag, nursing_notes: updatedNotes }).eq('id', selectedPt.id);
    if (!error) {
      printDischargeSummary({ ...selectedPt, nursing_notes: updatedNotes }, finalDiag, disMeds, disFollowUp);
      setSelectedPt(null); setDisDiag(''); setDisMeds(''); setDisFollowUp('');
      loadAll();
    }
  };

  const appendNote = async (entry: string) => {
    if (!selectedPt) return;
    const stamp = new Date().toLocaleString('en-KE', { dateStyle: 'short', timeStyle: 'short' });
    const updatedNotes = [selectedPt.nursing_notes, `[${stamp}] ${entry}`].filter(Boolean).join('\n');
    const { error } = await supabase.from('hospital_visits').update({ nursing_notes: updatedNotes }).eq('id', selectedPt.id);
    if (!error) await syncSelected({ ...selectedPt, nursing_notes: updatedNotes });
  };

  const handleAddRoundNote = async () => {
    if (!roundNote.trim()) return;
    await appendNote(`WARD ROUND: ${roundNote.trim()}`);
    setRoundNote('');
  };

  const handleLogVitals = async () => {
    if (!vBp && !vTemp && !vPulse && !vSpo2) return;
    await appendNote(`VITALS: BP ${vBp || '-'} mmHg | Temp ${vTemp || '-'} C | Pulse ${vPulse || '-'} bpm | SpO2 ${vSpo2 || '-'}%`);
    setVBp(''); setVTemp(''); setVPulse(''); setVSpo2('');
  };

  const handleLogMar = async () => {
    if (!marDrug.trim()) return;
    await appendNote(`MAR DRUG: ${marDrug.trim()} (${marDose.trim() || 'Standard'} - ${marRoute}) - Administered`);
    setMarDrug(''); setMarDose('');
  };

  const handleTransferBed = async () => {
    if (!selectedPt) return;
    const nextBed = `${trRoom}|${trBed}`;
    if (occupiedKeys.has(`${trWard}|${nextBed}`)) { alert('That bed is currently occupied.'); return; }
    const stamp = new Date().toLocaleString('en-KE', { dateStyle: 'short', timeStyle: 'short' });
    const updatedNotes = [selectedPt.nursing_notes, `[${stamp}] BED TRANSFER: ${selectedPt.ward_name} (${selectedPt.bed_number}) -> ${trWard} (${nextBed})`].filter(Boolean).join('\n');
    const { error } = await supabase.from('hospital_visits').update({ ward_name: trWard, bed_number: nextBed, nursing_notes: updatedNotes }).eq('id', selectedPt.id);
    if (!error) await syncSelected({ ...selectedPt, ward_name: trWard, bed_number: nextBed, nursing_notes: updatedNotes });
  };

  const handleAddBedCharge = async () => {
    if (!selectedPt || daysAdd < 1) return;
    const wInfo = WARDS.find((w) => w.name === selectedPt.ward_name) || WARDS[0];
    const amt = wInfo.rate * daysAdd;
    const prevBill = Array.isArray(selectedPt.itemized_bill) ? selectedPt.itemized_bill : [];
    const nextBill = [...prevBill, { dept: 'Inpatient', item: `Daily Ward Bed x${daysAdd} (${selectedPt.ward_name})`, qty: daysAdd, price: wInfo.rate }];
    const nextTotal = Number(selectedPt.total_amount || 0) + amt;
    const { error } = await supabase.from('hospital_visits').update({ itemized_bill: nextBill, total_amount: nextTotal }).eq('id', selectedPt.id);
    if (!error) { setDaysAdd(0); await syncSelected({ ...selectedPt, itemized_bill: nextBill, total_amount: nextTotal }); }
  };

  const printDischargeSummary = (pt: any, finalDiag: string, meds: string, followUp: string) => {
    const win = window.open('', '_blank', 'width=820,height=920');
    if (!win) return;
    const doc = win.document;
    doc.title = 'MSH Discharge Summary - ' + (pt.patient_name || '');
    const style = doc.createElement('style');
    style.textContent = 'body{font-family:Segoe UI,Arial,sans-serif;padding:28px;color:#111}h1{color:#14532d;margin:0}h3{border-bottom:1px solid #cbd5e1;padding-bottom:4px;color:#14532d}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0;font-size:13px}.box{border:1px solid #cbd5e1;padding:10px;border-radius:6px;margin-bottom:12px;font-size:13px;white-space:pre-wrap}';
    doc.head.appendChild(style);
    const addEl = (tag: string, txt: string, cls?: string) => {
      const el = doc.createElement(tag);
      if (cls) el.className = cls;
      el.textContent = txt;
      doc.body.appendChild(el);
      return el;
    };
    addEl('h1', 'MWINGI SPECIALIST HOSPITAL');
    addEl('div', 'INPATIENT DISCHARGE SUMMARY & CLINICAL CARDEX');
    const g = addEl('div', '', 'grid');
    [`Patient: ${pt.patient_name}`, `IP / Patient No: ${pt.admission_no || '-'} / ${pt.patient_no || '-'}`, `Ward / Bed: ${pt.ward_name || '-'} (${pt.bed_number || '-'})`, `Payer: ${pt.payment_mode || '-'}`, `Date: ${new Date().toLocaleDateString('en-KE')}`, `Interim Bill: KES ${Number(pt.total_amount || 0).toLocaleString()}`].forEach((line) => {
      const item = doc.createElement('div');
      item.textContent = line;
      g.appendChild(item);
    });
    addEl('h3', 'Final Discharge Diagnosis');
    addEl('div', finalDiag || pt.diagnosis || 'N/A', 'box');
    addEl('h3', 'Discharge Medications & Instructions');
    addEl('div', meds || 'Continue prescribed outpatient medications.', 'box');
    addEl('h3', 'Follow-Up Review');
    addEl('div', followUp || 'Review at MSH Outpatient Clinic in 2 weeks.', 'box');
    addEl('h3', 'Inpatient Clinical & Nursing Summary');
    addEl('div', pt.nursing_notes || 'No notes recorded.', 'box');
    win.focus();
    win.print();
  };

  const handleDischarge = async () => {
    if (!selectedPt) return;
    const finalDiag = disDiag.trim() || selectedPt.diagnosis || 'Discharged';
    const stamp = new Date().toLocaleString('en-KE', { dateStyle: 'short', timeStyle: 'short' });
    const summaryLog = `[${stamp}] DISCHARGED | Final Dx: ${finalDiag} | Meds: ${disMeds || 'None'} | Follow-Up: ${disFollowUp || 'OPD'}`;
    const updatedNotes = [selectedPt.nursing_notes, summaryLog].filter(Boolean).join('\n');
    const { error } = await supabase.from('hospital_visits').update({ status: 'discharged', diagnosis: finalDiag, nursing_notes: updatedNotes }).eq('id', selectedPt.id);
    if (!error) {
      printDischargeSummary({ ...selectedPt, nursing_notes: updatedNotes }, finalDiag, disMeds, disFollowUp);
      setSelectedPt(null); setDisDiag(''); setDisMeds(''); setDisFollowUp('');
      loadAll();
    }
  };

  const h = React.createElement;
  const totalBeds = WARDS.reduce((s, w) => s + w.rooms.length * w.beds.length, 0);
  const filteredAdm = admitted.filter((a) => (!filterWard || a.ward_name === filterWard) && (!filterQ || a.patient_name?.toLowerCase().includes(filterQ.toLowerCase()) || a.admission_no?.toLowerCase().includes(filterQ.toLowerCase())));

  const renderBoard = () => h('div', { className: 'space-y-4' },
    WARDS.map((w) => h('div', { key: w.name, className: 'bg-white border rounded-xl p-4 shadow-sm' },
      h('div', { className: 'flex justify-between items-center mb-3' },
        h('div', { className: 'font-bold text-emerald-900' }, `${w.name} — KES ${w.rate.toLocaleString()}/day`),
        h('span', { className: 'text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800' }, `${w.rooms.length * w.beds.length} Total Beds`)
      ),
      h('div', { className: 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2' },
        w.rooms.flatMap((rm) => w.beds.map((bd) => {
          const full = `${rm}|${bd}`;
          const occ = admitted.find((a) => a.ward_name === w.name && a.bed_number === full);
          return h('button', {
            key: full,
            onClick: () => { if (occ) { setSelectedPt(occ); setCardexTab('notes'); } else { setWard(w.name); setRoom(rm); setBed(bd); setTab('create'); } },
            className: occ ? 'p-2.5 rounded-lg border-2 border-amber-500 bg-amber-50 text-left hover:bg-amber-100' : 'p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/50 text-left hover:bg-emerald-100'
          },
            h('div', { className: 'text-[11px] font-bold text-slate-700' }, `${rm.replace(w.name + ' ', '')} • ${bd}`),
            h('div', { className: occ ? 'text-xs font-semibold text-amber-900 truncate mt-1' : 'text-xs font-medium text-emerald-700 mt-1' }, occ ? occ.patient_name : '+ Vacant (Admit)')
          );
        }))
      )
    ))
  );

  const renderAdmissions = () => h('div', { className: 'bg-white border rounded-xl p-4 shadow-sm space-y-3' },
    h('div', { className: 'flex flex-wrap gap-2' },
      h('input', { value: filterQ, onChange: (e: any) => setFilterQ(e.target.value), placeholder: 'Search admitted patient or IPN...', className: 'border rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px]' }),
      h('select', { value: filterWard, onChange: (e: any) => setFilterWard(e.target.value), className: 'border rounded-lg px-3 py-2 text-sm' },
        h('option', { value: '' }, 'All Wards'),
        WARDS.map((w) => h('option', { key: w.name, value: w.name }, w.name))
      )
    ),
    h('div', { className: 'overflow-x-auto' },
      h('table', { className: 'w-full text-sm text-left' },
        h('thead', { className: 'bg-emerald-950 text-white text-xs uppercase' },
          h('tr', null, ['IP No', 'Patient', 'Ward & Bed', 'Diagnosis', 'Payer', 'Interim Bill', 'Action'].map((c) => h('th', { key: c, className: 'p-2.5' }, c)))
        ),
        h('tbody', { className: 'divide-y' },
          filteredAdm.length === 0
            ? h('tr', null, h('td', { colSpan: 7, className: 'p-6 text-center text-slate-500' }, 'No admitted patients match filter.'))
            : filteredAdm.map((a) => h('tr', { key: a.id, className: 'hover:bg-slate-50' },
                h('td', { className: 'p-2.5 font-mono text-xs font-bold text-emerald-800' }, a.admission_no || '-'),
                h('td', { className: 'p-2.5 font-semibold' }, a.patient_name),
                h('td', { className: 'p-2.5 text-xs' }, `${a.ward_name || '-'} (${a.bed_number || '-'})`),
                h('td', { className: 'p-2.5 text-xs' }, a.diagnosis || '-'),
                h('td', { className: 'p-2.5 text-xs' }, a.payment_mode || '-'),
                h('td', { className: 'p-2.5 font-semibold text-amber-700' }, `KES ${Number(a.total_amount || 0).toLocaleString()}`),
                h('td', { className: 'p-2.5' }, h('button', { onClick: () => { setSelectedPt(a); setCardexTab('notes'); setTrWard(a.ward_name || 'FEMALE WARD'); }, className: 'px-3 py-1 rounded bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900' }, 'Open Cardex'))
              ))
        )
      )
    )
  );

  const renderRequests = () => h('div', { className: 'bg-white border rounded-xl p-4 shadow-sm' },
    requests.length === 0
      ? h('p', { className: 'text-sm text-slate-500 p-4 text-center' }, 'No pending doctor admission requests.')
      : h('div', { className: 'divide-y' }, requests.map((r) => h('div', { key: r.id, className: 'py-3 flex justify-between items-center gap-3' },
          h('div', null,
            h('div', { className: 'font-bold text-slate-800' }, `${r.patient_name} (${r.patient_no || 'OPD'})`),
            h('div', { className: 'text-xs text-slate-600' }, `Dx: ${r.diagnosis || 'Pending'} • Payer: ${r.payment_mode || 'Cash'}`)
          ),
          h('button', { onClick: () => { setPickedPt({ id: r.id, name: r.patient_name, no: r.patient_no, phone: r.patient_phone, visitId: r.id }); setPtSearch(r.patient_name); setAdmReason(r.diagnosis || ''); setPayMode(r.payment_mode || 'Credit'); setTab('create'); }, className: 'px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700' }, 'Assign Ward & Bed')
        )))
  );

  const renderCreate = () => h('form', { onSubmit: handleCreateAdmission, className: 'bg-white border rounded-xl p-5 shadow-sm space-y-4 max-w-3xl' },
    h('div', { className: 'font-bold text-emerald-950 text-base' }, 'Admit Patient to Ward'),
    h('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-3' },
      h('div', { className: 'md:col-span-2 relative' },
        h('label', { className: 'text-xs font-semibold text-slate-700' }, 'Patient Name / Search Master Register'),
        h('input', { value: ptSearch, onChange: (e: any) => { setPtSearch(e.target.value); setPickedPt(null); }, placeholder: 'Type patient name or MSH number...', className: 'w-full border rounded-lg px-3 py-2 text-sm mt-1' }),
        ptMatches.length > 0 && !pickedPt && h('div', { className: 'border rounded-lg bg-white shadow-md mt-1 divide-y max-h-40 overflow-y-auto' },
          ptMatches.map((m) => h('button', { type: 'button', key: m.id, onClick: () => { setPickedPt(m); setPtSearch(m.name); }, className: 'w-full text-left px-3 py-2 text-xs hover:bg-emerald-50' }, `${m.name} (${m.no})`))
        )
      ),
      h('div', null, h('label', { className: 'text-xs font-semibold' }, 'Ward'),
        h('select', { value: ward, onChange: (e: any) => { const w = WARDS.find((x) => x.name === e.target.value) || WARDS[0]; setWard(w.name); setRoom(w.rooms[0]); setBed(w.beds[0]); }, className: 'w-full border rounded-lg px-3 py-2 text-sm mt-1' },
          WARDS.map((w) => h('option', { key: w.name, value: w.name }, `${w.name} (KES ${w.rate}/day)`))
        )
      ),
      h('div', null, h('label', { className: 'text-xs font-semibold' }, 'Room & Bed'),
        h('div', { className: 'flex gap-2 mt-1' },
          h('select', { value: room, onChange: (e: any) => setRoom(e.target.value), className: 'w-1/2 border rounded-lg px-2 py-2 text-sm' }, wardObj.rooms.map((r) => h('option', { key: r, value: r }, r))),
          h('select', { value: bed, onChange: (e: any) => setBed(e.target.value), className: 'w-1/2 border rounded-lg px-2 py-2 text-sm' }, wardObj.beds.map((b) => h('option', { key: b, value: b }, occupiedKeys.has(`${ward}|${room}|${b}`) ? `${b} (Occupied)` : b)))
        )
      ),
      h('div', null, h('label', { className: 'text-xs font-semibold' }, 'Admitting Doctor'),
        h('input', { value: doctor, onChange: (e: any) => setDoctor(e.target.value), className: 'w-full border rounded-lg px-3 py-2 text-sm mt-1' })
      ),
      h('div', null, h('label', { className: 'text-xs font-semibold' }, 'Payer Mode'),
        h('select', { value: payMode, onChange: (e: any) => setPayMode(e.target.value), className: 'w-full border rounded-lg px-3 py-2 text-sm mt-1' }, ['Cash', 'Credit', 'SHA / NHIF'].map((p) => h('option', { key: p, value: p }, p)))
      ),
      h('div', null, h('label', { className: 'text-xs font-semibold' }, 'Next of Kin Name'),
        h('input', { value: kinName, onChange: (e: any) => setKinName(e.target.value), className: 'w-full border rounded-lg px-3 py-2 text-sm mt-1' })
      ),
      h('div', null, h('label', { className: 'text-xs font-semibold' }, 'Next of Kin Phone'),
        h('input', { value: kinPhone, onChange: (e: any) => setKinPhone(e.target.value), className: 'w-full border rounded-lg px-3 py-2 text-sm mt-1' })
      ),
      h('div', { className: 'md:col-span-2' }, h('label', { className: 'text-xs font-semibold' }, 'Admission Diagnosis / Indication'),
        h('input', { value: admReason, onChange: (e: any) => setAdmReason(e.target.value), className: 'w-full border rounded-lg px-3 py-2 text-sm mt-1' })
      )
    ),
    h('button', { type: 'submit', disabled: loading, className: 'px-5 py-2.5 rounded-lg bg-emerald-800 text-white text-sm font-bold hover:bg-emerald-900' }, loading ? 'Admitting...' : 'Confirm Inpatient Admission')
  );

  const renderCardexModal = () => {
    if (!selectedPt) return null;
    const tabs: Array<[any, string]> = [['notes', 'Ward Rounds & Bill'], ['vitals', 'Nursing Vitals'], ['mar', 'MAR Drug Chart'], ['transfer', 'Transfer Bed'], ['discharge', 'Discharge & Print']];
    return h('div', { className: 'fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50' },
      h('div', { className: 'bg-white rounded-2xl max-w-2xl w-full p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto' },
        h('div', { className: 'flex justify-between items-start border-b pb-3' },
          h('div', null,
            h('div', { className: 'font-bold text-lg text-emerald-950' }, `${selectedPt.patient_name} (${selectedPt.admission_no || 'IPN'})`),
            h('div', { className: 'text-xs text-slate-600' }, `${selectedPt.ward_name} • ${selectedPt.bed_number} • Interim Bill: KES ${Number(selectedPt.total_amount || 0).toLocaleString()}`)
          ),
          h('button', { onClick: () => setSelectedPt(null), className: 'px-3 py-1 rounded bg-slate-100 text-xs font-bold' }, 'Close')
        ),
        h('div', { className: 'flex flex-wrap gap-1.5 border-b pb-2' },
          tabs.map(([k, lbl]) => h('button', { key: k, onClick: () => setCardexTab(k), className: cardexTab === k ? 'px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-bold' : 'px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold' }, lbl))
        ),
        cardexTab === 'notes' && h('div', { className: 'space-y-3' },
          h('div', { className: 'flex gap-2' },
            h('input', { value: roundNote, onChange: (e: any) => setRoundNote(e.target.value), placeholder: 'Enter doctor ward round or nursing note...', className: 'border rounded-lg px-3 py-2 text-sm flex-1' }),
            h('button', { onClick: handleAddRoundNote, className: 'px-4 py-2 rounded-lg bg-emerald-800 text-white text-xs font-bold' }, 'Add Note')
          ),
          h('div', { className: 'flex items-center gap-2 bg-amber-50 border border-amber-200 p-2.5 rounded-lg' },
            h('span', { className: 'text-xs font-semibold text-amber-900' }, 'Post Daily Bed Charge (Days):'),
            h('input', { type: 'number', min: 1, value: daysAdd || '', onChange: (e: any) => setDaysAdd(Number(e.target.value)), className: 'border rounded px-2 py-1 text-xs w-16 bg-white' }),
            h('button', { onClick: handleAddBedCharge, className: 'px-3 py-1 rounded bg-amber-600 text-white text-xs font-bold' }, 'Post Bed Fee')
          )
        ),
        cardexTab === 'vitals' && h('div', { className: 'grid grid-cols-2 sm:grid-cols-4 gap-2' },
          h('input', { value: vBp, onChange: (e: any) => setVBp(e.target.value), placeholder: 'BP (120/80)', className: 'border rounded-lg px-2.5 py-2 text-xs' }),
          h('input', { value: vTemp, onChange: (e: any) => setVTemp(e.target.value), placeholder: 'Temp (36.8 C)', className: 'border rounded-lg px-2.5 py-2 text-xs' }),
          h('input', { value: vPulse, onChange: (e: any) => setVPulse(e.target.value), placeholder: 'Pulse (78)', className: 'border rounded-lg px-2.5 py-2 text-xs' }),
          h('input', { value: vSpo2, onChange: (e: any) => setVSpo2(e.target.value), placeholder: 'SpO2 (98%)', className: 'border rounded-lg px-2.5 py-2 text-xs' }),
          h('button', { onClick: handleLogVitals, className: 'col-span-full py-2 rounded-lg bg-emerald-800 text-white text-xs font-bold' }, 'Log Nursing Vitals to Cardex')
        ),

        cardexTab === 'mar' && h('div', { className: 'grid grid-cols-1 sm:grid-cols-3 gap-2' },
          h('input', { value: marDrug, onChange: (e: any) => setMarDrug(e.target.value), placeholder: 'Medication name...', className: 'border rounded-lg px-2.5 py-2 text-xs' }),
          h('input', { value: marDose, onChange: (e: any) => setMarDose(e.target.value), placeholder: 'Dose (e.g. 1g BD)', className: 'border rounded-lg px-2.5 py-2 text-xs' }),
          h('select', { value: marRoute, onChange: (e: any) => setMarRoute(e.target.value), className: 'border rounded-lg px-2.5 py-2 text-xs' }, ['IV', 'Oral', 'IM', 'SC', 'Topical'].map((rt) => h('option', { key: rt, value: rt }, rt))),
          h('button', { onClick: handleLogMar, className: 'col-span-full py-2 rounded-lg bg-emerald-800 text-white text-xs font-bold' }, 'Sign MAR Drug Administration')
        ),
        cardexTab === 'transfer' && h('div', { className: 'grid grid-cols-1 sm:grid-cols-3 gap-2' },
          h('select', { value: trWard, onChange: (e: any) => { const w = WARDS.find((x) => x.name === e.target.value) || WARDS[0]; setTrWard(w.name); setTrRoom(w.rooms[0]); setTrBed(w.beds[0]); }, className: 'border rounded-lg px-2.5 py-2 text-xs' }, WARDS.map((w) => h('option', { key: w.name, value: w.name }, w.name))),
          h('select', { value: trRoom, onChange: (e: any) => setTrRoom(e.target.value), className: 'border rounded-lg px-2.5 py-2 text-xs' }, trWardObj.rooms.map((r) => h('option', { key: r, value: r }, r))),
          h('select', { value: trBed, onChange: (e: any) => setTrBed(e.target.value), className: 'border rounded-lg px-2.5 py-2 text-xs' }, trWardObj.beds.map((b) => h('option', { key: b, value: b }, b))),
          h('button', { onClick: handleTransferBed, className: 'col-span-full py-2 rounded-lg bg-amber-600 text-white text-xs font-bold' }, 'Confirm Ward / Bed Transfer')
        ),
        cardexTab === 'discharge' && h('div', { className: 'space-y-2' },
          h('input', { value: disDiag, onChange: (e: any) => setDisDiag(e.target.value), placeholder: `Final Diagnosis (${selectedPt.diagnosis || 'Enter final dx'})`, className: 'w-full border rounded-lg px-3 py-2 text-xs' }),
          h('input', { value: disMeds, onChange: (e: any) => setDisMeds(e.target.value), placeholder: 'Discharge medications & home care instructions...', className: 'w-full border rounded-lg px-3 py-2 text-xs' }),
          h('input', { value: disFollowUp, onChange: (e: any) => setDisFollowUp(e.target.value), placeholder: 'Follow-up clinic & review date...', className: 'w-full border rounded-lg px-3 py-2 text-xs' }),
          h('div', { className: 'flex gap-2' },
            h('button', { onClick: () => printDischargeSummary(selectedPt, disDiag || selectedPt.diagnosis, disMeds, disFollowUp), className: 'flex-1 py-2 rounded-lg border border-emerald-800 text-emerald-900 text-xs font-bold' }, 'Preview / Print Summary'),
            h('button', { onClick: handleDischarge, className: 'flex-1 py-2 rounded-lg bg-red-700 text-white text-xs font-bold' }, 'Discharge & Print Summary')
          )
        ),
        h('div', { className: 'bg-slate-50 border rounded-lg p-3 text-xs whitespace-pre-wrap max-h-44 overflow-y-auto font-mono text-slate-700' }, selectedPt.nursing_notes || 'No clinical cardex entries yet.')
      )
    );
  };

  const navTabs: Array<[any, string]> = [['admissions', `Admitted (${admitted.length})`], ['board', `Ward & Bed Board (${admitted.length}/${totalBeds})`], ['requests', `Requests (${requests.length})`], ['create', '+ Admit Patient']];

  return h('div', { className: 'p-4 md:p-6 max-w-7xl mx-auto space-y-5' },
    h('div', { className: 'flex flex-wrap justify-between items-center gap-3 bg-gradient-to-r from-emerald-950 to-emerald-800 text-white p-5 rounded-2xl shadow' },
      h('div', null,
        h('h1', { className: 'text-xl font-bold' }, 'Inpatient Admissions & Ward Cardex'),
        h('p', { className: 'text-xs text-emerald-100' }, 'Mwingi Specialist Hospital • Live Bed Occupancy, MAR, Nursing Vitals & Discharge')
      ),
      h('div', { className: 'flex gap-3 text-xs font-bold' },
        h('span', { className: 'px-3 py-1.5 rounded-lg bg-white/15' }, `Occupied: ${admitted.length} / ${totalBeds}`),
        h('span', { className: 'px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950' }, 'Vacant: ' + Math.max(0, totalBeds + (~admitted.length + 1)))
      )
    ),
    h('div', { className: 'flex flex-wrap gap-2' },
      navTabs.map(([k, lbl]) => h('button', { key: k, onClick: () => setTab(k), className: tab === k ? 'px-4 py-2 rounded-xl bg-emerald-900 text-white text-xs font-bold shadow' : 'px-4 py-2 rounded-xl bg-white border text-slate-700 text-xs font-semibold hover:bg-slate-50' }, lbl))
    ),
    tab === 'admissions' && renderAdmissions(),
    tab === 'board' && renderBoard(),
    tab === 'requests' && renderRequests(),
    tab === 'create' && renderCreate(),
    renderCardexModal()
  );
}


