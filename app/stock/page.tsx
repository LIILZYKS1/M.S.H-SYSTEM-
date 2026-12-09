'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export default function StockAcquisitionPage() {
  const [items, setItems] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [cat, setCat] = useState('Antibiotic');
  const [batch, setBatch] = useState('');
  const [expiry, setExpiry] = useState('2028-06-30');
  const [qty, setQty] = useState(100);
  const [cost, setCost] = useState(100);
  const [sell, setSell] = useState(250);
  const [loading, setLoading] = useState(false);

  const loadStock = async () => {
    const { data } = await supabase.from('hospital_stock').select('*').order('item_name', { ascending: true });
    if (data) setItems(data);
  };
  useEffect(() => { loadStock(); }, []);

  const addItem = async (e: any) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    const { error } = await supabase.from('hospital_stock').insert([{
      item_name: name.trim(), category: cat, batch_no: batch.trim() || 'B-' + Math.floor(100 + Math.random() * 900),
      expiry_date: expiry, quantity: Number(qty), unit_cost: Number(cost), selling_price: Number(sell),
    }]);
    setLoading(false);
    if (!error) { setName(''); loadStock(); } else { alert(error.message); }
  };

  const seedKenyaPack = async () => {
    setLoading(true);
    const starter = [
      { item_name: 'Artemether/Lumefantrine 20/120mg (AL) Tabs', category: 'Antimalarial', batch_no: 'AL-26A', expiry_date: '2028-06-30', quantity: 250, unit_cost: 120, selling_price: 250 },
      { item_name: 'Amoxicillin + Clavulanic Acid 625mg Tabs', category: 'Antibiotic', batch_no: 'AMC-81', expiry_date: '2028-03-31', quantity: 180, unit_cost: 350, selling_price: 600 },
      { item_name: 'Ceftriaxone 1g IV/IM Injection + WFI', category: 'Antibiotic', batch_no: 'CEF-02', expiry_date: '2027-11-30', quantity: 120, unit_cost: 150, selling_price: 350 },
      { item_name: 'Paracetamol 500mg Tablets', category: 'Analgesic', batch_no: 'PCM-09', expiry_date: '2028-12-31', quantity: 500, unit_cost: 20, selling_price: 50 },
      { item_name: 'Ibuprofen 400mg Tablets', category: 'NSAID', batch_no: 'IBU-10', expiry_date: '2028-09-30', quantity: 400, unit_cost: 30, selling_price: 100 },
      { item_name: 'Ciprofloxacin 500mg Tablets', category: 'Antibiotic', batch_no: 'CIP-12', expiry_date: '2028-04-30', quantity: 200, unit_cost: 100, selling_price: 250 },
      { item_name: 'Metronidazole 400mg Tablets', category: 'Antibiotic', batch_no: 'MTZ-04', expiry_date: '2028-08-31', quantity: 300, unit_cost: 60, selling_price: 150 },
      { item_name: 'Omeprazole 20mg Capsules', category: 'Gastrointestinal', batch_no: 'OMP-71', expiry_date: '2028-05-31', quantity: 260, unit_cost: 80, selling_price: 200 },
      { item_name: 'Normal Saline 0.9% 500ml IV Infusion', category: 'IV Fluids', batch_no: 'NS-500', expiry_date: '2028-07-31', quantity: 150, unit_cost: 90, selling_price: 200 },
      { item_name: 'ORS + Zinc Co-Pack (Sachets)', category: 'Pediatric', batch_no: 'ORS-30', expiry_date: '2028-06-30', quantity: 220, unit_cost: 50, selling_price: 120 },
    ];
    await supabase.from('hospital_stock').insert(starter);
    setLoading(false); loadStock();
  };

  const inp = { width: '100%', padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px', boxSizing: 'border-box' as const };
  return React.createElement('div', { style: { padding: '12px 16px', maxWidth: '1440px', margin: '0 auto' } },
    React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } },
      React.createElement('h1', { style: { fontSize: '18px', fontWeight: 800, margin: 0 } }, 'Central Store & Stock Acquisition (' + items.length + ' SKUs)'),
      items.length === 0 && React.createElement('button', { type: 'button', disabled: loading, onClick: seedKenyaPack, style: { backgroundColor: '#0284c7', color: '#fff', padding: '7px 12px', borderRadius: '7px', fontSize: '12px', fontWeight: 700 } }, '+ Load 10 Essential Kenyan Hospital Drugs')
    ),
    React.createElement('form', { onSubmit: addItem, style: { display: 'grid', gridTemplateColumns: '2fr 1fr 0.8fr 1fr 0.7fr 0.7fr 0.7fr auto', gap: '8px', backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', marginBottom: '12px' } },
      React.createElement('input', { required: true, placeholder: 'Drug / Consumable Name *', value: name, onChange: (e: any) => setName(e.target.value), style: inp }),
      React.createElement('select', { value: cat, onChange: (e: any) => setCat(e.target.value), style: inp }, ['Antibiotic','Antimalarial','Analgesic','IV Fluids','Pediatric','Lab Reagent','Consumable'].map((c) => React.createElement('option', { key: c, value: c }, c))),
      React.createElement('input', { placeholder: 'Batch No', value: batch, onChange: (e: any) => setBatch(e.target.value), style: inp }),
      React.createElement('input', { type: 'date', value: expiry, onChange: (e: any) => setExpiry(e.target.value), style: inp }),
      React.createElement('input', { type: 'number', placeholder: 'Qty', value: qty, onChange: (e: any) => setQty(Number(e.target.value)), style: inp }),
      React.createElement('input', { type: 'number', placeholder: 'Buy KES', value: cost, onChange: (e: any) => setCost(Number(e.target.value)), style: inp }),
      React.createElement('input', { type: 'number', placeholder: 'Sell KES', value: sell, onChange: (e: any) => setSell(Number(e.target.value)), style: inp }),
      React.createElement('button', { type: 'submit', disabled: loading, style: { backgroundColor: '#047857', color: '#fff', padding: '7px 14px', borderRadius: '7px', fontSize: '12px', fontWeight: 700 } }, '+ Add Stock')
    ),
    React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
      React.createElement('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' } },
        React.createElement('thead', null, React.createElement('tr', { style: { backgroundColor: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' } },
          ['Item Name', 'Category', 'Batch', 'Expiry', 'Stock Qty', 'Selling Price (KES)'].map((h) => React.createElement('th', { key: h, style: { padding: '7px 8px' } }, h))
        )),
        React.createElement('tbody', null, items.map((it) => React.createElement('tr', { key: it.id, style: { borderBottom: '1px solid #f1f5f9', backgroundColor: Number(it.quantity) < 20 ? '#fef2f2' : '#fff' } },
          React.createElement('td', { style: { padding: '7px 8px', fontWeight: 700 } }, it.item_name),
          React.createElement('td', { style: { padding: '7px 8px' } }, it.category),
          React.createElement('td', { style: { padding: '7px 8px' } }, it.batch_no || '-'),
          React.createElement('td', { style: { padding: '7px 8px' } }, it.expiry_date || '-'),
          React.createElement('td', { style: { padding: '7px 8px', fontWeight: 800, color: Number(it.quantity) < 20 ? '#dc2626' : '#047857' } }, it.quantity + (Number(it.quantity) < 20 ? ' (LOW)' : '')),
          React.createElement('td', { style: { padding: '7px 8px', fontWeight: 700 } }, Number(it.selling_price || 0).toLocaleString())
        )))
      )
    )
  );
}
