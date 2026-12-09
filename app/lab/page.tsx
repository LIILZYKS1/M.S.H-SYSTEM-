'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { analyzeDiagnosticText } from '@/lib/clinicalAlerts';
import { GLOBAL_LAB_CATALOG, GlobalLabTest, LabAnalyteDef } from '@/lib/globalLabCatalog';
import HospitalPrintHeader from '@/components/HospitalPrintHeader';

type AnalyteRow = LabAnalyteDef & { id: string; panel: string; value: string };
type OrderedTestLine = {
  id: string;
  code: string;
  name: string;
  category: string;
  specimen: string;
  qty: number;
  price: number;
  mode: string;
  technician: string;
  comments: string;
  billed: boolean;
  sampleCollected: boolean;
  analytes: LabAnalyteDef[];
};

const LAB_TECHS = ['Lab Tech - Gladys K.', 'Lab Tech - Brian M.', 'Senior Technologist - Grace N.', 'Consultant Pathologist'];

function evaluateAnalyte(row: AnalyteRow): 'EMPTY' | 'NORMAL' | 'LOW' | 'HIGH' | 'CRITICAL' {
  const v = row.value.trim();
  if (!v) return 'EMPTY';
  const num = parseFloat(v);
  if (!isNaN(num)) {
    if ((row.critLow !== undefined && num <= row.critLow) || (row.critHigh !== undefined && num >= row.critHigh)) return 'CRITICAL';
    if (row.low !== undefined && num < row.low) return 'LOW';
    if (row.high !== undefined && num > row.high) return 'HIGH';
    if (row.low !== undefined || row.high !== undefined) return 'NORMAL';
  }
  if (row.qualAbnormal?.some((q) => v.toLowerCase().includes(q.toLowerCase()))) return 'HIGH';
  return 'NORMAL';
}

function getAccessionNumber(v: any) {
  const d = v?.created_at ? new Date(v.created_at) : new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const tail = String(v?.id || '0000').replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase();
  return `LAB-${ymd}-${tail}`;
}

