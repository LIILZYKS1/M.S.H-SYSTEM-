'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function AppointmentsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [form, setForm] = useState({ patient_name: '', phone: '', department: 'General OPD', doctor_name: 'Duty Clinician' });

  useEffect(() => { load(); }, []);
  async function load() {
    const { data } = await supabase.from('appointments').select('*').order('created_at', { ascending: false });
    if (data) setRows(data);
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('appointments').insert([form]);
    setForm({ patient_name: '', phone: '', department: 'General OPD', doctor_name: 'Duty Clinician' });
    load();
  }
  async function markSeen(id: string) {
    await supabase.from('appointments').update({ status: 'Completed' }).eq('id', id);
    load();
  }

  return (
    <div style={{ background: '#fff', borderRadius: 8, border: '1px solid #e2e8f0', padding: 20 }}>
      <h1 style={{ fontSize: 18, fontWeight: 700, color: '#15803d', marginBottom: 14 }}>Appointments & Outpatient Queue</h1>
      <form onSubmit={add} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 18 }}>
        <input required placeholder="Patient Name" value={form.patient_name} onChange={(e) => setForm({ ...form, patient_name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }}>
          <option>General OPD</option><option>MCH / Antenatal</option><option>Dental</option><option>Surgical Clinic</option><option>Pediatrics</option>
        </select>
        <input placeholder="Clinician" value={form.doctor_name} onChange={(e) => setForm({ ...form, doctor_name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <button type="submit" style={{ background: '#15803d', color: '#fff', fontWeight: 700, border: 'none', borderRadius: 6, padding: '8px 14px', cursor: 'pointer' }}>+ Queue Patient</button>
      </form>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}><th style={{ padding: 10 }}>Patient</th><th style={{ padding: 10 }}>Phone</th><th style={{ padding: 10 }}>Clinic</th><th style={{ padding: 10 }}>Clinician</th><th style={{ padding: 10 }}>Status</th><th style={{ padding: 10 }}>Action</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: 10, fontWeight: 700 }}>{r.patient_name}</td><td style={{ padding: 10 }}>{r.phone}</td><td style={{ padding: 10 }}>{r.department}</td><td style={{ padding: 10 }}>{r.doctor_name}</td>
              <td style={{ padding: 10 }}><span style={{ background: r.status === 'Completed' ? '#dcfce7' : '#ffedd5', color: r.status === 'Completed' ? '#15803d' : '#c2410c', padding: '3px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>{r.status}</span></td>
              <td style={{ padding: 10 }}>{r.status !== 'Completed' && <button onClick={() => markSeen(r.id)} style={{ padding: '4px 10px', borderRadius: 4, border: '1px solid #15803d', background: '#f0fdf4', color: '#15803d', cursor: 'pointer' }}>Complete</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
