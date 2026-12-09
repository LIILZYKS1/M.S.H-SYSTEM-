'use client';
import { getClinicalAlerts } from '@/lib/clinicalAlerts';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export default function PaperlessFormsPage() {
  const [visits, setVisits] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [activeForm, setActiveForm] = useState<'msh_op' | 'sha_claim'>('msh_op');
  const [f, setF] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const fetchVisits = async () => {
    const { data } = await supabase.from('hospital_visits').select('*').order('created_at', { ascending: false }).limit(60);
    if (data) setVisits(data);
  };
  useEffect(() => { fetchVisits(); }, []);
  const openPatient = (v: any) => {
    setSelected(v);
    const parts = (v.patient_name || '').trim().split(' ');
    const ageSex = (v.age_gender || '').split('/');
    setF({
      scheme: v.payment_mode || 'SHA',
      date: new Date(v.created_at || Date.now()).toISOString().slice(0, 10),
      dischargeDate: new Date().toISOString().slice(0, 10),
      memberName: v.member_name || v.patient_name || '',
      memberNo: v.member_no || v.sha_ref || '',
      idNo: v.id_number || '',
      patientName: v.patient_name || '',
      lastName: parts.length > 1 ? parts[parts.length - 1] : parts[0] || '',
      firstName: parts[0] || '',
      middleName: parts.length > 2 ? parts.slice(1, -1).join(' ') : '',
      relationship: 'Self',
      age: (ageSex[0] || '').trim(),
      sex: (ageSex[1] || '').trim(),
      residence: v.residence || 'Mwingi, Kitui County',
      otherInsurance: 'No',
      referredIn: 'NO',
      referringFacility: 'N/A',
      visitType: v.admission_no ? 'Inpatient' : 'Outpatient',
      opIpNo: v.admission_no || v.patient_no || v.id.slice(0, 8),
      visitCategory: 'New',
      accommodation: v.ward || 'N/A (Outpatient)',
      disposition: 'Improved',
      referredOutInst: 'N/A',
      referredOutReason: 'N/A',
      clinicalInfo: `${v.chief_complaint ? 'Chief Complaint: ' + v.chief_complaint + '. ' : ''}${v.vitals?.bp ? 'Vitals: BP ' + v.vitals.bp + ', Temp ' + (v.vitals.temp || '') + ', Pulse ' + (v.vitals.pulse || '') + '. ' : ''}${v.doctor_notes || ''}`,
      investigations: `${v.lab_results ? 'Lab: ' + v.lab_results + '\n' : ''}${v.radiology_results ? 'Radiology: ' + v.radiology_results : ''}` || 'Nil',
      diagnosis: `${v.diagnosis || ''} ${v.icd10_code ? '(ICD-11: ' + v.icd10_code + ')' : ''}`,
      icd11: v.icd10_code || '',
      procedure: v.procedures_done || 'N/A',
      treatment: v.dispensed_drugs || v.prescription || 'Conservative management & follow-up',
      doctorName: v.admitting_doctor || 'Dr. Zaki Abdi',
      specialty: 'Medical Officer / Consultant',
      regNo: v.doctor_reg_no || 'A12489',
      claimNo: `CLM-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`,
      providerCode: 'MSH-90400-01',
      preauthNo: v.sha_ref || 'N/A',
      billAmount: Number(v.total_amount || 0),
      claimAmount: Number(v.total_amount || 0),
      unforeseen: 'None',
    });
  };
  const upd = (k: string, val: any) => setF({ ...f, [k]: val });
  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    await supabase.from('hospital_visits').update({
      member_name: f.memberName, member_no: f.memberNo, id_number: f.idNo, residence: f.residence,
      doctor_reg_no: f.regNo, discharge_summary: f.treatment, total_amount: Number(f.billAmount || 0),
      status: selected.status === 'admitted' || selected.status === 'discharge' ? 'accounts' : selected.status,
    }).eq('id', selected.id);
    setSaving(false);
    alert('Form saved to patient record!');
    fetchVisits();
  };
  const inp = { border: 'none', borderBottom: '1px dotted #334155', padding: '2px 6px', fontSize: '12px', fontFamily: 'inherit', backgroundColor: '#f8fafc', width: '100%' };
  const boxInp = { border: '1px solid #94a3b8', padding: '4px 6px', fontSize: '11px', width: '100%', boxSizing: 'border-box' as const };
  return React.createElement('div', { style: { padding: '20px 24px', maxWidth: '1440px', margin: '0 auto' } },
    React.createElement('style', null, `@media print { aside, .no-print { display: none !important; } body, main { background: #fff !important; padding: 0 !important; } .print-sheet { box-shadow: none !important; border: none !important; margin: 0 !important; width: 100% !important; } }`),
    React.createElement('div', { className: 'no-print', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' } },
      React.createElement('div', null,
        React.createElement('h1', { style: { fontSize: '21px', fontWeight: 800, margin: 0 } }, 'Paperless Medical Summary & SHA Claim Forms'),
        React.createElement('p', { style: { fontSize: '12px', color: '#64748b', marginTop: '2px' } }, 'Auto-populated from EMR, Lab, Radiology & Billing • Ready to Sign & Print')
      ),
      selected && React.createElement('div', { style: { display: 'flex', gap: '8px' } },
        React.createElement('button', { onClick: () => setActiveForm('msh_op'), style: { padding: '8px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, backgroundColor: activeForm === 'msh_op' ? '#047857' : '#e2e8f0', color: activeForm === 'msh_op' ? '#fff' : '#1e293b' } }, '1. MSH Out-Patient Claim & Summary'),
        React.createElement('button', { onClick: () => setActiveForm('sha_claim'), style: { padding: '8px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, backgroundColor: activeForm === 'sha_claim' ? '#0284c7' : '#e2e8f0', color: activeForm === 'sha_claim' ? '#fff' : '#1e293b' } }, '2. Official SHA Claim Form (SHI Act 2023)'),
        React.createElement('button', { onClick: handleSave, disabled: saving, style: { padding: '8px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, backgroundColor: '#0f172a', color: '#fff' } }, saving ? 'Saving...' : 'Save Record'),
        React.createElement('button', { onClick: () => window.print(), style: { padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, backgroundColor: '#dc2626', color: '#fff' } }, '🖨️ Print Form')
      )
    ),
    React.createElement('div', { style: { display: 'grid', gridTemplateColumns: selected ? '290px 1fr' : '1fr', gap: '18px', alignItems: 'start' } },
      React.createElement('div', { className: 'no-print', style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px' } },
        React.createElement('div', { style: { fontSize: '13px', fontWeight: 800, marginBottom: '10px' } }, 'Select Patient Record'),
        React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '75vh', overflowY: 'auto' } },
          visits.map((v) => React.createElement('div', {
            key: v.id, onClick: () => openPatient(v),
            style: { padding: '10px', borderRadius: '8px', cursor: 'pointer', border: selected?.id === v.id ? '2px solid #047857' : '1px solid #e2e8f0', backgroundColor: selected?.id === v.id ? '#ecfdf5' : '#f8fafc' }
          },
            React.createElement('div', { style: { fontWeight: 700, fontSize: '12px' } }, v.patient_name || 'Unnamed'),
            React.createElement('div', { style: { fontSize: '11px', color: '#64748b' } }, `${v.admission_no || v.patient_no || v.id.slice(0, 8)} • ${v.diagnosis || 'No Dx yet'}`)
          ))
        )
      ),
      selected && activeForm === 'msh_op' && React.createElement('div', { className: 'print-sheet', style: { backgroundColor: '#fff', border: '1px solid #cbd5e1', padding: '28px 34px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', fontFamily: 'Times New Roman, Georgia, serif', color: '#000' } },
        React.createElement('div', { style: { textAlign: 'center', borderBottom: '2px solid #000', paddingBottom: '10px', marginBottom: '14px' } },
          React.createElement('div', { style: { fontSize: '18px', fontWeight: 900 } }, 'MWINGI SPECIALIST HOSPITAL'),
          React.createElement('div', { style: { fontSize: '12px' } }, 'Along Mwingi-Kyuso Rd. Opp. NCPB Depot • P.O. BOX 25 – 90400 • TEL: 0712 022 222 • MWINGI')
        ),
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', fontWeight: 700, fontSize: '13px' } },
          React.createElement('span', { style: { textDecoration: 'underline' } }, 'SHA MEDICAL OUT-PATIENT CLAIM & CLINICAL SUMMARY FORM'),
          React.createElement('div', { style: { display: 'flex', gap: '10px' } },
            React.createElement('span', null, 'SCHEME: ', React.createElement('input', { value: f.scheme, onChange: (e: any) => upd('scheme', e.target.value), style: { ...inp, width: '100px', fontWeight: 700 } })),
            React.createElement('span', null, 'DATE: ', React.createElement('input', { type: 'date', value: f.date, onChange: (e: any) => upd('date', e.target.value), style: { ...inp, width: '120px' } }))
          )
        ),
        React.createElement('div', { style: { fontWeight: 700, fontSize: '12px', textDecoration: 'underline', marginBottom: '8px' } }, 'A.: PATIENT INFORMATION (Completed From Registration)'),
        React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: '10px', fontSize: '12px', marginBottom: '8px' } },
          React.createElement('div', null, 'Member Name: ', React.createElement('input', { value: f.memberName, onChange: (e: any) => upd('memberName', e.target.value), style: inp })),
          React.createElement('div', null, 'Member/SHA No: ', React.createElement('input', { value: f.memberNo, onChange: (e: any) => upd('memberNo', e.target.value), style: inp })),
React.createElement('div', null, 'ID. No: ', React.createElement('input', { value: f.idNo, onChange: (e: any) => upd('idNo', e.target.value), style: inp }))
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1.5fr 1fr 0.7fr 0.7fr', gap: '10px', fontSize: '12px', marginBottom: '14px' } },
React.createElement('div', null, 'Patient Name: ', React.createElement('input', { value: f.patientName, onChange: (e: any) => upd('patientName', e.target.value), style: { ...inp, fontWeight: 700 } })),
React.createElement('div', null, 'Relationship: ', React.createElement('input', { value: f.relationship, onChange: (e: any) => upd('relationship', e.target.value), style: inp })),
React.createElement('div', null, 'Age: ', React.createElement('input', { value: f.age, onChange: (e: any) => upd('age', e.target.value), style: inp })),
React.createElement('div', null, 'Sex: ', React.createElement('input', { value: f.sex, onChange: (e: any) => upd('sex', e.target.value), style: inp }))
),
React.createElement('div', { style: { fontWeight: 700, fontSize: '12px', textDecoration: 'underline', marginBottom: '8px' } }, 'B: CLINICAL INFORMATION (Auto-Filled From Triage, EMR, Lab & Pharmacy)'),
React.createElement('div', { style: { marginBottom: '10px', fontSize: '12px' } },
React.createElement('div', { style: { fontWeight: 700 } }, 'Clinical Information:'),
React.createElement('textarea', { rows: 3, value: f.clinicalInfo, onChange: (e: any) => upd('clinicalInfo', e.target.value), style: { width: '100%', border: '1px solid #cbd5e1', padding: '6px', fontSize: '12px', fontFamily: 'inherit' } })
),
React.createElement('div', { style: { marginBottom: '10px', fontSize: '12px' } },
React.createElement('div', { style: { fontWeight: 700 } }, 'Investigations (Laboratory & Radiology):'), f.alertsNote && React.createElement('div', { style: { backgroundColor: '#fef2f2', border: '1.5px solid #dc2626', color: '#991b1b', padding: '6px 10px', margin: '6px 0', fontSize: '11px', fontWeight: 700 } }, '⚠️ CLINICAL RED ALERTS / ABNORMAL FINDINGS: ' + f.alertsNote), React.createElement('span', null, ''),
React.createElement('textarea', { rows: 2, value: f.investigations, onChange: (e: any) => upd('investigations', e.target.value), style: { width: '100%', border: '1px solid #cbd5e1', padding: '6px', fontSize: '12px', fontFamily: 'inherit' } })
),
React.createElement('div', { style: { marginBottom: '10px', fontSize: '12px' } },
React.createElement('div', { style: { fontWeight: 700 } }, 'Diagnosis (with WHO ICD-11 Code):'),
React.createElement('input', { value: f.diagnosis, onChange: (e: any) => upd('diagnosis', e.target.value), style: { ...inp, fontWeight: 700, fontSize: '13px' } })
),
React.createElement('div', { style: { marginBottom: '16px', fontSize: '12px' } },
React.createElement('div', { style: { fontWeight: 700 } }, 'Treatment Given & Recommendations:'),
React.createElement('textarea', { rows: 3, value: f.treatment, onChange: (e: any) => upd('treatment', e.target.value), style: { width: '100%', border: '1px solid #cbd5e1', padding: '6px', fontSize: '12px', fontFamily: 'inherit' } })
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', fontSize: '12px', borderTop: '1px solid #000', paddingTop: '12px' } },
React.createElement('div', null, "Doctor's Name: ", React.createElement('input', { value: f.doctorName, onChange: (e: any) => upd('doctorName', e.target.value), style: { ...inp, fontWeight: 700 } })),
React.createElement('div', null, 'Specialty: ', React.createElement('input', { value: f.specialty, onChange: (e: any) => upd('specialty', e.target.value), style: inp })),
React.createElement('div', null, 'Electronic Sign / Stamp: ___________________________'),
React.createElement('div', null, 'KMPDC Reg. Number: ', React.createElement('input', { value: f.regNo, onChange: (e: any) => upd('regNo', e.target.value), style: { ...inp, fontWeight: 700 } }))
)
),
selected && activeForm === 'sha_claim' && React.createElement('div', { className: 'print-sheet', style: { backgroundColor: '#fff', border: '1px solid #000', padding: '24px 28px', fontFamily: 'Arial, sans-serif', fontSize: '11px', color: '#000' } },
React.createElement('div', { style: { textAlign: 'center', marginBottom: '10px' } },
React.createElement('div', { style: { fontWeight: 900, fontSize: '13px' } }, 'REPUBLIC OF KENYA • SOCIAL HEALTH AUTHORITY (SHA)'),
React.createElement('div', { style: { fontWeight: 700, fontSize: '11px' } }, 'SOCIAL HEALTH INSURANCE ACT, 2023 • SOCIAL HEALTH INSURANCE REGULATIONS, 2024 — CLAIMS FORM')
),
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', backgroundColor: '#f1f5f9', padding: '6px 10px', border: '1px solid #000', fontWeight: 700, marginBottom: '8px' } },
React.createElement('span', null, 'PART I - HEALTH CARE PROVIDER: MWINGI SPECIALIST HOSPITAL (PIN: P051585850Q)'),
React.createElement('span', null, 'CLAIM NO: ', React.createElement('input', { value: f.claimNo, onChange: (e: any) => upd('claimNo', e.target.value), style: { width: '130px', fontWeight: 700 } }))
),
React.createElement('div', { style: { border: '1px solid #000', padding: '8px', marginBottom: '8px' } },
React.createElement('div', { style: { fontWeight: 700, marginBottom: '6px' } }, 'PART II - PATIENT DETAILS'),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '6px' } },
React.createElement('div', null, 'Last Name: ', React.createElement('input', { value: f.lastName, onChange: (e: any) => upd('lastName', e.target.value), style: boxInp })),
React.createElement('div', null, 'First Name: ', React.createElement('input', { value: f.firstName, onChange: (e: any) => upd('firstName', e.target.value), style: boxInp })),
React.createElement('div', null, 'Middle Name: ', React.createElement('input', { value: f.middleName, onChange: (e: any) => upd('middleName', e.target.value), style: boxInp }))
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' } },
React.createElement('div', null, '3. SHA Number: ', React.createElement('input', { value: f.memberNo, onChange: (e: any) => upd('memberNo', e.target.value), style: boxInp })),
React.createElement('div', null, '4. Residence: ', React.createElement('input', { value: f.residence, onChange: (e: any) => upd('residence', e.target.value), style: boxInp })),
React.createElement('div', null, '5. Other Insurance: ', React.createElement('input', { value: f.otherInsurance, onChange: (e: any) => upd('otherInsurance', e.target.value), style: boxInp })),
React.createElement('div', null, '6. Relationship: ', React.createElement('input', { value: f.relationship, onChange: (e: any) => upd('relationship', e.target.value), style: boxInp }))
)
),
React.createElement('div', { style: { border: '1px solid #000', padding: '8px', marginBottom: '8px' } },
React.createElement('div', { style: { fontWeight: 700, marginBottom: '6px' } }, 'PART III - PATIENT VISIT & CLINICAL DETAILS'),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '6px' } },
React.createElement('div', null, 'Visit Type: ', React.createElement('select', { value: f.visitType, onChange: (e: any) => upd('visitType', e.target.value), style: boxInp },
React.createElement('option', { value: 'Outpatient' }, 'Outpatient'), React.createElement('option', { value: 'Inpatient' }, 'Inpatient'), React.createElement('option', { value: 'Day-care' }, 'Day-care')
)),
React.createElement('div', null, 'Visit/Adm Date: ', React.createElement('input', { type: 'date', value: f.date, onChange: (e: any) => upd('date', e.target.value), style: boxInp })),
React.createElement('div', null, 'OP/IP No: ', React.createElement('input', { value: f.opIpNo, onChange: (e: any) => upd('opIpNo', e.target.value), style: boxInp })),
React.createElement('div', null, 'Discharge Date: ', React.createElement('input', { type: 'date', value: f.dischargeDate, onChange: (e: any) => upd('dischargeDate', e.target.value), style: boxInp }))
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '6px' } },
React.createElement('div', null, 'Accommodation: ', React.createElement('input', { value: f.accommodation, onChange: (e: any) => upd('accommodation', e.target.value), style: boxInp })),
React.createElement('div', null, '9. Disposition: ', React.createElement('select', { value: f.disposition, onChange: (e: any) => upd('disposition', e.target.value), style: boxInp },
React.createElement('option', { value: 'Improved' }, 'Improved'), React.createElement('option', { value: 'Recovered' }, 'Recovered'), React.createElement('option', { value: 'DAMA' }, 'Discharged Against Medical Advice'), React.createElement('option', { value: 'Absconded' }, 'Absconded'), React.createElement('option', { value: 'Died' }, 'Died')
)),
React.createElement('div', null, 'Physician & Reg No: ', React.createElement('input', { value: `${f.doctorName} (${f.regNo})`, onChange: (e: any) => upd('doctorName', e.target.value), style: boxInp }))
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1.5fr 0.7fr 1fr', gap: '8px' } },
React.createElement('div', null, '12. Discharge Diagnosis: ', React.createElement('input', { value: f.diagnosis, onChange: (e: any) => upd('diagnosis', e.target.value), style: boxInp })),
React.createElement('div', null, 'ICD-11 Code: ', React.createElement('input', { value: f.icd11, onChange: (e: any) => upd('icd11', e.target.value), style: boxInp })),
React.createElement('div', null, 'Related Procedure: ', React.createElement('input', { value: f.procedure, onChange: (e: any) => upd('procedure', e.target.value), style: boxInp }))
)
),
React.createElement('div', { style: { border: '1px solid #000', padding: '8px', marginBottom: '8px' } },
React.createElement('div', { style: { fontWeight: 700, marginBottom: '6px' } }, '14. SHA HEALTH BENEFITS'),
React.createElement('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '11px' } },
React.createElement('thead', null, React.createElement('tr', { style: { backgroundColor: '#f1f5f9' } },
['Adm Date', 'Disch Date', 'ICD-11 / Code', 'Service Description', 'Preauth No', 'Bill (KES)', 'Claim (KES)'].map((h) => React.createElement('th', { key: h, style: { border: '1px solid #000', padding: '4px' } }, h))
)),
React.createElement('tbody', null, React.createElement('tr', null,
React.createElement('td', { style: { border: '1px solid #000', padding: '4px' } }, f.date),
React.createElement('td', { style: { border: '1px solid #000', padding: '4px' } }, f.dischargeDate),
React.createElement('td', { style: { border: '1px solid #000', padding: '4px', fontWeight: 700 } }, f.icd11 || 'OPD'),
React.createElement('td', { style: { border: '1px solid #000', padding: '4px' } }, f.diagnosis || 'Medical Consultation & Care'),
React.createElement('td', { style: { border: '1px solid #000', padding: '4px' } }, f.preauthNo),
React.createElement('td', { style: { border: '1px solid #000', padding: '4px' } }, React.createElement('input', { type: 'number', value: f.billAmount, onChange: (e: any) => upd('billAmount', e.target.value), style: { width: '75px' } })),
React.createElement('td', { style: { border: '1px solid #000', padding: '4px', fontWeight: 700 } }, React.createElement('input', { type: 'number', value: f.claimAmount, onChange: (e: any) => upd('claimAmount', e.target.value), style: { width: '75px', fontWeight: 700 } }))
))
)
),
React.createElement('div', { style: { border: '1px solid #000', padding: '8px', fontSize: '10px', lineHeight: 1.4 } },
React.createElement('div', { style: { marginBottom: '8px' } },
React.createElement('strong', null, 'PATIENT / AUTHORISED PERSON DECLARATION: '),
'I certify that I have received the above treatment and that the information is correct under the SHI Act 2023. Names: ',
React.createElement('strong', null, f.patientName), '   Signature: ______________________   Date: ', f.dischargeDate
),
React.createElement('div', { style: { borderTop: '1px solid #000', paddingTop: '6px' } },
React.createElement('strong', null, 'E. HOSPITAL DECLARATION: '),
`Certified true, accurate, and complete for Mwingi Specialist Hospital. Approved sum payable: Ksh. ${Number(f.claimAmount || 0).toLocaleString()}.   Signature & Stamp: ______________________   Date: ${f.dischargeDate}`
)
)
)
)
);
}



