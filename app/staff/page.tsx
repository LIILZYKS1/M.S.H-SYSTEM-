'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import ActivateVisitModal from '@/components/ActivateVisitModal';

export default function PatientMasterRegister() {
  const router = useRouter();
  const [patients, setPatients] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [showModal, setShowModal] = useState(false);
  const [openActionId, setOpenActionId] = useState<string | null>(null);
  const [activateTarget, setActivateTarget] = useState<{ patient: any; patientNo: string } | null>(null);
  const [form, setForm] = useState({
    full_name: '',
    gender: 'Female',
    age: '',
    phone: '',
    residence: 'MWINGI',
    sha_number: '',
    nok_name: '',
    nok_phone: '',
    nok_relation: 'Spouse',
    auto_queue: true,
    pay_mode: 'Cash',
  });

  useEffect(() => {
    fetchPatients();
  }, []);

  async function fetchPatients() {
    const { data } = await supabase
      .from('patients')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setPatients(data);
  }

  async function dispatchToTriage(patient: {
    patient_no: string;
    full_name: string;
    phone?: string;
    age?: string;
    gender?: string;
    payment_mode?: string;
  }) {
    const ageGender = patient.age
      ? patient.age + ' Years / ' + (patient.gender || '')
      : (patient.gender || '');

    const { error: visitErr } = await supabase.from('hospital_visits').insert([{
      patient_no: patient.patient_no,
      patient_name: patient.full_name,
      patient_phone: patient.phone || '',
      age_gender: ageGender,
      payment_mode: patient.payment_mode || 'Cash',
      status: 'triage',
      total_amount: 0,
      itemized_bill: [],
    }]);

    if (visitErr) {
      alert('Triage Queue Error: ' + visitErr.message);
      return;
    }

    const ticketNo = 'T-' + String(Math.floor(100 + Math.random() * 899));
    await supabase.from('patient_queue').insert([{
      ticket_number: ticketNo,
      patient_name: patient.full_name,
      department: 'Triage & Nursing',
      priority: 'Normal',
      status: 'waiting',
    }]);

    router.push('/triage');
  }

  async function handleAddPatient(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = form.full_name.trim().toUpperCase();
    const { error } = await supabase.from('patients').insert([{
      full_name: cleanName,
      gender: form.gender,
      age: form.age,
      phone: form.phone,
      residence: form.residence.trim().toUpperCase(),
      sha_number: form.sha_number,
      nok_name: form.nok_name.trim().toUpperCase(),
      nok_phone: form.nok_phone.trim(),
      nok_relation: form.nok_relation,
    }]);

    if (error) {
      alert(error.message);
      return;
    }

    const shouldQueue = form.auto_queue;
    const savedPayMode = form.pay_mode;
    const savedPhone = form.phone.trim();
    const savedAge = form.age;
    const savedGender = form.gender;
    const patNo = 'MWSH-' + String(patients.length + 1).padStart(5, '0');

    setShowModal(false);
    setForm({
      full_name: '',
      gender: 'Female',
      age: '',
      phone: '',
      residence: 'MWINGI',
      sha_number: '',
      nok_name: '',
      nok_phone: '',
      nok_relation: 'Spouse',
      auto_queue: true,
      pay_mode: 'Cash',
    });

    await fetchPatients();

    if (shouldQueue) {
      await dispatchToTriage({
        patient_no: patNo,
        full_name: cleanName,
        phone: savedPhone,
        age: savedAge,
        gender: savedGender,
        payment_mode: savedPayMode,
      });
    }
  }
  const filtered = patients.filter((p) =>
    (p.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.phone || '').includes(search) ||
    (p.residence || '').toLowerCase().includes(search.toLowerCase())
  );

  return React.createElement('div', { style: { padding: '20px 24px', maxWidth: '1400px', margin: '0 auto' } },
    React.createElement('div', {
      style: {
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #d1fae5',
        borderTop: '4px solid #065f46',
        padding: '22px',
        boxShadow: '0 10px 25px -5px rgba(6, 95, 70, 0.08)',
      }
    },
      React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' } },
        React.createElement('div', null,
          React.createElement('h1', { style: { fontSize: '20px', fontWeight: 900, color: '#043927', margin: 0 } }, 'Patient Master Register'),
          React.createElement('div', { style: { fontSize: '12px', color: '#64748b', marginTop: '2px' } }, 'Register patients, manage Next of Kin, and route directly to Triage & Live Queue')
        ),
        React.createElement('button', {
          onClick: () => setShowModal(true),
          style: {
            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
            color: '#ffffff',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '10px',
            fontWeight: 800,
            fontSize: '13px',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(234, 88, 12, 0.35)',
          }
        }, '+ New Patient')
      ),
      React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '16px' } },
        React.createElement('select', {
          value: statusFilter,
          onChange: (e: any) => setStatusFilter(e.target.value),
          style: { padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13px', fontWeight: 600 }
        },
          React.createElement('option', { value: 'Active' }, 'Active'),
          React.createElement('option', { value: 'All' }, 'All Patients')
        ),
        React.createElement('input', {
          type: 'text',
          placeholder: 'Search Patient Name...',
          value: search,
          onChange: (e: any) => setSearch(e.target.value),
          style: { padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13px' }
        }),
        React.createElement('input', {
          type: 'text',
          placeholder: 'Search Phone / Residence...',
          value: search,
          onChange: (e: any) => setSearch(e.target.value),
          style: { padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13px' }
        })
      ),
      React.createElement('div', { style: { overflowX: 'auto', paddingBottom: '180px' } },
        React.createElement('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '13px' } },
          React.createElement('thead', null,
            React.createElement('tr', { style: { background: '#ecfdf5', borderTop: '1px solid #a7f3d0', borderBottom: '1.5px solid #6ee7b7', textAlign: 'left', color: '#065f46' } },
              ['', 'Patient No', 'Patient Name', 'Gender', 'Age', 'Registration Date', 'Primary Contact', 'Residence', 'Patient Status', 'Action'].map((h, i) =>
                React.createElement('th', { key: i, style: { padding: '12px 10px', fontWeight: 800, textAlign: i === 9 ? 'right' : 'left' } }, h)
              )
            )
          ),
          React.createElement('tbody', null,
            filtered.map((p, idx) => {
              const patientNo = 'MWSH-' + String(patients.length - idx).padStart(5, '0');
              return React.createElement('tr', { key: p.id, style: { borderBottom: '1px solid #f1f5f9' } },
                React.createElement('td', { style: { padding: '10px' } },
                  React.createElement('div', {
                    style: {
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #065f46, #047857)',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: 12,
                    }
                  }, (p.full_name || 'P')[0])
                ),
                React.createElement('td', { style: { padding: '10px', fontWeight: 700, color: '#065f46' } }, patientNo),
                React.createElement('td', { style: { padding: '10px', fontWeight: 800, color: '#0f172a' } }, p.full_name),
                React.createElement('td', { style: { padding: '10px' } }, p.gender || 'N/A'),
                React.createElement('td', { style: { padding: '10px' } }, p.age ? p.age + ' Years' : '-'),
                React.createElement('td', { style: { padding: '10px' } }, p.created_at ? new Date(p.created_at).toISOString().slice(0, 10) : '-'),
                React.createElement('td', { style: { padding: '10px' } }, p.phone || '-'),
                React.createElement('td', { style: { padding: '10px' } }, p.residence || 'MWINGI'),
                React.createElement('td', { style: { padding: '10px' } },
                  React.createElement('span', { style: { background: '#dcfce7', color: '#15803d', padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 800 } }, 'Active')
                ),
                React.createElement('td', { style: { padding: '10px', textAlign: 'right', position: 'relative' } },
                  React.createElement('button', { onClick: () => setActivateTarget({ patient: p, patientNo }), style: { background: 'linear-gradient(135deg, #065f46, #047857)', color: '#fff', border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 12, cursor: 'pointer', fontWeight: 800, marginRight: 6 } }, '+ Queue'), React.createElement('button', { onClick: () => setOpenActionId(openActionId === p.id ? null : p.id),
                    style: {
                      background: '#fff7ed',
                      color: '#c2410c',
                      border: '1.5px solid #fdba74',
                      borderRadius: 6,
                      padding: '5px 11px',
                      fontSize: 12,
                      cursor: 'pointer',
                      fontWeight: 800,
                    }
                  }, 'Action'),
                  openActionId === p.id && React.createElement('div', {
                    style: {
                      position: 'absolute',
                      right: 10,
                      top: 38,
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: 10,
                      boxShadow: '0 12px 28px rgba(0,0,0,0.16)',
                      zIndex: 25,
                      minWidth: 195,
                      textAlign: 'left',
                      overflow: 'hidden',
                    }
                  },
                    React.createElement('div', {
                      onClick: () => dispatchToTriage({ patient_no: patientNo, full_name: p.full_name, phone: p.phone, age: p.age, gender: p.gender, payment_mode: 'Cash' }),
                      style: { padding: '9px 12px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', fontWeight: 700, color: '#065f46' }
                    }, '🩺 Send to Triage / EMR'),
                    React.createElement('div', {
                      onClick: async () => {
                        const { error: qErr } = await supabase.from('hospital_visits').insert([{
                          patient_no: patientNo,
                          patient_name: p.full_name,
                          patient_phone: p.phone || '',
                          age_gender: p.age ? p.age + ' Years / ' + (p.gender || '') : (p.gender || ''),
                          payment_mode: 'Cash',
                          status: 'lab',
                          total_amount: 0,
                          itemized_bill: [],
                        }]);
                        if (qErr) alert('Lab Queue Error: ' + qErr.message);
                        else router.push('/lab');
                      },
                      style: { padding: '9px 12px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9' }
                    }, '🔬 Order Lab / Radiology'),
                    React.createElement('div', {
                      onClick: () => router.push('/accounts'),
                      style: { padding: '9px 12px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9' }
                    }, '🧾 Create Bill / eTIMS'),
                    React.createElement('div', {
                      onClick: () => dispatchToTriage({ patient_no: patientNo, full_name: p.full_name, phone: p.phone, age: p.age, gender: p.gender, payment_mode: 'Cash' }),
                      style: { padding: '9px 12px', cursor: 'pointer', color: '#047857', fontWeight: 700, borderBottom: '1px solid #f1f5f9' }
                    }, '✓ Activate Visit (Cash)'),
                    React.createElement('div', {
                      onClick: () => dispatchToTriage({ patient_no: patientNo, full_name: p.full_name, phone: p.phone, age: p.age, gender: p.gender, payment_mode: 'SHA / SHIF' }),
                      style: { padding: '9px 12px', cursor: 'pointer', color: '#c2410c', fontWeight: 700, borderBottom: '1px solid #f1f5f9' }
                    }, '✓ Activate Visit (SHA)'),
                    React.createElement('div', {
                      onClick: () => {
                        alert(
                          'Patient: ' + p.full_name +
                          '\nNo: ' + patientNo +
                          '\nPhone: ' + (p.phone || '-') +
                          '\nResidence: ' + (p.residence || 'MWINGI') +
                          '\nSHA/ID: ' + (p.sha_number || 'Not Registered') +
                          '\nNext of Kin: ' + (p.nok_name || '-') + ' (' + (p.nok_relation || '-') + ') ' + (p.nok_phone || '')
                        );
                      },
                      style: { padding: '9px 12px', cursor: 'pointer', color: '#334155', borderBottom: '1px solid #f1f5f9' }
                    }, '👤 Patient Details'),
                    React.createElement('div', {
                      onClick: async () => {
                        const ref = prompt('Enter Fingerprint / SHA / National ID No:', p.sha_number || '');
                        if (ref !== null) {
                          await supabase.from('patients').update({ sha_number: ref }).eq('id', p.id);
                          fetchPatients();
                        }
                      },
                      style: { padding: '9px 12px', cursor: 'pointer', color: '#0369a1', borderBottom: '1px solid #f1f5f9' }
                    }, '🪪 Register Fingerprint / ID'),
                    React.createElement('div', { onClick: async () => { setOpenActionId(null); if (!confirm('Unqueue / Check out ' + p.full_name + ' from the active queue? (Their patient record remains saved.)')) return; await supabase.from('hospital_visits').update({ status: 'completed' }).eq('patient_name', p.full_name).neq('status', 'completed'); await supabase.from('patient_queue').update({ status: 'completed' }).eq('patient_name', p.full_name).eq('status', 'waiting'); alert(p.full_name + ' has been unqueued / checked out.'); }, style: { padding: '9px 12px', cursor: 'pointer', color: '#c2410c', fontWeight: 700, borderBottom: '1px solid #f1f5f9' } }, '✕ Unqueue / Check Out'), React.createElement('div', { onClick: async () => { if (confirm('Delete ' + p.full_name + '?')) {
                          await supabase.from('patients').delete().eq('id', p.id);
                          fetchPatients();
                        }
                      },
                      style: { padding: '9px 12px', cursor: 'pointer', color: '#dc2626', fontWeight: 700 }
                    }, '🗑️ Delete Patient')
                  )
                )
              );
            })
          )
        )
      )
    ),
    showModal && React.createElement('div', {
      style: { position: 'fixed', inset: 0, background: 'rgba(3,38,26,0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }
    },
      React.createElement('form', {
        onSubmit: handleAddPatient,
        style: { background: '#ffffff', padding: 24, borderRadius: 16, borderTop: '5px solid #ea580c', maxWidth: 460, width: '100%', display: 'flex', flexDirection: 'column', gap: 11, boxShadow: '0 24px 48px rgba(0,0,0,0.3)' }
      },
        React.createElement('h2', { style: { fontSize: 18, fontWeight: 900, color: '#043927', margin: 0 } }, 'Register New Patient'),
        React.createElement('input', { required: true, placeholder: 'Full Name (e.g. ABIGAIL KASI MUNYOKI)', value: form.full_name, onChange: (e: any) => setForm({ ...form, full_name: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } }),
        React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
          React.createElement('select', { value: form.gender, onChange: (e: any) => setForm({ ...form, gender: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } },
            React.createElement('option', { value: 'Female' }, 'Female'),
            React.createElement('option', { value: 'Male' }, 'Male')
          ),
          React.createElement('input', { required: true, type: 'number', placeholder: 'Age (Years)', value: form.age, onChange: (e: any) => setForm({ ...form, age: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } })
        ),
        React.createElement('input', { required: true, placeholder: 'Primary Contact (e.g. 0712022222)', value: form.phone, onChange: (e: any) => setForm({ ...form, phone: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } }),
        React.createElement('input', { required: true, placeholder: 'Residence (e.g. MWINGI, KATHONZWENI)', value: form.residence, onChange: (e: any) => setForm({ ...form, residence: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } }),
        React.createElement('input', { placeholder: 'SHA / Insurance Number (Optional)', value: form.sha_number, onChange: (e: any) => setForm({ ...form, sha_number: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } }),
        React.createElement('div', { style: { fontSize: 12, fontWeight: 800, color: '#043927', marginTop: 4 } }, 'Next of Kin Information'),
        React.createElement('input', { placeholder: 'Next of Kin Full Name', value: form.nok_name, onChange: (e: any) => setForm({ ...form, nok_name: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } }),
        React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
          React.createElement('input', { placeholder: 'Next of Kin Phone Number', value: form.nok_phone, onChange: (e: any) => setForm({ ...form, nok_phone: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } }),
          React.createElement('select', { value: form.nok_relation, onChange: (e: any) => setForm({ ...form, nok_relation: e.target.value }), style: { padding: 10, borderRadius: 8, border: '1.5px solid #cbd5e1' } },
            ['Spouse', 'Parent', 'Child', 'Sibling', 'Guardian', 'Other'].map((rel) => React.createElement('option', { key: rel, value: rel }, rel))
          )
        ),
        React.createElement('div', { style: { background: '#ecfdf5', border: '1px solid #a7f3d0', padding: 10, borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 } },
          React.createElement('label', { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#065f46' } },
            React.createElement('input', { type: 'checkbox', checked: form.auto_queue, onChange: (e: any) => setForm({ ...form, auto_queue: e.target.checked }) }),
            'Send to Triage Immediately'
          ),
          React.createElement('select', { value: form.pay_mode, onChange: (e: any) => setForm({ ...form, pay_mode: e.target.value }), style: { padding: 6, borderRadius: 6, border: '1px solid #6ee7b7', fontSize: 12, fontWeight: 700 } },
            React.createElement('option', { value: 'Cash' }, 'Cash'),
            React.createElement('option', { value: 'SHA / SHIF' }, 'SHA / SHIF'),
            React.createElement('option', { value: 'Corporate / Insurance' }, 'Insurance')
          )
        ),
        React.createElement('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 } },
          React.createElement('button', { type: 'button', onClick: () => setShowModal(false), style: { padding: '9px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontWeight: 700, cursor: 'pointer' } }, 'Cancel'),
          React.createElement('button', { type: 'submit', style: { padding: '9px 18px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #065f46 0%, #ea580c 100%)', color: '#fff', fontWeight: 800, cursor: 'pointer' } }, 'Save Patient')
        )
      )
    )
  , activateTarget && React.createElement(ActivateVisitModal, { patient: activateTarget.patient, patientNo: activateTarget.patientNo, onClose: () => setActivateTarget(null), onActivated: () => { setActivateTarget(null); fetchPatients(); } }));
}

