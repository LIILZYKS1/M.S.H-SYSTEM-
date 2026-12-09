'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const DEPTS = [
  { name: 'Triage & Nursing', prefix: 'T' },
  { name: 'General Consultation', prefix: 'G' },
  { name: 'Pediatrics', prefix: 'P' },
  { name: 'Dental', prefix: 'D' },
  { name: 'Laboratory', prefix: 'L' },
];

export default function PatientQueueSystem() {
  const [tab, setTab] = useState<'kiosk' | 'staff' | 'display'>('staff');
  const [queue, setQueue] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [dept, setDept] = useState('Triage & Nursing');
  const [prio, setPrio] = useState('Normal');
  const [ticket, setTicket] = useState<any>(null);
  const [room, setRoom] = useState('Room 1');

  const fetchQ = async () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    const { data } = await supabase
      .from('patient_queue')
      .select('*')
      .gte('created_at', d.toISOString())
      .order('created_at', { ascending: true });
    if (data) setQueue(data);
  };

  useEffect(() => {
    fetchQ();
    const ch = supabase
      .channel('q-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patient_queue' }, () => fetchQ())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const waiting = queue.filter((i) => i.status === 'waiting').sort((a, b) => (a.priority === 'Urgent' ? -1 : 1));
  const serving = queue.filter((i) => i.status === 'serving');
  const doneCount = queue.filter((i) => i.status === 'completed').length;

  const checkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const dObj = DEPTS.find((x) => x.name === dept) || DEPTS[0];
    const tNo = `${dObj.prefix}-${String(queue.filter((x) => x.department === dept).length + 1).padStart(3, '0')}`;
    const { data, error } = await supabase
      .from('patient_queue')
      .insert([{ ticket_number: tNo, patient_name: name.trim().toUpperCase(), department: dept, priority: prio, status: 'waiting' }])
      .select()
      .single();
    if (error) alert(error.message);
    else { setTicket(data); setName(''); fetchQ(); }
  };

  const setSt = async (id: string, status: string, counter?: string) => {
    await supabase.from('patient_queue').update({ status, ...(counter ? { counter_number: counter } : {}) }).eq('id', id);
    fetchQ();
  };

  const card: React.CSSProperties = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20 };
  const inp: React.CSSProperties = { width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', marginBottom: 10 };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 16 }}>
      <div style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>MediQueue Live — Ticket & TV Display</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['kiosk', 'staff', 'display'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', fontWeight: 700, cursor: 'pointer', background: tab === t ? '#0d9488' : '#f1f5f9', color: tab === t ? '#fff' : '#334155' }}>
              {t.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {tab === 'kiosk' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <form onSubmit={checkIn} style={card}>
            <h3>Issue Queue Ticket</h3>
            <input required placeholder="Patient Full Name" value={name} onChange={(e) => setName(e.target.value)} style={inp} />
            <select value={dept} onChange={(e) => setDept(e.target.value)} style={inp}>
              {DEPTS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select>
            <select value={prio} onChange={(e) => setPrio(e.target.value)} style={inp}>
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent</option>
            </select>
            <button type="submit" style={{ width: '100%', padding: 12, borderRadius: 8, border: 'none', background: '#0d9488', color: '#fff', fontWeight: 800 }}>Get Ticket</button>
          </form>
          {ticket && (
            <div style={{ ...card, textAlign: 'center', border: '2px dashed #0d9488' }}>
              <div style={{ fontSize: 48, fontWeight: 900 }}>{ticket.ticket_number}</div>
              <div style={{ fontWeight: 800 }}>{ticket.patient_name}</div>
              <div>{ticket.department}</div>
              <button onClick={() => window.print()} style={{ marginTop: 10, padding: '8px 14px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 6 }}>Print Slip</button>
            </div>
          )}
        </div>
      )}

      {tab === 'staff' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
            <div style={card}>Waiting: <b>{waiting.length}</b></div>
            <div style={card}>Serving: <b>{serving.length}</b></div>
            <div style={card}>Completed: <b>{doneCount}</b></div>
            <div style={{ ...card, background: '#0d9488', color: '#fff' }}>
              <select value={room} onChange={(e) => setRoom(e.target.value)} style={{ width: '100%', marginBottom: 6, color: '#000' }}>
                {['Triage Bay 1', 'Room 1', 'Room 2', 'Room 3', 'Lab Desk'].map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <button onClick={() => waiting[0] && setSt(waiting[0].id, 'serving', room)} style={{ width: '100%', padding: 8, background: '#fff', color: '#0f766e', fontWeight: 800, border: 'none', borderRadius: 6 }}>Call Next</button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={card}>
              <h3>Serving</h3>
              {serving.map((x) => (
                <div key={x.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 10, border: '1px solid #99f6e4', borderRadius: 8, marginBottom: 8 }}>
                  <span><b>{x.ticket_number}</b> {x.patient_name} ({x.counter_number || room})</span>
                  <button onClick={() => setSt(x.id, 'completed')} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 10px' }}>Complete</button>
                </div>
              ))}
            </div>
            <div style={card}>
              <h3>Waiting</h3>
              {waiting.map((x) => (
                <div key={x.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 10, border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 8 }}>
                  <span><b>{x.ticket_number}</b> {x.patient_name} - {x.department}</span>
                  <button onClick={() => setSt(x.id, 'serving', room)} style={{ background: '#0d9488', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 10px' }}>Call</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'display' && (
        <div style={{ background: '#0f172a', color: '#fff', borderRadius: 12, padding: 24 }}>
          <h2 style={{ color: '#2dd4bf', marginTop: 0 }}>NOW SERVING — MWINGI SPECIALIST HOSPITAL</h2>
          {serving.map((t) => (
            <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 16, border: '2px solid #14b8a6', borderRadius: 10, marginBottom: 10, fontSize: 28, fontWeight: 900 }}>
              <span>{t.ticket_number} — {t.patient_name}</span>
              <span style={{ color: '#fbbf24' }}>{t.counter_number || 'Room 1'}</span>
            </div>
          ))}
          <h3>UP NEXT</h3>
          {waiting.slice(0, 6).map((t, i) => (
            <div key={t.id} style={{ padding: '6px 0', borderBottom: '1px solid #334155' }}>#{i + 1} {t.ticket_number} — {t.department}</div>
          ))}
        </div>
      )}
    </div>
  );
}
