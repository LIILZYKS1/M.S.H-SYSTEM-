'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { WHO_MEDICINES } from '@/lib/whoFormulary';
import { getClinicalAlerts, analyzeDiagnosticText, DiagnosticItem, WHO_LAB_CATALOG, WHO_RADIOLOGY_CATALOG } from '@/lib/clinicalAlerts';
import DiagnosticOrderPicker from '@/components/DiagnosticOrderPicker';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const ICD11_CODES = [
{ code: 'CA07.0', label: 'Acute Upper Respiratory Infection (URTI)' },
{ code: '1F40', label: 'Malaria due to Plasmodium falciparum' },
{ code: '1F45', label: 'Malaria, Unspecified' },
{ code: 'DA60', label: 'Gastritis / Peptic Ulcer Disease' },
{ code: '1A40.0', label: 'Acute Gastroenteritis / Diarrhoea' },
{ code: 'BA00', label: 'Essential Hypertension' },
{ code: '5A11', label: 'Type 2 Diabetes Mellitus' },
{ code: 'GC08', label: 'Urinary Tract Infection (UTI)' },
{ code: 'CA40', label: 'Pneumonia, Unspecified' },
{ code: 'ME84.2', label: 'Low Back Pain / Musculoskeletal Pain' },
{ code: '8A80', label: 'Migraine / Acute Headache' },
{ code: 'JA00', label: 'Normal Antenatal / Obstetric Care' },
];
function checkCriticalVitals(v: any): string[] { if (!v) return []; const f: string[] = []; const bp = String(v.bp || '').split('/'); const sbp = parseFloat(bp[0]); const dbp = parseFloat(bp[1]); if (!isNaN(sbp) && (sbp >= 180 || sbp <= 90)) f.push('CRITICAL BP: ' + v.bp + ' mmHg'); else if (!isNaN(dbp) && (dbp >= 120 || dbp <= 50)) f.push('CRITICAL BP: ' + v.bp + ' mmHg'); const t = parseFloat(v.temp); if (!isNaN(t) && (t >= 39.5 || t <= 35.0)) f.push('CRITICAL TEMP: ' + t + ' C'); const p = parseFloat(v.pulse); if (!isNaN(p) && (p >= 130 || p <= 45)) f.push('CRITICAL PULSE: ' + p + ' bpm'); const rr = parseFloat(v.resp_rate); if (!isNaN(rr) && (rr >= 30 || rr <= 10)) f.push('CRITICAL RR: ' + rr + ' /min'); const sp = parseFloat(v.spo2); if (!isNaN(sp) && sp <= 92) f.push('CRITICAL HYPOXIA SpO2: ' + sp + '%'); const rbs = parseFloat(v.rbs); if (!isNaN(rbs) && (rbs <= 3.5 || rbs >= 16.0)) f.push('CRITICAL RBS: ' + rbs + ' mmol/L'); return f; }
export default function ConsultationPage() {
const [queue, setQueue] = useState<any[]>([]);
const [selected, setSelected] = useState<any | null>(null);
const [chiefComp, setChiefComp] = useState('');
  const [notes, setNotes] = useState('');
const [icd11Search, setIcd11Search] = useState('');
const [icd11Code, setIcd11Code] = useState('');
const [diagnosis, setDiagnosis] = useState('');
const [labReq, setLabReq] = useState('');
const [radReq, setRadReq] = useState('');
  const [pickedOrders, setPickedOrders] = useState<DiagnosticItem[]>([]);
  const toggleDiagOrder = (item: DiagnosticItem) => { const exists = pickedOrders.some(x => x.code === item.code); const next = exists ? pickedOrders.filter(x => x.code !== item.code) : [...pickedOrders, item]; setPickedOrders(next); setLabReq(next.filter(x => x.department === 'LAB').map(x => x.name).join(', ')); setRadReq(next.filter(x => x.department === 'RADIOLOGY').map(x => x.name).join(', ')); if (!exists) setNextStation(item.department === 'RADIOLOGY' ? 'radiology' : 'lab'); };
const [procReq, setProcReq] = useState('');
const [rx, setRx] = useState(''); const [medSearch, setMedSearch] = useState('');
const [fee, setFee] = useState(1000);
const [nextStation, setNextStation] = useState('pharmacy');
const [loading, setLoading] = useState(false);
const fetchQueue = async () => {
const { data } = await supabase.from('hospital_visits').select('*').eq('status', 'doctor').order('created_at', { ascending: true });
if (data) setQueue(data);
};
useEffect(() => { fetchQueue(); }, []);
const selectPatient = (v: any) => {
setSelected(v); setChiefComp(v.chief_complaint || ''); setNotes(v.doctor_notes || ''); setIcd11Code(v.icd10_code || ''); setDiagnosis(v.diagnosis || '');
setLabReq(v.lab_requests || ''); setRadReq(v.radiology_requests || ''); setProcReq(v.procedures_ordered || '');
setRx(v.prescription || ''); setFee(v.doctor_notes ? 0 : 1000); setNextStation('pharmacy');
};
const appendOrder = (cur: string, item: string) => cur ? (cur.includes(item) ? cur : `${cur}, ${item}`) : item;
const handleSave = async (e: any) => {
e.preventDefault();
if (!selected) return; if (!diagnosis.trim() && !['lab','radiology','procedures'].includes(nextStation)) { alert('Please enter a Working/Final Diagnosis before sending to Pharmacy, Inpatient, or Accounts.'); return; }
setLoading(true);
const { error } = await supabase.from('hospital_visits').update({
chief_complaint: chiefComp.trim(), doctor_notes: notes.trim(), icd10_code: icd11Code.trim(), diagnosis: diagnosis.trim() || 'Pending Investigation',
lab_requests: labReq.trim(), radiology_requests: radReq.trim(), procedures_ordered: procReq.trim(),
prescription: rx.trim(), total_amount: Number(selected.total_amount || 0) + Number(fee || 0), status: nextStation,
}).eq('id', selected.id);
setLoading(false);
if (!error) { setSelected(null); fetchQueue(); } else { alert(error.message); }
};
const filteredIcd = ICD11_CODES.filter((i) => i.code.toLowerCase().includes(icd11Search.toLowerCase()) || i.label.toLowerCase().includes(icd11Search.toLowerCase()));
const vit = selected ? (typeof selected.vitals === 'string' ? JSON.parse(selected.vitals) : (selected.vitals || {})) : {}; const alerts = selected ? Array.from(new Set([...getClinicalAlerts({ ...selected, vitals: vit }), ...checkCriticalVitals(vit)])) : [];
const inp = { width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' as const };
const lbl = { display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: '4px' };
return React.createElement('div', { style: { padding: '20px 24px', maxWidth: '1440px', margin: '0 auto' } },
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' } },
React.createElement('div', null,
React.createElement('h1', { style: { fontSize: '21px', fontWeight: 800, margin: 0 } }, 'Doctor Consultation (EMR • WHO ICD-11 & WHO Diagnostics)'),
React.createElement('p', { style: { fontSize: '12px', color: '#64748b', marginTop: '2px' } }, 'Automatic Clinical Red Alerts, WHO ICD-11 Coding, WHO Lab & WHO Imaging Orders')
),
React.createElement('span', { style: { backgroundColor: '#eff6ff', color: '#1e40af', padding: '5px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: 700 } }, `Waiting: ${queue.length}`)
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: selected ? '320px 1fr' : '1fr', gap: '18px', alignItems: 'start' } },
React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' } },
React.createElement('div', { style: { fontSize: '13px', fontWeight: 800, marginBottom: '10px' } }, 'Consultation Queue'),
queue.length === 0 ? React.createElement('div', { style: { padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' } }, 'No patients waiting.')
: queue.map((v) => {
const pVit = typeof v.vitals === 'string' ? JSON.parse(v.vitals || '{}') : (v.vitals || {}); const pAlerts = Array.from(new Set([...getClinicalAlerts(v), ...checkCriticalVitals(pVit)]));
return React.createElement('div', { key: v.id, onClick: () => selectPatient(v), style: { padding: '11px', borderRadius: '9px', cursor: 'pointer', marginBottom: '7px', border: pAlerts.length > 0 ? '2px solid #dc2626' : (selected?.id === v.id ? '2px solid #047857' : '1px solid #e2e8f0'), backgroundColor: pAlerts.length > 0 ? '#fef2f2' : (selected?.id === v.id ? '#ecfdf5' : '#f8fafc') } },
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '13px' } },
React.createElement('span', null, v.patient_name),
pAlerts.length > 0 && React.createElement('span', { style: { backgroundColor: '#dc2626', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontSize: '10px' } }, `🚨 ${pAlerts.length} ALERT`)
),
React.createElement('div', { style: { fontSize: '11px', color: '#64748b', marginTop: '3px' } }, `CC: ${v.chief_complaint || 'See Triage'}`)
);
})
),
selected && React.createElement('form', { onSubmit: handleSave, style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px' } },
alerts.length > 0 && React.createElement('div', { style: { backgroundColor: '#fef2f2', border: '2px solid #dc2626', color: '#991b1b', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 800, marginBottom: '12px' } },
'🚨 AUTOMATIC CLINICAL RED ALERTS: ', alerts.join('  •  ')
),
React.createElement('div', { style: { backgroundColor: '#f1f5f9', padding: '10px 14px', borderRadius: '9px', marginBottom: '12px', fontSize: '12px' } },
React.createElement('strong', { style: { fontSize: '15px' } }, selected.patient_name),

React.createElement('div', { style: { marginTop: '4px', color: alerts.length > 0 ? '#dc2626' : '#0369a1', fontWeight: 900 } }, 'Triage Acuity Priority: ' + (alerts.length > 0 ? 'CRITICAL EMERGENCY — ' + (vit.priority || 'Routine').toUpperCase() : (vit.priority || 'Routine').toUpperCase())),
React.createElement('div', { style: { marginTop: '4px', backgroundColor: '#fff', padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 700 } },
  'BP: ' + (vit.bp || '-') + '  •  Temp: ' + (vit.temp || '-') + '  •  Pulse: ' + (vit.pulse || '-') + '  •  RR: ' + (vit.resp_rate || '-') + '  •  SpO2: ' + (vit.spo2 || '-') + '  •  Wt: ' + (vit.weight || '-') + '  •  Ht: ' + (vit.height || '-') + '  •  BMI: ' + (vit.bmi || '-') + '  •  RBS: ' + (vit.rbs || '-')
),
selected.nursing_notes && React.createElement('div', { style: { marginTop: '4px', backgroundColor: '#fffbeb', border: '1px solid #f59e0b', color: '#78350f', padding: '5px 8px', borderRadius: '6px' } }, React.createElement('strong', null, '📋 Nurse Triage Notes & Allergies: '), selected.nursing_notes),

selected.lab_results && React.createElement('div', { style: { marginTop: '4px', color: ((selected.lab_results.includes('ABNORMAL') || analyzeDiagnosticText(selected.lab_results).length > 0) || analyzeDiagnosticText(selected.lab_results).length > 0) ? '#dc2626' : '#065f46', fontWeight: 700 } }, `Lab: ${selected.lab_results}`),
selected.radiology_results && React.createElement('div', { style: { marginTop: '4px', color: ((selected.radiology_results.includes('ABNORMAL') || analyzeDiagnosticText(selected.radiology_results).length > 0) || analyzeDiagnosticText(selected.radiology_results).length > 0) ? '#dc2626' : '#065f46', fontWeight: 700 } }, `Radiology: ${selected.radiology_results}`)
),
React.createElement('div', { style: { marginBottom: '10px' } },
React.createElement('label', { style: lbl }, 'Clinical Notes'),
React.createElement('textarea', { rows: 2, value: notes, onChange: (e: any) => setNotes(e.target.value), style: inp })
),
React.createElement('div', { style: { marginBottom: '10px', padding: '10px', backgroundColor: '#f8fafc', borderRadius: '9px', border: '1px solid #e2e8f0' } },
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', marginBottom: '6px' } },
React.createElement('label', { style: lbl }, 'WHO ICD-11 Diagnosis Picker'),
React.createElement('input', { type: 'text', placeholder: 'Filter ICD-11...', value: icd11Search, onChange: (e: any) => setIcd11Search(e.target.value), style: { padding: '3px 8px', fontSize: '11px', border: '1px solid #cbd5e1', borderRadius: '6px' } })
),
React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '8px' } },
filteredIcd.map((c) => React.createElement('button', { key: c.code, type: 'button', onClick: () => { setIcd11Code(c.code); setDiagnosis(c.label); }, style: { padding: '3px 8px', borderRadius: '999px', fontSize: '11px', border: '1px solid #cbd5e1', backgroundColor: icd11Code === c.code ? '#047857' : '#fff', color: icd11Code === c.code ? '#fff' : '#334155', fontWeight: 600 } }, `${c.code} • ${c.label}`))
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '130px 1fr', gap: '8px' } },
React.createElement('input', { type: 'text', placeholder: 'ICD-11 Code', value: icd11Code, onChange: (e: any) => setIcd11Code(e.target.value.toUpperCase()), style: { ...inp, fontWeight: 700 } }),
React.createElement('input', { type: 'text', placeholder: 'Working / Final ICD-11 Diagnosis (Optional before Lab/Radiology)', value: diagnosis, onChange: (e: any) => setDiagnosis(e.target.value), style: inp })
)
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '10px' } },
React.createElement('div', null,
React.createElement('label', { style: lbl }, 'WHO Laboratory Catalog (Click to Add)'),
React.createElement('select', { onChange: (e: any) => { if (e.target.value) setLabReq(appendOrder(labReq, e.target.value)); e.target.value = ''; }, style: { ...inp, marginBottom: '4px', fontSize: '11px' } },
React.createElement('option', { value: '' }, '+ Select WHO Lab Test...'),
WHO_LAB_CATALOG.map((t) => React.createElement('option', { key: t.name, value: t.name }, `[${t.cat}] ${t.name}`))
),
React.createElement('input', { type: 'text', placeholder: 'Ordered Lab Tests...', value: labReq, onChange: (e: any) => setLabReq(e.target.value), style: inp })
),
React.createElement('div', null,
React.createElement('label', { style: lbl }, 'WHO Radiology & Imaging (Click to Add)'),
React.createElement('select', { onChange: (e: any) => { if (e.target.value) setRadReq(appendOrder(radReq, e.target.value)); e.target.value = ''; }, style: { ...inp, marginBottom: '4px', fontSize: '11px' } },
React.createElement('option', { value: '' }, '+ Select WHO Imaging Scan...'),
WHO_RADIOLOGY_CATALOG.map((r) => React.createElement('option', { key: r.name, value: r.name }, `[${r.mod}] ${r.name}`))
),
React.createElement('input', { type: 'text', placeholder: 'Ordered Imaging Scans...', value: radReq, onChange: (e: any) => setRadReq(e.target.value), style: inp }), React.createElement('div', { style: { gridColumn: '1 / -1', marginTop: '8px' } }, React.createElement(DiagnosticOrderPicker, { defaultDept: 'ALL', selectedItems: pickedOrders, onToggleItem: toggleDiagOrder }))
),
React.createElement('div', null,
React.createElement('label', { style: lbl }, 'Nursing Procedure'),
React.createElement('input', { type: 'text', placeholder: 'IM Diclofenac, Dressing, IV Fluids', value: procReq, onChange: (e: any) => setProcReq(e.target.value), style: inp })
)
),
React.createElement('div', { style: { marginBottom: '12px' } },
React.createElement('label', { style: lbl }, 'Prescription (Rx)'),
React.createElement('div', { style: { display: 'flex', gap: '6px', marginBottom: '4px' } }, React.createElement('input', { type: 'text', placeholder: '🔍 Search 90+ WHO Medicines (e.g. Amox, AL, Ceftriaxone, Insulin, ORS)...', value: medSearch, onChange: (e: any) => setMedSearch(e.target.value), style: { ...inp, backgroundColor: '#f0fdf4', border: '1px solid #10b981' } }) ), medSearch.trim().length > 0 && React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '6px', maxHeight: '80px', overflowY: 'auto', padding: '4px', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #cbd5e1' } }, WHO_MEDICINES.filter((m) => m.name.toLowerCase().includes(medSearch.toLowerCase()) || m.cat.toLowerCase().includes(medSearch.toLowerCase())).slice(0, 12).map((m) => React.createElement('button', { key: m.name, type: 'button', onClick: () => { const line = m.name + ' (' + m.dose + ')'; setRx(rx ? rx + '\n' + line : line); setMedSearch(''); }, style: { padding: '3px 8px', borderRadius: '6px', fontSize: '11px', backgroundColor: '#047857', color: '#fff', fontWeight: 600 } }, '+ ' + m.name + ' [' + m.dose + ']') ) ), React.createElement('textarea', { rows: 2, placeholder: 'Enter drugs & dosage...', value: rx, onChange: (e: any) => setRx(e.target.value), style: inp })
),
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
React.createElement('div', { style: { display: 'flex', gap: '8px' } },
React.createElement('select', { value: nextStation, onChange: (e: any) => setNextStation(e.target.value), style: { padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 700 } },
React.createElement('option', { value: 'pharmacy' }, 'Send to: Pharmacy'),
React.createElement('option', { value: 'lab' }, 'Send to: Laboratory'),
React.createElement('option', { value: 'radiology' }, 'Send to: Radiology'),
React.createElement('option', { value: 'procedures' }, 'Send to: Procedures'),
React.createElement('option', { value: 'admission_request' }, 'Send to: Inpatient'),
React.createElement('option', { value: 'accounts' }, 'Send to: Accounts')
),
React.createElement('input', { type: 'number', value: fee, onChange: (e: any) => setFee(Number(e.target.value)), style: { width: '85px', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' } })
),
React.createElement('button', { type: 'submit', disabled: loading, style: { backgroundColor: '#047857', color: '#fff', padding: '10px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: 700 } }, loading ? 'Saving...' : 'Sign Notes & Route'), React.createElement('button', { type: 'button', onClick: () => window.print(), style: { backgroundColor: '#1e293b', color: '#fff', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700 } }, '🖨️ Print')
)
)
)
);
}


