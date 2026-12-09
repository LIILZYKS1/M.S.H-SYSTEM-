'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { HospitalPrintHeader } from '@/components/HospitalPrintHeader';

export default function DiagnosticsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [printItem, setPrintItem] = useState<any | null>(null);
  const [form, setForm] = useState({ patient_name: '', category: 'Laboratory', test_name: '', result_notes: '' });

  useEffect(() => { load(); }, []);
  async function load() {
    const { data } = await supabase.from('diagnostics').select('*').order('created_at', { ascending: false });
    if (data) setRows(data);
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('diagnostics').insert([{ ...form, status: form.result_notes ? 'Completed' : 'Pending' }]);
    setForm({ patient_name: '', category: 'Laboratory', test_name: '', result_notes: '' });
    load();
  }

  return (
    <div style={{ background: '#fff', borderRadius: 8, border: '1px solid #e2e8f0', padding: 20 }}>
      <h1 style={{ fontSize: 18, fontWeight: 700, color: '#15803d', marginBottom: 14 }}>Laboratory & Radiology Diagnostics</h1>
      <form onSubmit={add} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 18 }}>
        <input required placeholder="Patient Name" value={form.patient_name} onChange={(e) => setForm({ ...form, patient_name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }}>
          <option>Laboratory</option><option>Radiology (X-Ray)</option><option>Ultrasound</option><option>CT Scan</option>
        </select>
        <input required placeholder="Test / Scan Name" value={form.test_name} onChange={(e) => setForm({ ...form, test_name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <input placeholder="Findings / Results" value={form.result_notes} onChange={(e) => setForm({ ...form, result_notes: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <button type="submit" style={{ background: '#15803d', color: '#fff', fontWeight: 700, border: 'none', borderRadius: 6, padding: '8px 14px', cursor: 'pointer' }}>+ Save Result</button>
      </form>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((r) => (
          <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid #e2e8f0', borderRadius: 6, flexWrap: 'wrap', gap: 10 }}>
            <div><strong>{r.patient_name}</strong> [{r.category}] — <strong>{r.test_name}</strong>: {r.result_notes || 'Pending'}</div>
            <button onClick={() => setPrintItem(r)} style={{ background: '#15803d', color: '#fff', border: 'none', borderRadius: 4, padding: '6px 12px', cursor: 'pointer' }}>Print Report</button>
          </div>
        ))}
      </div>
      {printItem && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
          <div style={{ background: '#fff', padding: 24, borderRadius: 10, maxWidth: 520, width: '100%' }}>
            <div id="printable-document">
              <HospitalPrintHeader documentTitle={`${printItem.category.toUpperCase()} DIAGNOSTIC REPORT`} />
              <p><strong>Patient Name:</strong> {printItem.patient_name}</p>
              <p><strong>Examination:</strong> {printItem.test_name}</p>
              <div style={{ border: '1px solid #cbd5e1', padding: 12, marginTop: 10, minHeight: 90 }}><strong>Clinical Findings:</strong><br />{printItem.result_notes}</div>
            </div>
            <div className="no-print" style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
              <button onClick={() => window.print()} style={{ background: '#15803d', color: '#fff', padding: '8px 18px', borderRadius: 6, border: 'none', cursor: 'pointer' }}>Print Official Report</button>
              <button onClick={() => setPrintItem(null)} style={{ background: '#e2e8f0', padding: '8px 18px', borderRadius: 6, border: 'none', cursor: 'pointer' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
