'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export default function TriageNursingPage() {
  const [queue, setQueue] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [bpSys, setBpSys] = useState('');
  const [bpDia, setBpDia] = useState('');
  const [temp, setTemp] = useState('');
  const [pulse, setPulse] = useState('');
  const [rr, setRr] = useState('');
  const [spo2, setSpo2] = useState('');
  const [wt, setWt] = useState('');
  const [ht, setHt] = useState('');
  const [rbs, setRbs] = useState('');
  const [priority, setPriority] = useState('Routine');
  const [nextStation, setNextStation] = useState('doctor');
  const [loading, setLoading] = useState(false);

  const fetchQueue = async () => {
    const { data, error } = await supabase
      .from('hospital_visits')
      .select('*')
      .eq('status', 'triage')
      .order('created_at', { ascending: true });
    if (!error && data) setQueue(data);
  };

  useEffect(() => {
    fetchQueue();
    const ch = supabase
      .channel('triage-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hospital_visits' }, fetchQueue)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const calcBMI = () => {
    const w = parseFloat(wt), h = parseFloat(ht) / 100;
    return w > 0 && h > 0 ? (w / (h * h)).toFixed(1) : '-';
  };

  const selectPatient = (v: any) => {
    setSelected(v);
    const vit = v.vitals || {};
    setBpSys(vit.bp_systolic || '');
    setBpDia(vit.bp_diastolic || '');
    setTemp(vit.temp_num || '');
    setPulse(vit.pulse_num || '');
    setRr(vit.rr_num || '');
    setSpo2(vit.spo2_num || '');
    setWt(vit.wt_num || '');
    setHt(vit.ht_num || '');
    setRbs(vit.rbs_num || '');
    setPriority(vit.priority || 'Routine');
    setNextStation('doctor');
  };

  const handleSave = async (e: any) => {
    e.preventDefault();
    if (!selected) return;
    if ((!bpSys || !temp || !pulse) && priority !== 'Emergency') {
      alert('Please record at least BP, Temperature, and Pulse before forwarding (or set Priority to Emergency).');
      return;
    }
    setLoading(true);
    const vitalsObj = {
      bp: bpSys && bpDia ? `${bpSys}/${bpDia} mmHg` : '',
      bp_systolic: bpSys,
      bp_diastolic: bpDia,
      temp: temp ? `${temp} °C` : '',
      temp_num: temp,
      pulse: pulse ? `${pulse} bpm` : '',
      pulse_num: pulse,
      resp_rate: rr ? `${rr} /min` : '',
      rr_num: rr,
      spo2: spo2 ? `${spo2}%` : '',
      spo2_num: spo2,
      weight: wt ? `${wt} kg` : '',
      wt_num: wt,
      height: ht ? `${ht} cm` : '',
      ht_num: ht,
      bmi: calcBMI(),
      rbs: rbs ? `${rbs} mmol/L` : '',
      rbs_num: rbs,
      priority,
    };

    const { error } = await supabase
      .from('hospital_visits')
      .update({ vitals: vitalsObj, status: nextStation })
      .eq('id', selected.id);

    if (!error) {
      const nextDept = nextStation === 'procedures' ? 'Procedures & Treatment' : 'Doctor Consultation';
      await supabase
        .from('patient_queue')
        .update({ department: nextDept, priority, status: 'waiting' })
        .eq('patient_name', selected.patient_name)
        .eq('department', 'Triage & Nursing');

      setSelected(null);
      fetchQueue();
    } else {
      alert('Error saving triage: ' + error.message);
    }
    setLoading(false);
  };
  const highBP = Number(bpSys) >= 140 || Number(bpDia) >= 90;
  const fever = Number(temp) >= 38.0;
  const lowO2 = spo2 !== '' && Number(spo2) < 92;
  const inp = { width: '100%', padding: '9px 10px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' as const };
  const lbl = { display: 'block', fontSize: '11px', fontWeight: 700, color: '#065f46', marginBottom: '4px' };

  return React.createElement('div', { style: { padding: '24px 28px', maxWidth: '1440px', margin: '0 auto' } },
    React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' } },
      React.createElement('div', null,
        React.createElement('h1', { style: { fontSize: '22px', fontWeight: 900, color: '#043927', margin: 0 } }, 'Triage & Nursing Station'),
        React.createElement('p', { style: { fontSize: '13px', color: '#64748b', marginTop: '3px' } }, 'Vital Signs, BMI Calculation, Clinical Red-Flag Alerts & Acuity Routing')
      ),
      React.createElement('span', { style: { backgroundColor: '#fff7ed', color: '#c2410c', border: '1.5px solid #fdba74', padding: '6px 14px', borderRadius: '999px', fontSize: '12px', fontWeight: 800 } }, `Waiting Triage: ${queue.length}`)
    ),
    React.createElement('div', { style: { display: 'grid', gridTemplateColumns: selected ? '340px 1fr' : '1fr', gap: '20px', alignItems: 'start' } },
      React.createElement('div', { style: { backgroundColor: '#ffffff', border: '1px solid #d1fae5', borderTop: '4px solid #065f46', borderRadius: '14px', padding: '16px', boxShadow: '0 8px 20px rgba(6,95,70,0.06)' } },
        React.createElement('div', { style: { fontSize: '14px', fontWeight: 800, color: '#043927', marginBottom: '12px' } }, 'Patients Waiting for Triage'),
        queue.length === 0
          ? React.createElement('div', { style: { padding: '28px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' } }, 'No patients waiting in Triage. Check in a patient at Registration & Queue first.')
          : React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } }, queue.map((v) =>
              React.createElement('div', {
                key: v.id,
                onClick: () => selectPatient(v),
                style: {
                  padding: '12px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  border: selected?.id === v.id ? '2px solid #ea580c' : '1px solid #e2e8f0',
                  backgroundColor: selected?.id === v.id ? '#fff7ed' : '#f8fafc',
                }
              },
                React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '13px', color: '#0f172a' } },
                  React.createElement('span', null, v.patient_name || 'Unnamed'),
                  React.createElement('span', { style: { color: '#065f46', fontSize: '11px' } }, v.patient_no || v.id.slice(0, 6))
                ),
                React.createElement('div', { style: { fontSize: '11px', color: '#64748b', marginTop: '4px' } }, `${v.age_gender || 'Adult'} • Tel: ${v.patient_phone || 'N/A'} • ${v.payment_mode || 'Cash'}`)
              )
            ))
      ),
      selected && React.createElement('form', {
        onSubmit: handleSave,
        style: { backgroundColor: '#ffffff', border: '1px solid #fed7aa', borderTop: '4px solid #ea580c', borderRadius: '14px', padding: '20px', boxShadow: '0 8px 20px rgba(234,88,12,0.08)' }
      },
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', padding: '12px 16px', borderRadius: '10px', marginBottom: '16px' } },
          React.createElement('div', null,
            React.createElement('div', { style: { fontSize: '16px', fontWeight: 900, color: '#043927' } }, selected.patient_name),
            React.createElement('div', { style: { fontSize: '12px', color: '#065f46', fontWeight: 600 } }, `${selected.patient_no || ''} • ${selected.age_gender || ''} • Mode: ${selected.payment_mode || 'Cash'}`)
          ),
          React.createElement('select', {
            value: priority,
            onChange: (e: any) => setPriority(e.target.value),
            style: {
              padding: '7px 12px',
              borderRadius: '8px',
              fontWeight: 800,
              fontSize: '12px',
              border: '1px solid #cbd5e1',
              backgroundColor: priority === 'Emergency' ? '#dc2626' : priority === 'Urgent' ? '#f97316' : '#ffffff',
              color: priority === 'Emergency' || priority === 'Urgent' ? '#ffffff' : '#0f172a',
            }
          },
            React.createElement('option', { value: 'Routine' }, 'Acuity: Routine'),
            React.createElement('option', { value: 'Urgent' }, 'Acuity: Urgent'),
            React.createElement('option', { value: 'Emergency' }, 'Acuity: EMERGENCY')
          )
        ),
        (highBP || fever || lowO2) && React.createElement('div', { style: { backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, marginBottom: '14px' } },
          '⚠️ CLINICAL ALERT: ', highBP ? 'High BP (≥140/90) • ' : '', fever ? 'Fever (≥38.0°C) • ' : '', lowO2 ? 'Low SpO2 (<92%)' : ''
        ),
        React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '18px' } },
          React.createElement('div', null, React.createElement('label', { style: lbl }, 'BP Systolic (mmHg)'), React.createElement('input', { type: 'number', value: bpSys, onChange: (e: any) => setBpSys(e.target.value), placeholder: '120', style: inp })),
          React.createElement('div', null, React.createElement('label', { style: lbl }, 'BP Diastolic (mmHg)'), React.createElement('input', { type: 'number', value: bpDia, onChange: (e: any) => setBpDia(e.target.value), placeholder: '80', style: inp })),
          React.createElement('div', null, React.createElement('label', { style: lbl }, 'Temp (°C)'), React.createElement('input', { type: 'number', step: '0.1', value: temp, onChange: (e: any) => setTemp(e.target.value), placeholder: '36.8', style: inp })),
          React.createElement('div', null, React.createElement('label', { style: lbl }, 'Pulse (bpm)'), React.createElement('input', { type: 'number', value: pulse, onChange: (e: any) => setPulse(e.target.value), placeholder: '78', style: inp })),
          React.createElement('div', null, React.createElement('label', { style: lbl }, 'Resp Rate (/min)'), React.createElement('input', { type: 'number', value: rr, onChange: (e: any) => setRr(e.target.value), placeholder: '18', style: inp })),
          React.createElement('div', null, React.createElement('label', { style: lbl }, 'SpO2 (%)'), React.createElement('input', { type: 'number', value: spo2, onChange: (e: any) => setSpo2(e.target.value), placeholder: '98', style: inp })),
          React.createElement('div', null,
            React.createElement('label', { style: lbl }, 'Weight (kg) / Height (cm)'),
            React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' } },
              React.createElement('input', { type: 'number', step: '0.1', value: wt, onChange: (e: any) => setWt(e.target.value), placeholder: '70', style: inp }),
              React.createElement('input', { type: 'number', value: ht, onChange: (e: any) => setHt(e.target.value), placeholder: '170', style: inp })
            )
          ),
          React.createElement('div', null, React.createElement('label', { style: lbl }, `RBS (mmol/L) • BMI: ${calcBMI()}`), React.createElement('input', { type: 'number', step: '0.1', value: rbs, onChange: (e: any) => setRbs(e.target.value), placeholder: '5.4', style: inp }))
        ),
        React.createElement('div', { style: { display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', paddingTop: '14px', borderTop: '1px solid #f1f5f9' } },
          React.createElement('select', {
            value: nextStation,
            onChange: (e: any) => setNextStation(e.target.value),
            style: { flex: 1, minWidth: '220px', padding: '10px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '13px', fontWeight: 700, color: '#0f172a' }
          },
            React.createElement('option', { value: 'doctor' }, 'Send to: Doctor Consultation'),
            React.createElement('option', { value: 'procedures' }, 'Send to: Procedures & Treatment')
          ),
          React.createElement('button', {
            type: 'submit',
            disabled: loading,
            style: {
              background: 'linear-gradient(135deg, #065f46 0%, #ea580c 100%)',
              color: '#ffffff',
              border: 'none',
              padding: '11px 22px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 800,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 12px rgba(234,88,12,0.35)',
            }
          }, loading ? 'Forwarding...' : 'Complete Triage & Forward →')
        )
      )
    )
  );
}
