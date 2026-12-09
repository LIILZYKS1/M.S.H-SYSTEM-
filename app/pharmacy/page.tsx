'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { WHO_MEDICINES } from '@/lib/whoFormulary';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export default function ConnectedPharmacyPage() {
const [queue, setQueue] = useState<any[]>([]);
const [stock, setStock] = useState<any[]>([]);
const [selected, setSelected] = useState<any | null>(null);
const [cart, setCart] = useState<any[]>([]);
const [medQuery, setMedQuery] = useState('');
const [qty, setQty] = useState(1);
const [dosage, setDosage] = useState('1x3 for 5 days');
const [nextStation, setNextStation] = useState('accounts');
const [loading, setLoading] = useState(false);

const loadData = async () => {
const [qRes, sRes] = await Promise.all([
supabase.from('hospital_visits').select('*').eq('status', 'pharmacy').order('created_at', { ascending: true }), supabase.from('hospital_stock').select('*').order('item_name', { ascending: true }),
]);
if (qRes.data) setQueue(qRes.data);
if (sRes.data) setStock(sRes.data);
};
useEffect(() => { loadData(); }, []);

const combinedCatalog = [
...stock.map((s) => ({ stockId: s.id, name: s.item_name, cat: s.category || 'Store Stock', dose: '1x3 for 5 days', price: Number(s.selling_price || 0), qtyAvail: Number(s.quantity || 0), inStore: true })),
...WHO_MEDICINES.filter((w) => !stock.some((s) => s.item_name?.toLowerCase() === w.name.toLowerCase())).map((w, i) => ({ stockId: 'who-' + i, name: w.name, cat: w.cat, dose: w.dose, price: w.price, qtyAvail: null, inStore: false }))
];

const filteredMeds = combinedCatalog.filter((m) =>
!medQuery.trim() || m.name.toLowerCase().includes(medQuery.toLowerCase()) || m.cat.toLowerCase().includes(medQuery.toLowerCase())
);

const addItem = (m: any) => {
setCart([...cart, { stockId: m.inStore ? m.stockId : null, name: m.name, qty: Number(qty || 1), price: Number(m.price || 0), dosage: m.dose || dosage, currentQty: Number(m.qtyAvail || 0) }]);
setQty(1);
};

const cartTotal = cart.reduce((sum, c) => sum + c.qty * c.price, 0);

const handleDispense = async (e: any) => {
e.preventDefault();
if (!selected) return;
setLoading(true);
for (const c of cart) {
if (c.stockId) await supabase.from('hospital_stock').update({ quantity: Math.max(0, c.currentQty - c.qty) }).eq('id', c.stockId);
}
const dispensedSummary = cart.length > 0 ? cart.map((c) => c.name + ' x' + c.qty + ' (' + c.dosage + ')').join('; ') : (selected.prescription || 'Dispensed');
const prevBill = Array.isArray(selected.itemized_bill) ? selected.itemized_bill : [];
const newLines = cart.map((c) => ({ dept: 'Pharmacy', item: c.name + ' (' + c.dosage + ')', qty: c.qty, price: c.qty * c.price }));
const { error } = await supabase.from('hospital_visits').update({
dispensed_drugs: dispensedSummary, itemized_bill: [...prevBill, ...newLines],
total_amount: Number(selected.total_amount || 0) + cartTotal, status: nextStation,
}).eq('id', selected.id);
setLoading(false);
if (!error) { setSelected(null); setCart([]); loadData(); } else { alert(error.message); }
};

