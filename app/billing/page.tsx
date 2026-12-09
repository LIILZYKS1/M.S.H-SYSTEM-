'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { PrintableReceipt } from '@/components/PrintableReceipt';

export default function BillingEtimsPage() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);
  const [form, setForm] = useState({ patient_name: '', description: 'Outpatient Consultation & Services', amount: 1000, payment_method: 'MPESA', mpesa_ref: '', patient_kra_pin: '' });

  useEffect(() => { load(); }, []);
  async function load() {
    const { data } = await supabase.from('invoices').select('*').order('created_at', { ascending: false });
    if (data) setInvoices(data);
  }

  async function createAndTransmit(e: React.FormEvent) {
    e.preventDefault();
    const cuNumber = `0100000001${Math.floor(100000 + Math.random() * 900000)}`;
    const receiptNo = `MSH-RCP-${Date.now().toString().slice(-6)}`;
    const { data, error } = await supabase.from('invoices').insert([{
      patient_name: form.patient_name.trim().toUpperCase(),
      description: form.description,
      amount: Number(form.amount),
      payment_method: form.payment_method,
      mpesa_ref: form.mpesa_ref,
      patient_kra_pin: form.patient_kra_pin,
      status: 'PAID',
      receipt_number: receiptNo,
      etims_cu_number: cuNumber,
      paid_at: new Date().toISOString(),
    }]).select().single();

    if (error) {
      alert(error.message);
    } else {
      setForm({ patient_name: '', description: 'Outpatient Consultation & Services', amount: 1000, payment_method: 'MPESA', mpesa_ref: '', patient_kra_pin: '' });
      load();
      if (data) setSelectedReceipt(data);
    }
  }

  return (
    <div style={{ background: '#fff', borderRadius: 8, border: '1px solid #e2e8f0', padding: 20 }}>
      <h1 style={{ fontSize: 18, fontWeight: 700, color: '#15803d', marginBottom: 14 }}>Cashier Billing, KRA eTIMS & Tax Receipts (PIN: P051585850Q)</h1>
      <form onSubmit={createAndTransmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 18 }}>
        <input required placeholder="Patient Name" value={form.patient_name} onChange={(e) => setForm({ ...form, patient_name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <input required placeholder="Service Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <input required type="number" placeholder="Amount (KES)" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }}>
          <option>MPESA</option><option>CASH</option><option>SHA</option><option>INSURANCE</option><option>CARD</option>
        </select>
        <input placeholder="M-PESA Ref (Optional)" value={form.mpesa_ref} onChange={(e) => setForm({ ...form, mpesa_ref: e.target.value })} style={{ padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }} />
        <button type="submit" style={{ background: '#15803d', color: '#fff', fontWeight: 700, border: 'none', borderRadius: 6, padding: '8px 14px', cursor: 'pointer' }}>Generate eTIMS Receipt</button>
      </form>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {invoices.map((inv) => (
          <div key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid #e2e8f0', borderRadius: 6 }}>
            <div><strong>{inv.receipt_number || inv.id.slice(0, 8)}</strong> -- {inv.patient_name} | {inv.description} | <strong>KES {Number(inv.amount).toLocaleString()}</strong> ({inv.payment_method})</div>
            <button onClick={() => setSelectedReceipt(inv)} style={{ background: '#15803d', color: '#fff', border: 'none', borderRadius: 4, padding: '6px 12px', cursor: 'pointer' }}>Print Receipt</button>
          </div>
        ))}
      </div>
      {selectedReceipt && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
          <div style={{ background: '#fff', padding: 20, borderRadius: 12, maxWidth: 480, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <PrintableReceipt receipt={selectedReceipt} />
            <div className="no-print" style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
              <button onClick={() => window.print()} style={{ background: '#15803d', color: '#fff', padding: '8px 20px', borderRadius: 6, fontWeight: 600, border: 'none', cursor: 'pointer' }}>Print Receipt</button>
              <button onClick={() => setSelectedReceipt(null)} style={{ background: '#e5e7eb', padding: '8px 20px', borderRadius: 6, border: 'none', cursor: 'pointer' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