export default function LabPage() {
  const [activeTab, setActiveTab] = useState<'requests' | 'register' | 'samples' | 'results' | 'validate' | 'completed'>('requests');
  const [queue, setQueue] = useState<any[]>([]);
  const [completed, setCompleted] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any | null>(null);

  // Patient / Walk-In Register State
  const [regMode, setRegMode] = useState<'patient' | 'walkin'>('patient');
  const [walkInName, setWalkInName] = useState('');
  const [walkInAge, setWalkInAge] = useState('');
  const [walkInGender, setWalkInGender] = useState('Female');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [payerMode, setPayerMode] = useState<'Cash' | 'SHA' | 'Insurance'>('SHA');
  const [schemeName, setSchemeName] = useState('SHA Social Health Authority');

  // Test Service Picker State (Every test in the world + Custom test)
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [testSearch, setTestSearch] = useState('');
  const [pickedCode, setPickedCode] = useState<string>(GLOBAL_LAB_CATALOG[0]?.code || 'HEM-01');
  const [customTestName, setCustomTestName] = useState('');
  const [customSpecimen, setCustomSpecimen] = useState('Serum / Whole Blood');
  const [customPrice, setCustomPrice] = useState<number>(1000);
  const [selTech, setSelTech] = useState<string>(LAB_TECHS[0]);
  const [selQty, setSelQty] = useState<number>(1);
  const [orderedLines, setOrderedLines] = useState<OrderedTestLine[]>([]);

  // Results & Validation State
  const [analytes, setAnalytes] = useState<AnalyteRow[]>([]);
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [validatorName, setValidatorName] = useState('Senior Technologist - Grace N.');
  const [loading, setLoading] = useState(false);
  const [printVisit, setPrintVisit] = useState<any | null>(null);
  const fetchAll = async () => {
    const { data: qData } = await supabase.from('hospital_visits').select('*').eq('status', 'lab').order('created_at', { ascending: true });
    if (qData) setQueue(qData);
    const { data: cData } = await supabase.from('hospital_visits').select('*').not('lab_results', 'is', null).neq('lab_results', '').order('created_at', { ascending: false }).limit(40);
    if (cData) setCompleted(cData);
  };

  useEffect(() => {
    fetchAll();
    const ch = supabase.channel('lab-smarthealth-live').on('postgres_changes', { event: '*', schema: 'public', table: 'hospital_visits' }, fetchAll).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const syncAnalytesFromLines = (lines: OrderedTestLine[]) => {
    const nextRows: AnalyteRow[] = [];
    lines.forEach((line) => {
      line.analytes.forEach((a, idx) => {
        nextRows.push({
          ...a,
          id: `${line.id}-${idx}`,
          panel: line.name,
          value: analytes.find((old) => old.parameter === a.parameter && old.panel === line.name)?.value || '',
        });
      });
    });
    setAnalytes(nextRows);
  };

  const selectVisitForLab = (v: any, targetTab: 'register' | 'samples' | 'results' = 'register') => {
    setSelected(v);
    setRegMode('patient');
    setClinicalNotes('');
    const reqStr = (v.lab_requests || '').toLowerCase();
    const matchedTests = GLOBAL_LAB_CATALOG.filter((t) => {
      const n = t.name.toLowerCase();
      return (
        reqStr.includes(n) ||
        (reqStr.includes('cbc') && t.code === 'HEM-01') ||
        (reqStr.includes('hemogram') && t.code === 'HEM-01') ||
        (reqStr.includes('esr') && t.code === 'HEM-02') ||
        (reqStr.includes('group') && t.code === 'BBK-01') ||
        (reqStr.includes('malaria') && t.code === 'PAR-01') ||
        (reqStr.includes('lft') && t.code === 'CHM-01') ||
        (reqStr.includes('uec') && t.code === 'CHM-02') ||
        (reqStr.includes('lipid') && t.code === 'CHM-03') ||
        (reqStr.includes('glucose') && t.code === 'CHM-04') ||
        (reqStr.includes('urin') && t.code === 'PAR-02') ||
        (reqStr.includes('stool') && t.code === 'PAR-03') ||
        (reqStr.includes('thyroid') && t.code === 'END-01') ||
        (reqStr.includes('hcg') && t.code === 'END-02') ||
        (reqStr.includes('widal') && t.code === 'SER-04') ||
        (reqStr.includes('pylori') && t.code === 'SER-05') ||
        (reqStr.includes('hiv') && t.code === 'SER-01')
      );
    });

    const initialLines: OrderedTestLine[] =
      matchedTests.length > 0
        ? matchedTests.map((t, i) => ({
            id: `${t.code}-${Date.now()}-${i}`,
            code: t.code,
            name: t.name,
            category: t.category,
            specimen: t.specimen,
            qty: 1,
            price: t.priceKes,
            mode: payerMode,
            technician: selTech,
            comments: '',
            billed: false,
            sampleCollected: false,
            analytes: t.analytes,
          }))
        : v.lab_requests
        ? [
            {
              id: `REQ-${Date.now()}`,
              code: 'CUSTOM',
              name: v.lab_requests,
              category: 'Doctor Ordered Investigation',
              specimen: 'Appropriate Clinical Specimen',
              qty: 1,
              price: 500,
              mode: payerMode,
              technician: selTech,
              comments: '',
              billed: false,
              sampleCollected: false,
              analytes: [{ parameter: v.lab_requests, unit: '', refRange: 'Normal / Negative' }],
            },
          ]
        : [];

    setOrderedLines(initialLines);
    syncAnalytesFromLines(initialLines);
    setActiveTab(targetTab);
  };

  const handleAddCatalogTest = () => {
    const found = GLOBAL_LAB_CATALOG.find((t) => t.code === pickedCode);
    if (!found) return;
    const newLine: OrderedTestLine = {
      id: `${found.code}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      code: found.code,
      name: found.name,
      category: found.category,
      specimen: found.specimen,
      qty: selQty,
      price: found.priceKes,
      mode: payerMode,
      technician: selTech,
      comments: '',
      billed: false,
      sampleCollected: false,
      analytes: found.analytes,
    };
    const updated = [...orderedLines, newLine];
    setOrderedLines(updated);
    syncAnalytesFromLines(updated);
  };

  const handleAddCustomTest = () => {
    if (!customTestName.trim()) { alert('Enter a custom test name.'); return; }
    const newLine: OrderedTestLine = {
      id: `CUST-${Date.now()}`,
      code: 'CUSTOM',
      name: customTestName.trim(),
      category: 'Specialized / Custom Test',
      specimen: customSpecimen || 'Clinical Specimen',
      qty: 1,
      price: Number(customPrice || 0),
      mode: payerMode,
      technician: selTech,
      comments: '',
      billed: false,
      sampleCollected: false,
      analytes: [{ parameter: customTestName.trim(), unit: '', refRange: 'Normal / Negative' }],
    };
    const updated = [...orderedLines, newLine];
    setOrderedLines(updated);
    syncAnalytesFromLines(updated);
    setCustomTestName('');
  };
  const handleSaveOrderAndBill = async (createBillNow = false) => {
    if (orderedLines.length === 0) { alert('Add at least one laboratory test first.'); return; }
    setLoading(true);
    const reqNames = orderedLines.map((l) => l.name).join(', ');
    const orderTotal = orderedLines.reduce((s, l) => s + l.price * l.qty, 0);

    if (regMode === 'walkin' || !selected) {
      if (!walkInName.trim()) { alert('Enter Walk-In Patient Full Name.'); setLoading(false); return; }
      const { data, error } = await supabase.from('hospital_visits').insert({
        patient_name: walkInName.trim(),
        age: walkInAge || null,
        gender: walkInGender,
        phone: walkInPhone || null,
        chief_complaint: `Direct / Walk-In Lab (${payerMode} - ${schemeName})`,
        lab_requests: reqNames,
        doctor_notes: 'WALK_IN_LAB',
        total_amount: createBillNow ? orderTotal : 0,
        status: 'lab',
      }).select().single();
      setLoading(false);
      if (!error && data) {
        setSelected(data);
        setRegMode('patient');
        if (createBillNow) setOrderedLines((prev) => prev.map((x) => ({ ...x, billed: true })));
        await fetchAll();
        alert(createBillNow ? `Walk-in order registered & KES ${orderTotal.toLocaleString()} pushed to Billing!` : 'Walk-in lab order saved! Proceed to Sample Collections or Results Entry.');
      } else {
        alert('Error saving walk-in order: ' + (error?.message || 'Unknown error'));
      }
      return;
    }

    const newTotal = createBillNow ? Number(selected.total_amount || 0) + orderTotal : Number(selected.total_amount || 0);
    const { error } = await supabase.from('hospital_visits').update({
      lab_requests: reqNames,
      total_amount: newTotal,
    }).eq('id', selected.id);
    setLoading(false);
    if (!error) {
      setSelected({ ...selected, lab_requests: reqNames, total_amount: newTotal });
      if (createBillNow) setOrderedLines((prev) => prev.map((x) => ({ ...x, billed: true })));
      await fetchAll();
      alert(createBillNow ? `Updated tests & pushed KES ${orderTotal.toLocaleString()} to Patient Bill!` : 'Lab test register updated!');
    } else {
      alert('Error updating lab order: ' + error.message);
    }
  };

  const detectedFlags = useMemo(() => {
    const flags: string[] = [];
    analytes.forEach((r) => {
      const st = evaluateAnalyte(r);
      if (st === 'CRITICAL') flags.push(`CRITICAL: ${r.parameter} = ${r.value} ${r.unit} (Ref: ${r.refRange})`);
      else if (st === 'HIGH') flags.push(`HIGH: ${r.parameter} = ${r.value} ${r.unit} (Ref: ${r.refRange})`);
      else if (st === 'LOW') flags.push(`LOW: ${r.parameter} = ${r.value} ${r.unit} (Ref: ${r.refRange})`);
    });
    return [...flags, ...analyzeDiagnosticText(clinicalNotes)];
  }, [analytes, clinicalNotes]);

  const handleReleaseValidatedResults = async () => {
    if (!selected) { alert('Select a patient order first.'); return; }
    const filled = analytes.filter((a) => a.value.trim() !== '');
    if (filled.length === 0 && !clinicalNotes.trim()) {
      alert('Enter laboratory findings in Results Entry before validating and releasing.');
      setActiveTab('results');
      return;
    }
    setLoading(true);
    const acc = getAccessionNumber(selected);
    const lines = filled.map((r) => {
      const st = evaluateAnalyte(r);
      const tag = st === 'CRITICAL' ? ' [CRITICAL!]' : st === 'HIGH' ? ' [HIGH]' : st === 'LOW' ? ' [LOW]' : '';
      return `• [${r.panel}] ${r.parameter}: ${r.value} ${r.unit} (Ref: ${r.refRange})${tag}`;
    });
    const summaryText = [
      `Accession: ${acc} | Validated by: ${validatorName} | ${new Date().toLocaleString()}`,
      ...lines,
      clinicalNotes.trim() ? `Pathologist / Lab Remarks: ${clinicalNotes.trim()}` : '',
    ].filter(Boolean).join('\n');

    const fullResults = (detectedFlags.length > 0 ? '[AUTO-ALERT: ABNORMAL]\n' : '[NORMAL]\n') + summaryText;
    const unbilledTotal = orderedLines.filter((l) => !l.billed).reduce((s, l) => s + l.price * l.qty, 0);
    const nextStatus = selected.doctor_notes === 'WALK_IN_LAB' ? 'billing' : 'doctor';

    const { error } = await supabase.from('hospital_visits').update({
      lab_requests: orderedLines.map((l) => l.name).join(', ') || selected.lab_requests,
      lab_results: fullResults,
      total_amount: Number(selected.total_amount || 0) + unbilledTotal,
      status: nextStatus,
    }).eq('id', selected.id);

    setLoading(false);
    if (!error) {
      await supabase.from('patient_queue').update({ department: nextStatus === 'billing' ? 'Billing & Cashier' : 'Doctor Consultation', status: 'waiting' }).eq('patient_name', selected.patient_name).eq('department', 'Laboratory');
      setPrintVisit({ ...selected, lab_results: fullResults, status: nextStatus });
      setSelected(null);
      setOrderedLines([]);
      setAnalytes([]);
      setClinicalNotes('');
      setActiveTab('completed');
      fetchAll();
    } else {
      alert('Error releasing results: ' + error.message);
    }
  };
  const categories = ['ALL', ...Array.from(new Set(GLOBAL_LAB_CATALOG.map((t) => t.category)))];
  const filteredCatalog = GLOBAL_LAB_CATALOG.filter((t) => (catFilter === 'ALL' || t.category === catFilter) && (t.name.toLowerCase().includes(testSearch.toLowerCase()) || t.code.toLowerCase().includes(testSearch.toLowerCase()) || t.category.toLowerCase().includes(testSearch.toLowerCase())));
  const filteredQueue = queue.filter((v) => (v.patient_name || '').toLowerCase().includes(search.toLowerCase()) || (v.lab_requests || '').toLowerCase().includes(search.toLowerCase()) || getAccessionNumber(v).toLowerCase().includes(search.toLowerCase()));
  const filteredCompleted = completed.filter((v) => (v.patient_name || '').toLowerCase().includes(search.toLowerCase()) || (v.lab_requests || '').toLowerCase().includes(search.toLowerCase()));
  const inp = { width: '100%', padding: '7px 10px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '12px', boxSizing: 'border-box' as const };
  const TABS = [
    { key: 'requests', label: `1. Doc Requests (${queue.length})` },
    { key: 'register', label: '2. Lab Register & Add Tests' },
    { key: 'samples', label: '3. Sample Collections' },
    { key: 'results', label: '4. Results Entry' },
    { key: 'validate', label: '5. Validate Results' },
    { key: 'completed', label: `6. Completed Tests (${completed.length})` },
  ] as const;

  return (
    <div style={{ padding: '20px 26px', maxWidth: '1500px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', background: 'linear-gradient(135deg, #043927 0%, #065f46 65%, #ea580c 100%)', color: '#fff', padding: '16px 22px', borderRadius: '14px', marginBottom: '14px' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 900, margin: 0 }}>Laboratory Information System (LIS) — Mwingi Specialist Hospital</h1>
          <p style={{ fontSize: '12px', color: '#fed7aa', margin: '3px 0 0 0' }}>Global Test Catalog • Specimen Tracking • Reference Range Auto-Flagging • Pathologist Validation • Official Reports</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button type="button" onClick={() => { setSelected(null); setRegMode('walkin'); setOrderedLines([]); setAnalytes([]); setActiveTab('register'); }} style={{ backgroundColor: '#f97316', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}>+ New Walk-In Lab Order</button>
        </div>
      </div>

      {/* 6 SmartHealth Workflow Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px', marginBottom: '16px' }}>
        {TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <button key={t.key} type="button" onClick={() => setActiveTab(t.key)} style={{ padding: '8px 14px', borderRadius: '8px', border: active ? '2px solid #ea580c' : '1px solid #cbd5e1', backgroundColor: active ? '#fff7ed' : '#ffffff', color: active ? '#c2410c' : '#334155', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DOC REQUESTS */}
      {activeTab === 'requests' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '10px', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '15px', color: '#0f172a' }}>Incoming Physician Laboratory Requests ({filteredQueue.length})</strong>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patient name, accession #, or ordered test..." style={{ ...inp, maxWidth: '320px' }} />
          </div>
          {filteredQueue.length === 0 ? (
            <div style={{ padding: '30px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>No pending doctor requests in queue. Click "+ New Walk-In Lab Order" to register a direct patient.</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left', color: '#334155' }}>
                  <th style={{ padding: '9px' }}>Accession #</th>
                  <th style={{ padding: '9px' }}>Patient Name</th>
                  <th style={{ padding: '9px' }}>Age / Sex</th>
                  <th style={{ padding: '9px' }}>Requested Investigations</th>
                  <th style={{ padding: '9px' }}>Time</th>
                  <th style={{ padding: '9px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQueue.map((v) => (
                  <tr key={v.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '9px', fontWeight: 800, color: '#065f46' }}>{getAccessionNumber(v)}</td>
                    <td style={{ padding: '9px', fontWeight: 800 }}>{v.patient_name}</td>
                    <td style={{ padding: '9px' }}>{v.age || '-'} yrs / {v.gender || '-'}</td>
                    <td style={{ padding: '9px', color: '#c2410c', fontWeight: 700 }}>{v.lab_requests || 'General Lab Work'}</td>
                    <td style={{ padding: '9px', color: '#64748b' }}>{v.created_at ? new Date(v.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</td>
                    <td style={{ padding: '9px', textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                      <button type="button" onClick={() => selectVisitForLab(v, 'register')} style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #ea580c', backgroundColor: '#fff7ed', color: '#c2410c', fontWeight: 700, cursor: 'pointer' }}>+ Add / Edit Tests</button>
                      <button type="button" onClick={() => selectVisitForLab(v, 'results')} style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', backgroundColor: '#065f46', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Enter Findings →</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {/* TAB 2: LAB REGISTER & ADD ANY TEST IN THE WORLD */}
      {activeTab === 'register' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}>
                <input type="radio" checked={regMode === 'patient'} onChange={() => setRegMode('patient')} /> Existing Queue Patient
              </label>
              <label style={{ fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}>
                <input type="radio" checked={regMode === 'walkin'} onChange={() => { setRegMode('walkin'); setSelected(null); }} /> Walk-In / Direct Patient
              </label>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <select value={payerMode} onChange={(e) => setPayerMode(e.target.value as any)} style={{ ...inp, width: '130px', fontWeight: 700 }}>
                <option value="SHA">SHA Cover</option>
                <option value="Insurance">Insurance</option>
                <option value="Cash">Cash Payer</option>
              </select>
              <input value={schemeName} onChange={(e) => setSchemeName(e.target.value)} placeholder="Scheme / Payer Name" style={{ ...inp, width: '210px' }} />
            </div>
          </div>

          {regMode === 'patient' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '10px', backgroundColor: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', marginBottom: '14px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>SELECT QUEUE PATIENT</label>
                <select value={selected?.id || ''} onChange={(e) => { const found = queue.find((x) => String(x.id) === e.target.value); if (found) selectVisitForLab(found, 'register'); }} style={inp}>
                  <option value="">-- Choose Patient from Queue --</option>
                  {queue.map((q) => <option key={q.id} value={q.id}>{q.patient_name} ({getAccessionNumber(q)})</option>)}
                </select>
              </div>
              <div><label style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>ACCESSION / VISIT NO</label><div style={{ padding: '7px 10px', fontWeight: 800, color: '#065f46', fontSize: '12px' }}>{selected ? getAccessionNumber(selected) : '-'}</div></div>
              <div><label style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>AGE / GENDER</label><div style={{ padding: '7px 10px', fontWeight: 700, fontSize: '12px' }}>{selected ? `${selected.age || '-'} yrs / ${selected.gender || '-'}` : '-'}</div></div>
              <div><label style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>LOCATION / STORE</label><div style={{ padding: '7px 10px', fontWeight: 700, fontSize: '12px' }}>Laboratory • Lab Store</div></div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.5fr', gap: '10px', backgroundColor: '#fff7ed', padding: '12px', borderRadius: '10px', border: '1px solid #fdba74', marginBottom: '14px' }}>
              <input placeholder="Walk-In Patient Full Name *" value={walkInName} onChange={(e) => setWalkInName(e.target.value)} style={inp} />
              <input placeholder="Age (yrs)" value={walkInAge} onChange={(e) => setWalkInAge(e.target.value)} style={inp} />
              <select value={walkInGender} onChange={(e) => setWalkInGender(e.target.value)} style={inp}><option value="Female">Female</option><option value="Male">Male</option></select>
              <input placeholder="Phone Number (07...)" value={walkInPhone} onChange={(e) => setWalkInPhone(e.target.value)} style={inp} />
            </div>
          )}

          {/* Global Lab Catalog Picker Bar */}
          <div style={{ backgroundColor: '#f1f5f9', padding: '12px', borderRadius: '10px', marginBottom: '12px' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#043927', marginBottom: '8px' }}>CHOOSE ANY LABORATORY TEST IN THE WORLD (FILTER BY SPECIALTY OR SEARCH):</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1.2fr 2fr 1.2fr 70px auto', gap: '8px', alignItems: 'center' }}>
              <select value={catFilter} onChange={(e) => { setCatFilter(e.target.value); const first = GLOBAL_LAB_CATALOG.find((x) => e.target.value === 'ALL' || x.category === e.target.value); if (first) setPickedCode(first.code); }} style={inp}>
                {categories.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Specialties (Global)' : c}</option>)}
              </select>
              <input value={testSearch} onChange={(e) => { setTestSearch(e.target.value); const m = GLOBAL_LAB_CATALOG.find((x) => x.name.toLowerCase().includes(e.target.value.toLowerCase())); if (m) setPickedCode(m.code); }} placeholder="Filter test name..." style={inp} />
              <select value={pickedCode} onChange={(e) => setPickedCode(e.target.value)} style={{ ...inp, fontWeight: 700 }}>
                {filteredCatalog.map((t) => <option key={t.code} value={t.code}>[{t.code}] {t.name} — KES {t.priceKes}</option>)}
              </select>
              <select value={selTech} onChange={(e) => setSelTech(e.target.value)} style={inp}>
                {LAB_TECHS.map((tc) => <option key={tc} value={tc}>{tc}</option>)}
              </select>
              <input type="number" min={1} value={selQty} onChange={(e) => setSelQty(Math.max(1, Number(e.target.value)))} style={inp} />
              <button type="button" onClick={handleAddCatalogTest} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#ea580c', color: '#fff', fontWeight: 800, fontSize: '12px', cursor: 'pointer', whiteSpace: 'nowrap' }}>+ Add Test</button>
            </div>

            {/* Custom / Rare Test Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.3fr 120px auto', gap: '8px', marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #cbd5e1' }}>
              <input value={customTestName} onChange={(e) => setCustomTestName(e.target.value)} placeholder="Or type ANY rare / specialized test name not listed above..." style={inp} />
              <input value={customSpecimen} onChange={(e) => setCustomSpecimen(e.target.value)} placeholder="Specimen type (e.g. Serum, Biopsy)" style={inp} />
              <input type="number" value={customPrice} onChange={(e) => setCustomPrice(Number(e.target.value))} placeholder="Price KES" style={inp} />
              <button type="button" onClick={handleAddCustomTest} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #065f46', backgroundColor: '#ecfdf5', color: '#065f46', fontWeight: 800, fontSize: '12px', cursor: 'pointer', whiteSpace: 'nowrap' }}>+ Add Custom Test</button>
            </div>
          </div>
          {/* Ordered Tests Table */}
          <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px', marginBottom: '12px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ backgroundColor: '#043927', color: '#fff', textAlign: 'left' }}>
                  <th style={{ padding: '8px 10px' }}>Service / Test Name</th>
                  <th style={{ padding: '8px 10px' }}>Specialty & Specimen</th>
                  <th style={{ padding: '8px 10px' }}>Technician</th>
                  <th style={{ padding: '8px 10px', width: '65px' }}>Qty</th>
                  <th style={{ padding: '8px 10px', width: '95px' }}>Price</th>
                  <th style={{ padding: '8px 10px', width: '95px' }}>Amount</th>
                  <th style={{ padding: '8px 10px', width: '95px' }}>Mode</th>
                  <th style={{ padding: '8px 10px', width: '95px' }}>Status</th>
                  <th style={{ padding: '8px 6px', width: '36px' }}></th>
                </tr>
              </thead>
              <tbody>
                {orderedLines.length === 0 ? (
                  <tr><td colSpan={9} style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>No tests added yet. Use the Global Catalog selector above to add any test in the world.</td></tr>
                ) : (
                  orderedLines.map((line, idx) => (
                    <tr key={line.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '8px 10px', fontWeight: 800, color: '#0f172a' }}>{line.name}</td>
                      <td style={{ padding: '8px 10px', color: '#475569' }}>{line.category} • <span style={{ color: '#065f46', fontWeight: 700 }}>{line.specimen}</span></td>
                      <td style={{ padding: '8px 10px' }}>{line.technician}</td>
                      <td style={{ padding: '8px 10px' }}><input type="number" min={1} value={line.qty} onChange={(e) => { const c = [...orderedLines]; c[idx].qty = Math.max(1, Number(e.target.value)); setOrderedLines(c); }} style={{ ...inp, padding: '4px 6px' }} /></td>
                      <td style={{ padding: '8px 10px' }}><input type="number" value={line.price} onChange={(e) => { const c = [...orderedLines]; c[idx].price = Number(e.target.value); setOrderedLines(c); }} style={{ ...inp, padding: '4px 6px' }} /></td>
                      <td style={{ padding: '8px 10px', fontWeight: 800 }}>KES {(line.price * line.qty).toLocaleString()}</td>
                      <td style={{ padding: '8px 10px' }}><span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 800 }}>{line.mode}</span></td>
                      <td style={{ padding: '8px 10px' }}><span style={{ backgroundColor: line.billed ? '#dbeafe' : '#fef3c7', color: line.billed ? '#1d4ed8' : '#b45309', padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 800 }}>{line.billed ? 'Billed' : 'Unbilled'}</span></td>
                      <td style={{ padding: '8px 6px', textAlign: 'center' }}><button type="button" onClick={() => { const u = orderedLines.filter((_, i) => i !== idx); setOrderedLines(u); syncAnalytesFromLines(u); }} style={{ border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer', fontWeight: 800 }}>✕</button></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div style={{ fontSize: '14px', fontWeight: 900, color: '#043927' }}>
              Total Laboratory Charges: KES {orderedLines.reduce((s, l) => s + l.price * l.qty, 0).toLocaleString()}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" disabled={loading} onClick={() => handleSaveOrderAndBill(false)} style={{ padding: '9px 14px', borderRadius: '8px', border: '1.5px solid #065f46', backgroundColor: '#ecfdf5', color: '#065f46', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>Save Test Order</button>
              <button type="button" disabled={loading} onClick={() => handleSaveOrderAndBill(true)} style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#ea580c', color: '#fff', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>💳 Create Bill & Push to Cashier/SHA</button>
              <button type="button" onClick={() => setActiveTab('samples')} style={{ padding: '9px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#065f46', color: '#fff', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>Next: Sample Collections →</button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SAMPLE COLLECTIONS */}
      {activeTab === 'samples' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div>
              <strong style={{ fontSize: '15px', color: '#0f172a' }}>Specimen Collection & Container Verification</strong>
              <div style={{ fontSize: '12px', color: '#475569' }}>Patient: <strong>{selected?.patient_name || walkInName || 'No patient selected'}</strong> {selected ? `(${getAccessionNumber(selected)})` : ''}</div>
            </div>
            <button type="button" onClick={() => setActiveTab('results')} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#065f46', color: '#fff', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>Proceed to Results Entry →</button>
          </div>
          {orderedLines.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>Select a patient from Doc Requests or add tests in Lab Register first.</div>
          ) : (
            <div style={{ display: 'grid', gap: '8px' }}>
              {orderedLines.map((line, idx) => (
                <div key={line.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', backgroundColor: line.sampleCollected ? '#ecfdf5' : '#f8fafc' }}>
                  <div>
                    <strong style={{ fontSize: '13px', color: '#0f172a' }}>{line.name}</strong>
                    <div style={{ fontSize: '12px', color: '#c2410c', fontWeight: 700 }}>Required Specimen Container: {line.specimen}</div>
                  </div>
                  <button type="button" onClick={() => { const c = [...orderedLines]; c[idx].sampleCollected = !c[idx].sampleCollected; setOrderedLines(c); }} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', backgroundColor: line.sampleCollected ? '#065f46' : '#ea580c', color: '#fff', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>
                    {line.sampleCollected ? '✓ Specimen Collected' : 'Mark Sample Collected'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* TAB 4: RESULTS ENTRY */}
      {activeTab === 'results' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div>
              <strong style={{ fontSize: '15px', color: '#0f172a' }}>Structured Laboratory Findings Entry</strong>
              <div style={{ fontSize: '12px', color: '#065f46', fontWeight: 700 }}>Patient: {selected?.patient_name || walkInName || 'Select patient from Doc Requests'} {selected ? `(${getAccessionNumber(selected)})` : ''}</div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={() => setAnalytes((prev) => [...prev, { id: `row-${Date.now()}`, panel: 'Additional Analyte', parameter: '', value: '', unit: '', refRange: '' }])} style={{ padding: '7px 12px', borderRadius: '8px', border: '1px dashed #065f46', backgroundColor: '#ecfdf5', color: '#065f46', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>+ Add Parameter Row</button>
              <button type="button" onClick={() => setActiveTab('validate')} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#ea580c', color: '#fff', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>Proceed to Validate Results →</button>
            </div>
          </div>

          {detectedFlags.length > 0 && (
            <div style={{ backgroundColor: '#fef2f2', border: '2px solid #dc2626', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: 800, marginBottom: '12px' }}>
              ⚠️ ABNORMAL / CRITICAL VALUE ALERT: {detectedFlags.join(' • ')}
            </div>
          )}

          <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px', marginBottom: '12px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left', color: '#334155' }}>
                  <th style={{ padding: '8px 10px' }}>Panel / Test</th>
                  <th style={{ padding: '8px 10px' }}>Parameter / Analyte</th>
                  <th style={{ padding: '8px 10px', width: '160px' }}>Result Finding</th>
                  <th style={{ padding: '8px 10px', width: '100px' }}>Unit</th>
                  <th style={{ padding: '8px 10px', width: '140px' }}>Reference Range</th>
                  <th style={{ padding: '8px 10px', width: '100px' }}>Auto-Flag</th>
                  <th style={{ padding: '8px 6px', width: '36px' }}></th>
                </tr>
              </thead>
              <tbody>
                {analytes.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>Select a patient from Doc Requests or add tests in Lab Register first.</td></tr>
                ) : (
                  analytes.map((row, idx) => {
                    const flag = evaluateAnalyte(row);
                    const badge = flag === 'CRITICAL' ? { bg: '#dc2626', color: '#fff', lbl: 'CRITICAL' } : flag === 'HIGH' ? { bg: '#fee2e2', color: '#b91c1c', lbl: 'HIGH ↑' } : flag === 'LOW' ? { bg: '#fef3c7', color: '#b45309', lbl: 'LOW ↓' } : flag === 'NORMAL' ? { bg: '#dcfce7', color: '#15803d', lbl: 'NORMAL' } : { bg: '#f1f5f9', color: '#64748b', lbl: 'PENDING' };
                    return (
                      <tr key={row.id} style={{ borderTop: '1px solid #e2e8f0', backgroundColor: flag === 'CRITICAL' ? '#fef2f2' : '#fff' }}>
                        <td style={{ padding: '6px 10px', color: '#475569', fontWeight: 700 }}>{row.panel}</td>
                        <td style={{ padding: '6px 10px' }}><input value={row.parameter} onChange={(e) => { const c = [...analytes]; c[idx].parameter = e.target.value; setAnalytes(c); }} style={{ ...inp, padding: '5px 8px', fontWeight: 700 }} /></td>
                        <td style={{ padding: '6px 10px' }}><input value={row.value} onChange={(e) => { const c = [...analytes]; c[idx].value = e.target.value; setAnalytes(c); }} placeholder="Enter result..." style={{ ...inp, padding: '5px 8px', fontWeight: 800, borderColor: flag === 'CRITICAL' || flag === 'HIGH' ? '#dc2626' : '#cbd5e1' }} /></td>
                        <td style={{ padding: '6px 10px' }}><input value={row.unit} onChange={(e) => { const c = [...analytes]; c[idx].unit = e.target.value; setAnalytes(c); }} style={{ ...inp, padding: '5px 8px' }} /></td>
                        <td style={{ padding: '6px 10px' }}><input value={row.refRange} onChange={(e) => { const c = [...analytes]; c[idx].refRange = e.target.value; setAnalytes(c); }} style={{ ...inp, padding: '5px 8px' }} /></td>
                        <td style={{ padding: '6px 10px' }}><span style={{ display: 'inline-block', padding: '2px 7px', borderRadius: '6px', fontSize: '10px', fontWeight: 800, backgroundColor: badge.bg, color: badge.color }}>{badge.lbl}</span></td>
                        <td style={{ padding: '6px', textAlign: 'center' }}><button type="button" onClick={() => setAnalytes(analytes.filter((_, i) => i !== idx))} style={{ border: 'none', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontWeight: 800 }}>✕</button></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>MICROSCOPY / CULTURE & SENSITIVITY / PATHOLOGIST REMARKS</label>
            <textarea rows={2} value={clinicalNotes} onChange={(e) => setClinicalNotes(e.target.value)} placeholder="Enter peripheral blood film notes, isolated organism, sensitive antibiotics, or repeat sample advice..." style={inp} />
          </div>
        </div>
      )}

      {/* TAB 5: VALIDATE RESULTS */}
      {activeTab === 'validate' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px' }}>
          <strong style={{ fontSize: '15px', color: '#0f172a' }}>Senior Technologist / Pathologist Validation & Release</strong>
          <p style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Review all entered findings below before releasing to the Doctor Consultation / EMR screen and generating the official printable report.</p>
          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
            <div style={{ fontSize: '13px', fontWeight: 800, marginBottom: '6px' }}>Patient: {selected?.patient_name || '-'} ({selected ? getAccessionNumber(selected) : '-'})</div>
            {analytes.filter((a) => a.value.trim() !== '').map((a) => (
              <div key={a.id} style={{ fontSize: '12px', padding: '3px 0' }}>
                • <strong>{a.parameter}:</strong> {a.value} {a.unit} <span style={{ color: '#64748b' }}>(Ref: {a.refRange})</span> — <strong>{evaluateAnalyte(a)}</strong>
              </div>
            ))}
            {clinicalNotes && <div style={{ fontSize: '12px', marginTop: '6px', color: '#065f46' }}><strong>Remarks:</strong> {clinicalNotes}</div>}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 800 }}>Validating Officer:</span>
              <select value={validatorName} onChange={(e) => setValidatorName(e.target.value)} style={{ ...inp, width: '250px' }}>
                {LAB_TECHS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <button type="button" disabled={loading} onClick={handleReleaseValidatedResults} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', backgroundColor: detectedFlags.length > 0 ? '#dc2626' : '#065f46', color: '#fff', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>
              {loading ? 'Validating & Releasing...' : '✓ Approve, Release to Doctor & Print Report'}
            </button>
          </div>
        </div>
      )}
      {/* TAB 6: COMPLETED TESTS */}
      {activeTab === 'completed' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '10px', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '15px', color: '#0f172a' }}>Completed & Verified Laboratory Reports ({filteredCompleted.length})</strong>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search completed reports..." style={{ ...inp, maxWidth: '300px' }} />
          </div>
          {filteredCompleted.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>No completed lab reports yet.</div>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {filteredCompleted.map((v) => {
                const isAbn = (v.lab_results || '').includes('ABNORMAL') || (v.lab_results || '').includes('CRITICAL');
                return (
                  <div key={v.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '14px', borderRadius: '10px', border: isAbn ? '1.5px solid #fca5a5' : '1px solid #e2e8f0', backgroundColor: isAbn ? '#fef2f2' : '#f8fafc' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#065f46', backgroundColor: '#d1fae5', padding: '2px 8px', borderRadius: '6px' }}>{getAccessionNumber(v)}</span>
                        <strong style={{ fontSize: '14px', color: '#0f172a' }}>{v.patient_name}</strong>
                        {isAbn && <span style={{ fontSize: '10px', fontWeight: 800, backgroundColor: '#dc2626', color: '#fff', padding: '2px 7px', borderRadius: '999px' }}>ABNORMAL FLAG</span>}
                      </div>
                      <div style={{ fontSize: '12px', color: '#475569', marginTop: '3px' }}>Tests: <strong>{v.lab_requests}</strong></div>
                      <pre style={{ margin: '6px 0 0 0', fontFamily: 'inherit', fontSize: '12px', color: '#1e293b', whiteSpace: 'pre-wrap' }}>{v.lab_results}</pre>
                    </div>
                    <button type="button" onClick={() => setPrintVisit(v)} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#ea580c', color: '#fff', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>🖨️ Print Official Report</button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* OFFICIAL PRINTABLE LAB REPORT MODAL */}
      {printVisit && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 60 }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', maxWidth: '720px', width: '100%', maxHeight: '92vh', overflowY: 'auto', padding: '28px' }}>
            <HospitalPrintHeader documentTitle="OFFICIAL CLINICAL LABORATORY REPORT" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px', fontSize: '12px', marginBottom: '16px' }}>
              <div><strong>Patient Name:</strong> {printVisit.patient_name}</div>
              <div><strong>Accession No:</strong> {getAccessionNumber(printVisit)}</div>
              <div><strong>Age / Sex:</strong> {printVisit.age || '-'} yrs / {printVisit.gender || '-'}</div>
              <div><strong>Report Date:</strong> {new Date().toLocaleString()}</div>
              <div style={{ gridColumn: '1 / -1' }}><strong>Investigation(s):</strong> {printVisit.lab_requests || 'Laboratory Panel'}</div>
            </div>
            <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '14px', marginBottom: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#043927', marginBottom: '8px', textTransform: 'uppercase' }}>Verified Laboratory Findings</div>
              <pre style={{ margin: 0, fontFamily: 'inherit', fontSize: '13px', lineHeight: 1.6, color: '#0f172a', whiteSpace: 'pre-wrap' }}>{printVisit.lab_results}</pre>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569', marginTop: '24px' }}>
              <div>Authorized Lab Technologist Sign: ______________________</div>
              <div>Pathologist Validation: ______________________</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '22px' }}>
              <button type="button" onClick={() => setPrintVisit(null)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Close</button>
              <button type="button" onClick={() => window.print()} style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', backgroundColor: '#065f46', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>🖨️ Print Official Report</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}