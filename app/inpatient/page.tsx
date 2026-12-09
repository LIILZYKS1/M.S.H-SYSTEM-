'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const WARDS = [
  { name: 'FEMALE WARD', rooms: ['FEMALE WARD ROOM 1', 'FEMALE WARD ROOM 2'], beds: ['BED 1','BED 2','BED 3','BED 4','BED 5','BED 6','BED 7','BED 8'], rate: 1500 },
  { name: 'MALE WARD', rooms: ['MALE WARD ROOM 1', 'MALE WARD ROOM 2'], beds: ['BED 1','BED 2','BED 3','BED 4','BED 5','BED 6','BED 7','BED 8'], rate: 1500 },
  { name: 'CHILDREN WARD', rooms: ['CHILDREN WARD ROOM 1'], beds: ['BED 1','BED 2','BED 3','BED 4','BED 5','BED 6'], rate: 1500 },
  { name: 'MATERNITY WARD', rooms: ['MATERNITY ROOM 1', 'LABOUR SUITE'], beds: ['BED 1','BED 2','BED 3','BED 4','BED 5','BED 6'], rate: 2000 },
  { name: 'PRIVATE SUITE', rooms: ['PRIVATE ROOM 1', 'PRIVATE ROOM 2'], beds: ['BED 1','BED 2'], rate: 3500 },
];
export default function SmartInpatientAdmissions() {
  const [tab, setTab] = useState<'admissions' | 'requests' | 'create'>('admissions');
  const [visits, setVisits] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [filterQ, setFilterQ] = useState('');
  const [filterWard, setFilterWard] = useState('');
  const [selectedPt, setSelectedPt] = useState<any | null>(null);
  const [roundNote, setRoundNote] = useState('');
  const [daysAdd, setDaysAdd] = useState(0);
  // Create Admission Form State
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
  const occupiedKeys = new Set(admitted.map((a) => `${a.ward_name}|${a.bed_number}`));
  const ptPool = [
    ...patients.map((p) => ({ id: p.id, name: p.full_name, no: p.patient_number, phone: p.phone, gender: p.gender || 'Female', age_gender: 'Adult / ' + (p.gender || 'Female'), residence: p.county_subcounty || 'Mwingi', visitId: null })),
    ...visits.filter((v) => !patients.some((p) => p.full_name?.toLowerCase() === v.patient_name?.toLowerCase())).map((v) => ({ id: v.id, name: v.patient_name, no: v.patient_no || v.id.slice(0, 8), phone: v.patient_phone, gender: v.gender || 'Female', age_gender: v.age_gender || 'Adult', residence: v.residence || 'Mwingi', visitId: v.status === 'admission_request' ? v.id : null })),
  ];
  const ptMatches = ptSearch.trim() ? ptPool.filter((p) => p.name?.toLowerCase().includes(ptSearch.toLowerCase()) || p.no?.toLowerCase().includes(ptSearch.toLowerCase()) || p.phone?.includes(ptSearch)).slice(0, 8) : [];

  const handleCreateAdmission = async (e: any) => {
    e.preventDefault();
    const targetName = pickedPt ? pickedPt.name : ptSearch.trim();
    if (!targetName) { alert('Please select or enter a patient name.'); return; }
    setLoading(true);
    const ipNo = 'IPN' + Math.floor(10000 + Math.random() * 89999);
    const fullBed = `${room} ${bed}`;
    const kinStr = kinName ? `NOK: ${kinName} (${kinRel}) ${kinPhone}` : '';
    const notesStr = [`Type: ${admType} (${refSource})`, `Doctor: ${doctor}`, kinStr, admNotes].filter(Boolean).join(' | ');
    const chargeLine = { dept: 'Inpatient', item: `Admission & Day 1 Bed (${ward} - ${fullBed})`, qty: 1, price: wardObj.rate };

    if (pickedPt?.visitId) {
      const prev = visits.find((v) => v.id === pickedPt.visitId);
      const prevBill = Array.isArray(prev?.itemized_bill) ? prev.itemized_bill : [];
      const { error } = await supabase.from('hospital_visits').update({
        status: 'admitted', ward_name: ward, bed_number: fullBed, admission_no: ipNo, payment_mode: payMode,
        diagnosis: admReason.trim() || prev?.diagnosis || 'Inpatient Admission',
        nursing_notes: notesStr, itemized_bill: [...prevBill, chargeLine],
        total_amount: Number(prev?.total_amount || 0) + wardObj.rate,
      }).eq('id', pickedPt.visitId);
      setLoading(false);
      if (!error) { setTab('admissions'); setPickedPt(null); setPtSearch(''); loadAll(); } else { alert(error.message); }
    } else {
      const { error } = await supabase.from('hospital_visits').insert([{
        patient_no: pickedPt?.no || 'MSH-' + Math.floor(100000 + Math.random() * 899999),
        patient_name: targetName, gender: pickedPt?.gender || 'Female', age_gender: pickedPt?.age_gender || 'Adult',
        patient_phone: pickedPt?.phone || kinPhone || '', residence: pickedPt?.residence || 'Mwingi',
        payment_mode: payMode, status: 'admitted', ward_name: ward, bed_number: fullBed, admission_no: ipNo,
        diagnosis: admReason.trim() || 'Inpatient Admission', nursing_notes: notesStr,
        itemized_bill: [chargeLine], total_amount: wardObj.rate,
      }]);
      setLoading(false);
      if (!error) { setTab('admissions'); setPickedPt(null); setPtSearch(''); loadAll(); } else { alert(error.message); }
    }
  };

  const saveCardex = async (e: any) => {
    e.preventDefault();
    if (!selectedPt) return;
    setLoading(true);
    const wRate = (WARDS.find((w) => w.name === selectedPt.ward_name) || WARDS[0]).rate;
    const extraFee = Number(daysAdd || 0) * wRate;
    const prevBill = Array.isArray(selectedPt.itemized_bill) ? selectedPt.itemized_bill : [];
    const newBill = extraFee > 0 ? [...prevBill, { dept: 'Inpatient', item: `Daily Bed & Nursing (${daysAdd}d)`, qty: Number(daysAdd), price: extraFee }] : prevBill;
    const updatedNotes = (selectedPt.doctor_notes || '') + (roundNote.trim() ? `\n[Ward Round ${new Date().toLocaleDateString()}]: ${roundNote.trim()}` : '');
    const { error } = await supabase.from('hospital_visits').update({
      doctor_notes: updatedNotes.trim(), itemized_bill: newBill, total_amount: Number(selectedPt.total_amount || 0) + extraFee,
    }).eq('id', selectedPt.id);
    setLoading(false);
    if (!error) { setRoundNote(''); setDaysAdd(0); setSelectedPt(null); loadAll(); } else { alert(error.message); }
  };

  const dischargePt = async (pt: any) => {
    await supabase.from('hospital_visits').update({ status: 'discharge' }).eq('id', pt.id);
    setSelectedPt(null); loadAll();
  };

  const filteredAdm = admitted.filter((a) =>
    (!filterQ.trim() || a.patient_name?.toLowerCase().includes(filterQ.toLowerCase()) || a.admission_no?.toLowerCase().includes(filterQ.toLowerCase())) &&
    (!filterWard || a.ward_name === filterWard)
  );

  const inp = { width: '100%', padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px', boxSizing: 'border-box' as const };
  const lbl = { display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: '2px' };

  return React.createElement('div', { style: { padding: '12px 16px', maxWidth: '1440px', margin: '0 auto' } },
    React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', marginBottom: '10px' } },
      React.createElement('div', { style: { display: 'flex', gap: '8px' } },
        React.createElement('button', { type: 'button', onClick: () => { setTab('requests'); setSelectedPt(null); }, style: { padding: '6px 14px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, backgroundColor: tab === 'requests' ? '#047857' : '#f1f5f9', color: tab === 'requests' ? '#fff' : '#334155' } }, `Requests (${requests.length})`),
        React.createElement('button', { type: 'button', onClick: () => { setTab('admissions'); setSelectedPt(null); }, style: { padding: '6px 14px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, backgroundColor: tab === 'admissions' ? '#047857' : '#f1f5f9', color: tab === 'admissions' ? '#fff' : '#334155' } }, `Admissions (${admitted.length})`)
      ),
      React.createElement('button', { type: 'button', onClick: () => { setTab('create'); setPickedPt(null); setPtSearch(''); }, style: { backgroundColor: '#0284c7', color: '#fff', padding: '7px 14px', borderRadius: '7px', fontSize: '12px', fontWeight: 800 } }, '+ Create Admission')
    ),
    tab === 'requests' && React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
      requests.length === 0 ? React.createElement('div', { style: { color: '#94a3b8', fontSize: '12px', padding: '16px', textAlign: 'center' } }, 'No pending doctor admission requests. Click "+ Create Admission" above to admit a patient directly.')
      : requests.map((r) => React.createElement('div', { key: r.id, style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderBottom: '1px solid #f1f5f9', fontSize: '12px' } },
          React.createElement('div', null, React.createElement('strong', null, r.patient_name), ' • Dx: ', r.diagnosis || 'Admission'),
          React.createElement('button', { type: 'button', onClick: () => { setPickedPt({ id: r.id, name: r.patient_name, no: r.patient_no, phone: r.patient_phone, gender: r.gender, age_gender: r.age_gender, residence: r.residence, visitId: r.id }); setPtSearch(r.patient_name); setAdmReason(r.diagnosis || ''); setTab('create'); }, style: { backgroundColor: '#047857', color: '#fff', padding: '5px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 700 } }, 'Admit Patient ->')
        ))
    ),
    tab === 'admissions' && React.createElement('div', { style: { display: 'grid', gridTemplateColumns: selectedPt ? '1fr 340px' : '1fr', gap: '12px', alignItems: 'start' } },
      React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
        React.createElement('div', { style: { display: 'flex', gap: '8px', marginBottom: '10px' } },
          React.createElement('input', { placeholder: 'Search Patient Name / IPN No...', value: filterQ, onChange: (e: any) => setFilterQ(e.target.value), style: { ...inp, maxWidth: '280px' } }),
          React.createElement('select', { value: filterWard, onChange: (e: any) => setFilterWard(e.target.value), style: { ...inp, maxWidth: '200px' } },
            React.createElement('option', { value: '' }, 'All Wards'),
            WARDS.map((w) => React.createElement('option', { key: w.name, value: w.name }, w.name))
          )
        ),
        React.createElement('div', { style: { overflowX: 'auto' } },
          React.createElement('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '11px' } },
            React.createElement('thead', null, React.createElement('tr', { style: { backgroundColor: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' } },
              ['Adm No', 'Adm Date', 'Patient Name', 'Age/Gender', 'Ward', 'Bed No', 'Contact', 'Mode', 'Action'].map((h) => React.createElement('th', { key: h, style: { padding: '7px 8px' } }, h))
            )),
            React.createElement('tbody', null, filteredAdm.length === 0 ? React.createElement('tr', null, React.createElement('td', { colSpan: 9, style: { padding: '16px', textAlign: 'center', color: '#94a3b8' } }, 'No active inpatients. Click "+ Create Admission" to admit a patient.'))
              : filteredAdm.map((a) => React.createElement('tr', { key: a.id, style: { borderBottom: '1px solid #f1f5f9' } },
                React.createElement('td', { style: { padding: '7px 8px', fontWeight: 700, color: '#0369a1' } }, a.admission_no || 'IPN-01'),
                React.createElement('td', { style: { padding: '7px 8px' } }, new Date(a.created_at).toLocaleDateString()),
                React.createElement('td', { style: { padding: '7px 8px', fontWeight: 800 } }, a.patient_name),
React.createElement('td', { style: { padding: '7px 8px' } }, a.age_gender || a.gender || '-'),
React.createElement('td', { style: { padding: '7px 8px', fontWeight: 700 } }, a.ward_name || '-'),
React.createElement('td', { style: { padding: '7px 8px' } }, a.bed_number || '-'),
React.createElement('td', { style: { padding: '7px 8px' } }, a.patient_phone || '-'),
React.createElement('td', { style: { padding: '7px 8px' } }, React.createElement('span', { style: { backgroundColor: a.payment_mode === 'Credit' || a.payment_mode === 'SHA' ? '#ea580c' : '#16a34a', color: '#fff', padding: '2px 7px', borderRadius: '4px', fontWeight: 700, fontSize: '10px' } }, a.payment_mode || 'Cash')),
React.createElement('td', { style: { padding: '7px 8px' } }, React.createElement('button', { type: 'button', onClick: () => { setSelectedPt(a); setDaysAdd(0); }, style: { backgroundColor: '#0284c7', color: '#fff', padding: '4px 10px', borderRadius: '5px', fontWeight: 700 } }, 'Select'))
))
)
)
)
),
selectedPt && React.createElement('form', { onSubmit: saveCardex, style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' } },
React.createElement('div', { style: { fontWeight: 800, fontSize: '14px', marginBottom: '4px' } }, `${selectedPt.patient_name} (${selectedPt.admission_no || ''})`),
React.createElement('div', { style: { fontSize: '11px', color: '#0369a1', fontWeight: 700, marginBottom: '8px' } }, `${selectedPt.ward_name} • ${selectedPt.bed_number} • Bill: KES ${Number(selectedPt.total_amount || 0).toLocaleString()}`),
React.createElement('textarea', { rows: 3, placeholder: 'Doctor Ward Round / Nursing Cardex Note...', value: roundNote, onChange: (e: any) => setRoundNote(e.target.value), style: { ...inp, marginBottom: '8px' } }),
React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '12px' } },
React.createElement('strong', null, 'Add Bed Days:'),
React.createElement('input', { type: 'number', min: 0, value: daysAdd, onChange: (e: any) => setDaysAdd(Number(e.target.value)), style: { width: '65px', padding: '5px', border: '1px solid #cbd5e1', borderRadius: '6px' } })
),
React.createElement('div', { style: { display: 'flex', gap: '6px' } },
React.createElement('button', { type: 'submit', disabled: loading, style: { flex: 1, backgroundColor: '#047857', color: '#fff', padding: '8px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 } }, 'Save Cardex'),
React.createElement('button', { type: 'button', onClick: () => dischargePt(selectedPt), style: { backgroundColor: '#dc2626', color: '#fff', padding: '8px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 } }, 'Discharge ->')
)
)
),
tab === 'create' && React.createElement('form', { onSubmit: handleCreateAdmission, style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px' } },
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } },
React.createElement('strong', { style: { fontSize: '15px', color: '#0f172a' } }, '← Admission Form'),
React.createElement('button', { type: 'button', onClick: () => setTab('admissions'), style: { backgroundColor: '#f1f5f9', padding: '5px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 } }, 'Cancel')
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px', marginBottom: '10px' } },
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Search Patient / Customer *'),
React.createElement('input', { required: true, placeholder: 'Type patient name, OP No, or phone...', value: ptSearch, onChange: (e: any) => { setPtSearch(e.target.value); setPickedPt(null); }, style: inp }),
ptMatches.length > 0 && !pickedPt && React.createElement('div', { style: { border: '1px solid #cbd5e1', borderRadius: '6px', marginTop: '3px', maxHeight: '110px', overflowY: 'auto' } },
ptMatches.map((m) => React.createElement('div', { key: m.id, onClick: () => { setPickedPt(m); setPtSearch(m.name); }, style: { padding: '5px 8px', fontSize: '11px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', fontWeight: 700 } }, `${m.name} (${m.no || 'Patient'})`))
)
),
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Admission Type *'),
React.createElement('select', { value: admType, onChange: (e: any) => setAdmType(e.target.value), style: inp }, ['Normal', 'Emergency', 'Maternity', 'Surgical', 'Referral'].map((t) => React.createElement('option', { key: t, value: t }, t)))
),
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Referral Source'),
React.createElement('select', { value: refSource, onChange: (e: any) => setRefSource(e.target.value), style: inp }, ['Self Referral', 'Outpatient Clinic', 'Facility Referral', 'Ambulance'].map((r) => React.createElement('option', { key: r, value: r }, r)))
)
),
React.createElement('div', { style: { fontWeight: 800, fontSize: '12px', color: '#0369a1', margin: '8px 0 4px' } }, 'Room & Bed Details'),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '10px' } },
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Ward *'),
React.createElement('select', { value: ward, onChange: (e: any) => { const w = WARDS.find((x) => x.name === e.target.value) || WARDS[0]; setWard(w.name); setRoom(w.rooms[0]); setBed(w.beds[0]); }, style: inp },
WARDS.map((w) => React.createElement('option', { key: w.name, value: w.name }, `${w.name} (KES ${w.rate}/day)`))
)
),
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Room *'),
React.createElement('select', { value: room, onChange: (e: any) => setRoom(e.target.value), style: inp }, wardObj.rooms.map((r) => React.createElement('option', { key: r, value: r }, r)))
),
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Available Bed(s) *'),
React.createElement('select', { value: bed, onChange: (e: any) => setBed(e.target.value), style: inp },
wardObj.beds.map((b) => { const busy = occupiedKeys.has(`${ward}|${room} ${b}`); return React.createElement('option', { key: b, value: b, disabled: busy }, `${b}${busy ? ' (OCCUPIED)' : ''}`); })
)
),
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Payment Mode *'),
React.createElement('select', { value: payMode, onChange: (e: any) => setPayMode(e.target.value), style: inp }, ['Credit', 'SHA', 'Cash', 'M-Pesa'].map((m) => React.createElement('option', { key: m, value: m }, m)))
)
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1.5fr 1fr 0.8fr 1fr', gap: '10px', marginBottom: '10px' } },
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Admitting Doctor / Care Person'), React.createElement('input', { value: doctor, onChange: (e: any) => setDoctor(e.target.value), style: inp })),
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Next of Kin / Emergency Name'), React.createElement('input', { placeholder: 'Full Name', value: kinName, onChange: (e: any) => setKinName(e.target.value), style: inp })),
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Relation'), React.createElement('select', { value: kinRel, onChange: (e: any) => setKinRel(e.target.value), style: inp }, ['Spouse','Parent','Child','Sibling','Guardian'].map((r) => React.createElement('option', { key: r, value: r }, r)))),
React.createElement('div', null, React.createElement('label', { style: lbl }, 'Emergency Contact'), React.createElement('input', { placeholder: '07XX XXX XXX', value: kinPhone, onChange: (e: any) => setKinPhone(e.target.value), style: inp }))
),
      React.createElement('div', { style: { backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '10px 12px', fontSize: '12px', color: '#92400e', marginBottom: '12px' } }, 'Clinical fields (Admitting Diagnosis & Ward Orders) are entered strictly by Doctors after bed assignment.'),
React.createElement('div', { style: { textAlign: 'right' } },
React.createElement('button', { type: 'submit', disabled: loading, style: { backgroundColor: '#0284c7', color: '#fff', padding: '9px 22px', borderRadius: '7px', fontSize: '13px', fontWeight: 800 } }, loading ? 'Saving...' : 'Save & Admit Patient')
)
)
);
}