return React.createElement('div', { style: { padding: '12px 16px', maxWidth: '1440px', margin: '0 auto' } },
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } },
React.createElement('h1', { style: { fontSize: '18px', fontWeight: 800, margin: 0 } }, 'Pharmacy & WHO Essential Medicines Formulary (' + combinedCatalog.length + ' Drugs)'),
React.createElement('span', { style: { backgroundColor: '#ecfdf5', color: '#065f46', padding: '4px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: 700 } }, 'Pending Rx: ' + queue.length)
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: selected ? '280px 1fr' : '1fr', gap: '12px', alignItems: 'start' } },
React.createElement('div', { style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
React.createElement('div', { style: { fontSize: '13px', fontWeight: 800, marginBottom: '8px' } }, 'Prescription Queue'),
queue.length === 0 ? React.createElement('div', { style: { color: '#94a3b8', fontSize: '12px', padding: '12px 0' } }, 'No prescriptions waiting in queue.')
: queue.map((v) => React.createElement('div', { key: v.id, onClick: () => { setSelected(v); setCart([]); setNextStation('accounts'); }, style: { padding: '8px', borderRadius: '7px', cursor: 'pointer', marginBottom: '6px', border: selected?.id === v.id ? '2px solid #047857' : '1px solid #e2e8f0', backgroundColor: selected?.id === v.id ? '#ecfdf5' : '#f8fafc' } },
React.createElement('div', { style: { fontWeight: 700, fontSize: '12px' } }, v.patient_name),
React.createElement('div', { style: { fontSize: '11px', color: '#047857' } }, 'Dx: ' + (v.diagnosis || 'General'))
))
),
selected && React.createElement('form', { onSubmit: handleDispense, style: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' } },
React.createElement('div', { style: { backgroundColor: '#f1f5f9', padding: '8px 10px', borderRadius: '7px', marginBottom: '8px', fontSize: '12px' } },
React.createElement('strong', null, selected.patient_name), ' — ', React.createElement('strong', null, "Doctor's Rx: "), selected.prescription || 'Select drugs below'
),
React.createElement('div', { style: { display: 'flex', gap: '8px', marginBottom: '8px' } },
React.createElement('input', { type: 'text', placeholder: '🔍 Search ANY WHO Medication or Store Drug (e.g., Amoxicillin, AL, Insulin, Ceftriaxone, ORS)...', value: medQuery, onChange: (e: any) => setMedQuery(e.target.value), style: { flex: 1, padding: '7px 10px', border: '2px solid #047857', borderRadius: '8px', fontSize: '12px', fontWeight: 600 } }),
React.createElement('input', { type: 'number', min: 1, value: qty, onChange: (e: any) => setQty(Number(e.target.value)), title: 'Quantity', style: { width: '65px', padding: '7px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '12px' } })
),
React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', maxHeight: '175px', overflowY: 'auto', padding: '6px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '8px' } },
filteredMeds.slice(0, 30).map((m) => React.createElement('button', { key: m.stockId, type: 'button', onClick: () => addItem(m), style: { textAlign: 'left', padding: '6px 8px', borderRadius: '6px', border: m.inStore ? '1px solid #10b981' : '1px solid #cbd5e1', backgroundColor: '#fff', fontSize: '11px' } },
React.createElement('div', { style: { fontWeight: 700, color: '#0f172a' } }, '+ ' + m.name),
React.createElement('div', { style: { color: m.inStore ? '#047857' : '#64748b', fontSize: '10px' } }, m.cat + ' • KES ' + m.price + (m.inStore ? ' • Stock: ' + m.qtyAvail : ' • WHO EML'))
))
),
cart.length > 0 && React.createElement('div', { style: { marginBottom: '8px', border: '1px solid #cbd5e1', borderRadius: '7px', overflow: 'hidden' } },
cart.map((c, idx) => React.createElement('div', { key: idx, style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', borderBottom: '1px solid #f1f5f9', fontSize: '12px' } },
React.createElement('span', null, React.createElement('strong', null, c.name), ' x' + c.qty + ' (' + c.dosage + ') — KES ' + (c.qty * c.price).toLocaleString()),
React.createElement('button', { type: 'button', onClick: () => setCart(cart.filter((_, i) => i !== idx)), style: { color: '#dc2626', background: 'none', fontWeight: 700 } }, '✕')
)),
React.createElement('div', { style: { padding: '6px 8px', backgroundColor: '#ecfdf5', textAlign: 'right', fontWeight: 800, fontSize: '12px', color: '#065f46' } }, 'Total Dispensed: KES ' + cartTotal.toLocaleString())
),
React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
React.createElement('select', { value: nextStation, onChange: (e: any) => setNextStation(e.target.value), style: { padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 700 } },
React.createElement('option', { value: 'accounts' }, 'Send to: Accounts & Cashier'),
React.createElement('option', { value: 'admission_request' }, 'Send to: Inpatient Admissions')
),
React.createElement('button', { type: 'submit', disabled: loading, style: { backgroundColor: '#047857', color: '#fff', padding: '8px 16px', borderRadius: '7px', fontSize: '12px', fontWeight: 700 } }, loading ? 'Dispensing...' : 'Confirm Dispense & Bill (KES ' + cartTotal.toLocaleString() + ')')
)
)
)
);
}