'use client';
import React, { useState, useMemo } from 'react';
import { ALL_DIAGNOSTICS, DiagnosticItem } from '@/lib/clinicalAlerts';
interface Props { defaultDept?: 'ALL' | 'LAB' | 'RADIOLOGY'; selectedItems: DiagnosticItem[]; onToggleItem: (item: DiagnosticItem) => void; }
const CHIPS = ['Fever', 'Chest Pain', 'Stroke', 'Abdominal Pain', 'Pregnancy', 'Fracture', 'Kidney', 'DVT', 'Back Pain', 'Pre-Op'];
export default function DiagnosticOrderPicker({ defaultDept = 'ALL', selectedItems, onToggleItem }: Props) {
  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<'ALL' | 'LAB' | 'RADIOLOGY'>(defaultDept);
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const categories = useMemo(() => ['ALL', ...Array.from(new Set<string>(ALL_DIAGNOSTICS.filter(i => deptFilter === 'ALL' || i.department === deptFilter).map(i => i.category)))], [deptFilter]);
  const filtered = useMemo(() => { const q = query.trim().toLowerCase(); return ALL_DIAGNOSTICS.filter(item => { if (deptFilter !== 'ALL' && item.department !== deptFilter) return false; if (catFilter !== 'ALL' && item.category !== catFilter) return false; if (!q) return true; const hay = [item.code, item.name, item.category, item.modalityOrSample, item.prepOrGuidance, ...item.indications].join(' ').toLowerCase(); return q.split(/\s+/).every(t => hay.includes(t)); }); }, [query, deptFilter, catFilter]);
  const isSelected = (code: string) => selectedItems.some(s => s.code === code);

  return (
    <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, padding: 14, background: '#f8fafc' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <strong style={{ fontSize: 15, color: '#0f172a' }}>Lab & Radiology Decision Picker ({filtered.length})</strong>
        <div style={{ display: 'flex', gap: 6 }}>{(['ALL', 'RADIOLOGY', 'LAB'] as const).map(d => (<button key={d} type='button' onClick={() => { setDeptFilter(d); setCatFilter('ALL'); }} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #94a3b8', background: deptFilter === d ? '#0f766e' : '#fff', color: deptFilter === d ? '#fff' : '#1e293b', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>{d === 'ALL' ? 'All' : d === 'RADIOLOGY' ? 'Radiology' : 'Lab EDL'}</button>))}</div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}><input type='text' value={query} onChange={e => setQuery(e.target.value)} placeholder='Search test, organ, or symptom (e.g. stroke, ct brain, doppler, malaria, fracture)...' style={{ flex: 1, padding: '9px 12px', borderRadius: 8, border: '1.5px solid #0f766e', fontSize: 14, background: '#fff' }} />{query && <button type='button' onClick={() => setQuery('')} style={{ padding: '0 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Clear</button>}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>{CHIPS.map(c => (<button key={c} type='button' onClick={() => setQuery(c)} style={{ padding: '3px 8px', borderRadius: 999, border: '1px solid #cbd5e1', background: '#e2e8f0', fontSize: 11, cursor: 'pointer' }}>{c}</button>))}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>{categories.map(cat => (<button key={cat} type='button' onClick={() => setCatFilter(cat)} style={{ padding: '4px 9px', borderRadius: 6, border: 'none', background: catFilter === cat ? '#1e293b' : '#e2e8f0', color: catFilter === cat ? '#fff' : '#334155', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>{cat}</button>))}</div>

      <div style={{ maxHeight: 360, overflowY: 'auto', display: 'grid', gap: 8 }}>
        {filtered.map(item => { const active = isSelected(item.code), isRad = item.department === 'RADIOLOGY'; return (
          <div key={item.code} onClick={() => onToggleItem(item)} style={{ padding: '10px 12px', borderRadius: 8, border: active ? '2px solid #0f766e' : '1px solid #cbd5e1', background: active ? '#f0fdfa' : '#fff', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ flex: 1 }}><div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}><span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: isRad ? '#dbeafe' : '#fef3c7', color: isRad ? '#1e40af' : '#92400e' }}>{item.department} • {item.category}</span><strong style={{ fontSize: 14 }}>{item.name}</strong><span style={{ fontSize: 11, color: '#64748b' }}>({item.modalityOrSample})</span></div><div style={{ fontSize: 12, color: '#0f766e', marginTop: 4, fontWeight: 500 }}>Guide: {item.prepOrGuidance}</div><div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}><strong>Send for:</strong> {item.indications.join(', ')}{item.normalRange ? ' | Ref: ' + item.normalRange : ''}</div></div>
            <div style={{ textAlign: 'right', minWidth: 90 }}><div style={{ fontWeight: 700, fontSize: 13 }}>{item.priceKes === 0 ? 'Free/MOH' : 'KES ' + item.priceKes.toLocaleString()}</div><span style={{ display: 'inline-block', marginTop: 6, padding: '4px 9px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: active ? '#0f766e' : '#e2e8f0', color: active ? '#fff' : '#0f172a' }}>{active ? 'Selected' : '+ Select'}</span></div>
          </div>
        ); })}
      </div>
    </div>
  );
}

