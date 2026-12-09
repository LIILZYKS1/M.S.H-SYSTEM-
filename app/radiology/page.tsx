'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { analyzeDiagnosticText, DiagnosticItem } from '@/lib/clinicalAlerts';
import DiagnosticOrderPicker from '@/components/DiagnosticOrderPicker';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export default function RadiologyPage() {
  const [queue, setQueue] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [findings, setFindings] = useState('');
  const [fee, setFee] = useState(1500);
  const [radCatalog, setRadCatalog] = useState<DiagnosticItem[]>([]);
  const toggleRadScan = (item: DiagnosticItem) => { const exists = radCatalog.some(x => x.code === item.code); const next = exists ? radCatalog.filter(x => x.code !== item.code) : [...radCatalog, item]; setRadCatalog(next); setFee(next.reduce((s, x) => s + x.priceKes, 0) || 1500); if (!exists && !findings.includes(item.name)) setFindings((findings ? findings + '\n' : '') + item.name + ' Findings: '); };
  const [loading, setLoading] = useState(false);
  const fetchQueue = async () => {
    const { data } = await supabase.from('hospital_visits').select('*').eq('status', 'radiology').order('created_at', { ascending: true });
    if (data) setQueue(data);
  };
  useEffect(() => { fetchQueue(); }, []);
  const autoFlags = analyzeDiagnosticText(findings);
  const handlePost = async (e: any) => {
    e.preventDefault();
    if (!selected || !findings.trim()) return;
    setLoading(true);
    const prefix = autoFlags.length > 0 ? '[AUTO-ALERT: ABNORMAL] ' : '[NORMAL] ';
    const { error } = await supabase.from('hospital_visits').update({
      radiology_results: prefix + findings.trim(), total_amount: Number(selected.total_amount || 0) + Number(fee || 0), status: 'doctor',
    }).eq('id', selected.id);
    setLoading(false);
    if (!error) { setSelected(null); setFindings(''); fetchQueue(); } else { alert(error.message); }
  };
  return React.createElement('div', { style: { padding: '20px 24px', maxWidth: '1400px', margin: '0 auto' } },
    React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' } },
      React.createElement('div', null,
        React.createElement('h1', { style: { fontSize: '21px', fontWeight: 800, margin: 0 } }, 'Radiology & Diagnostic Imaging (WHO Catalog)'),
        React.createElement('p', { style: { fontSize: '12px', color: '#64748b', marginTop: '2px' } }, 'Automatic Pathology Detection & Instant Red Alert Notification')
      ),
      React.createElement('span', { style: { backgroundColor: '#eff6ff', color: '#1e40af', padding: '5px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: 700 } }, `Pending Scans: ${queue.length}`)
    ),
    React.createElement('div', { style: { display: 'grid', gridTemplateColumns: selected ? '320px 1fr' : '1fr', gap: '18px', alignItems: 'start' } },
      React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' } },
        React.createElement('div', { style: { fontSize: '13px', fontWeight: 800, marginBottom: '10px' } }, 'Incoming Imaging Requests'),
        queue.length === 0 ? React.createElement('div', { style: { padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' } }, 'No pending imaging requests.')
        : queue.map((v) => React.createElement('div', { key: v.id, onClick: () => { setSelected(v); setFindings(''); }, style: { padding: '10px', borderRadius: '8px', cursor: 'pointer', marginBottom: '6px', border: selected?.id === v.id ? '2px solid #047857' : '1px solid #e2e8f0', backgroundColor: selected?.id === v.id ? '#ecfdf5' : '#f8fafc' } },
            React.createElement('div', { style: { fontWeight: 700, fontSize: '13px' } }, v.patient_name),
            React.createElement('div', { style: { fontSize: '11px', color: '#0369a1', marginTop: '3px' } }, `Ordered: ${v.radiology_requests || 'Imaging'}`)
          ))
      ),
      selected && React.createElement('form', { onSubmit: handlePost, style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px' } },
        React.createElement('div', { style: { fontWeight: 800, fontSize: '15px', marginBottom: '8px' } }, `${selected?.patient_name} — ${selected.radiology_requests || 'WHO Scan'}`),
        autoFlags.length > 0 && React.createElement('div', { style: { backgroundColor: '#fef2f2', border: '2px solid #dc2626', color: '#991b1b', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 800, marginBottom: '10px' } },
'🚨 SYSTEM AUTO-DETECTED ABNORMAL IMAGING: ', autoFlags.join('  •  ')
),
React.createElement('textarea', { rows: 4, required: true, placeholder: 'Type Radiological Findings (e.g., Right lower lobe pneumonia with pleural effusion, or Mid-shaft femur fracture)... System auto-alerts on pathology!', value: findings, onChange: (e: any) => setFindings(e.target.value), style: { width: '100%', padding: '10px', borderRadius: '8px', border: autoFlags.length > 0 ? '2px solid #dc2626' : '1px solid #cbd5e1', marginBottom: '10px', boxSizing: 'border-box' } }),
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
React.createElement('input', { type: 'number', value: fee, onChange: (e: any) => setFee(Number(e.target.value)), placeholder: 'Scan Fee (KES)', style: { width: '130px', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' } }),
React.createElement('button', { type: 'submit', disabled: loading, style: { backgroundColor: autoFlags.length > 0 ? '#dc2626' : '#047857', color: '#fff', padding: '10px 18px', borderRadius: '8px', fontWeight: 700, fontSize: '13px' } }, loading ? 'Sending...' : (autoFlags.length > 0 ? '🚨 Post Abnormal Scan -> Doctor' : 'Post Imaging Report -> Doctor'))
)
)
)
);
}

