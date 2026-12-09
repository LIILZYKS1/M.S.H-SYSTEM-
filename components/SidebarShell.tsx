'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

const sbClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

const NAV_ITEMS = [
  { name: 'Registration & Queue', href: '/staff', icon: '📋' },
  { name: 'Live Queue & TV', href: '/queue', icon: '📺' },
  { name: 'Triage & Nursing', href: '/triage', icon: '🩺' },
  { name: 'Doctor Consultation', href: '/emr', icon: '👨‍⚕️' },
  { name: 'Laboratory', href: '/lab', icon: '🔬' },
  { name: 'Radiology & Imaging', href: '/radiology', icon: '🩻' },
  { name: 'Procedures & Treatment', href: '/procedures', icon: '💉' },
  { name: 'Pharmacy & Dispensing', href: '/pharmacy', icon: '💊' },
  { name: 'Inpatient Admissions', href: '/inpatient', icon: '🏥' },
  { name: 'Health Records (MOH)', href: '/records', icon: '🗂️' },
  { name: 'Discharge & Reports', href: '/discharge', icon: '📄' },
  { name: 'Ambulance Dispatch', href: '/ambulance', icon: '🚑' },
  { name: 'Stock Acquisition', href: '/stock', icon: '📦' },
  { name: 'Cashier & Patient Bills', href: '/billing', icon: '🧾' },
  { name: 'Accounting & Ledger', href: '/accounts', icon: '📊' },
  { name: 'KRA eTIMS Invoicing', href: '/etims', icon: '🧾' },
];

export function SidebarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [billOpen, setBillOpen] = useState(false);
  const [activePts, setActivePts] = useState<any[]>([]);
  const [billPtId, setBillPtId] = useState('');
  const [billDept, setBillDept] = useState('Nursing / Consumables');
  const [billItem, setBillItem] = useState('');
  const [billQty, setBillQty] = useState(1);
  const [billPrice, setBillPrice] = useState(200);
  const [staffName, setStaffName] = useState('Zaki Abdi');
  const [staffRole, setStaffRole] = useState('Admin');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('msh_staff');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.full_name) setStaffName(parsed.full_name);
        if (parsed.role) setStaffRole(parsed.role);
      }
      if (localStorage.getItem('msh_nav_collapsed') === '1') {
        setCollapsed(true);
      }
    } catch {}
  }, []);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem('msh_nav_collapsed', next ? '1' : '0');
    } catch {}
  };

  const openGeneralBilling = async () => {
    setBillOpen(true);
    const { data } = await sbClient.from('hospital_visits').select('*').neq('status', 'completed').order('created_at', { ascending: false }).limit(50);
    if (data) setActivePts(data);
  };

  const submitExtraCharge = async (e: any) => {
    e.preventDefault();
    const pt = activePts.find((p) => p.id === billPtId);
    if (!pt || !billItem.trim()) return;
    const addAmt = Number(billQty || 1) * Number(billPrice || 0);
    const prevBill = Array.isArray(pt.itemized_bill) ? pt.itemized_bill : [];
    const updatedBill = [...prevBill, { dept: billDept, item: billItem.trim(), qty: Number(billQty || 1), price: addAmt }];
    const { error } = await sbClient.from('hospital_visits').update({
      itemized_bill: updatedBill,
      total_amount: Number(pt.total_amount || 0) + addAmt,
    }).eq('id', pt.id);
    if (!error) {
      alert('Added KES ' + addAmt.toLocaleString() + ' (' + billItem + ') to ' + pt.patient_name + ' bill!');
      setBillItem('');
      setBillOpen(false);
    }
  };

  if (pathname === '/login' || pathname === '/') return React.createElement(React.Fragment, null, children);
    const allowedHrefs = (() => {
    const r = (staffRole || '').toLowerCase();
    if (!r || r.includes('admin') || r.includes('director') || r.includes('super') || r.includes('ict') || r.includes('manager')) return NAV_ITEMS.map((n) => n.href);
    if (r.includes('doctor') || r.includes('consultant') || r.includes('clinical') || r.includes('medical')) return ['/staff', '/queue', '/triage', '/emr', '/lab', '/radiology', '/procedures', '/pharmacy', '/inpatient', '/records', '/discharge'];
    if (r.includes('nurse') || r.includes('midwife')) return ['/staff', '/queue', '/triage', '/procedures', '/inpatient', '/discharge', '/ambulance'];
    if (r.includes('lab')) return ['/queue', '/lab', '/stock'];
    if (r.includes('radio') || r.includes('imaging')) return ['/queue', '/radiology', '/stock'];
    if (r.includes('pharm')) return ['/queue', '/pharmacy', '/stock'];
    if (r.includes('cash') || r.includes('account') || r.includes('bill')) return ['/queue', '/billing', '/accounts', '/etims', '/records', '/discharge'];
    return ['/staff', '/queue', '/records', '/discharge', '/ambulance'];
  })();
  const roleNav = NAV_ITEMS.filter((d) => allowedHrefs.includes(d.href));
  const isAllowedRoute = allowedHrefs.includes(pathname) || pathname === '/dashboard' || pathname === '/patients';
  const filtered = roleNav.filter((d) => d.name.toLowerCase().includes(search.toLowerCase()));
  const currentNav = NAV_ITEMS.find((d) => d.href === pathname);
  return React.createElement('div', {
    style: {
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #ecfdf5 0%, #f8fafc 45%, #fff7ed 100%)',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      color: '#0f172a',
    }
  },
    React.createElement('header', {
      className: 'no-print',
      style: {
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'linear-gradient(135deg, #043927 0%, #065f46 58%, #c2410c 100%)',
        color: '#ffffff',
        boxShadow: '0 8px 24px rgba(4, 57, 39, 0.25)',
        borderBottom: '2px solid rgba(251, 146, 60, 0.55)',
        transition: 'all 0.25s ease',
      }
    },
      React.createElement('div', {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          padding: collapsed ? '7px 24px' : '12px 24px',
          borderBottom: collapsed ? 'none' : '1px solid rgba(255, 255, 255, 0.14)',
        }
      },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
          React.createElement('div', {
            style: {
              width: collapsed ? '30px' : '40px',
              height: collapsed ? '30px' : '40px',
              borderRadius: collapsed ? '8px' : '11px',
              background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: collapsed ? '18px' : '22px',
              fontWeight: 900,
              color: '#ffffff',
              border: '1.5px solid rgba(255, 255, 255, 0.45)',
            }
          }, '+'),
          React.createElement('div', null,
            React.createElement('div', { style: { fontSize: collapsed ? '13px' : '16px', fontWeight: 900, letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '8px' } },
              React.createElement('span', null, 'MWINGI SPECIALIST HOSPITAL'),
              collapsed && currentNav && React.createElement('span', {
                style: {
                  backgroundColor: '#ea580c',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '2px 9px',
                  borderRadius: '999px',
                  border: '1px solid #fed7aa',
                }
              }, currentNav.icon + ' ' + currentNav.name)
            ),
            !collapsed && React.createElement('div', { style: { fontSize: '11px', fontWeight: 600, color: '#fed7aa' } }, 'MSH HMIS v2.0 • QUALITY CARE. CLOSE TO HOME.')
          )
        ),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
          !collapsed && React.createElement('input', {
            type: 'text',
            placeholder: '🔍 Filter department...',
            value: search,
            onChange: (e: any) => setSearch(e.target.value),
            style: {
              padding: '7px 12px',
              fontSize: '12px',
              backgroundColor: 'rgba(3, 38, 26, 0.72)',
              color: '#ffffff',
              border: '1px solid rgba(253, 186, 116, 0.45)',
              borderRadius: '9px',
              outline: 'none',
              width: '185px',
            }
          }),
          React.createElement('button', {
            type: 'button',
            onClick: openGeneralBilling,
            style: {
              background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
              color: '#ffffff',
              padding: collapsed ? '5px 11px' : '7px 14px',
              borderRadius: '9px',
              fontSize: collapsed ? '11px' : '12px',
              fontWeight: 800,
              border: '1px solid #fed7aa',
              cursor: 'pointer',
            }
          }, collapsed ? '➕ Billing' : '➕ General Billing / Add Charge'),
          React.createElement('button', {
            type: 'button',
            onClick: toggleCollapse,
            title: collapsed ? 'Expand Navigation Bar' : 'Collapse Navigation Bar',
            style: {
              backgroundColor: 'rgba(3, 38, 26, 0.85)',
              color: '#fed7aa',
              padding: collapsed ? '5px 11px' : '7px 12px',
              borderRadius: '9px',
              fontSize: collapsed ? '11px' : '12px',
              fontWeight: 800,
              border: '1px solid rgba(253, 186, 116, 0.55)',
              cursor: 'pointer',
            }
          }, collapsed ? '▼ Show Menu' : '▲ Hide Menu'),
          !collapsed && React.createElement('div', {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'rgba(3, 38, 26, 0.65)',
              padding: '5px 12px',
              borderRadius: '9px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }
          },
            React.createElement('div', null,
              React.createElement('div', { style: { fontSize: '11px', fontWeight: 800, color: '#ffffff' } }, staffName),
              React.createElement('div', { style: { fontSize: '9px', color: '#6ee7b7', fontWeight: 700 } }, '● PIN P051585850Q')
            ),
            React.createElement('button', {
              onClick: () => router.push('/login'),
              style: {
                backgroundColor: 'rgba(220, 38, 38, 0.85)',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 800,
                padding: '5px 9px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
              }
            }, 'Exit')
          )
        )
      ),
      !collapsed && React.createElement('nav', {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '8px 24px',
          backgroundColor: 'rgba(3, 38, 26, 0.88)',
          overflowX: 'auto',
          flexWrap: 'wrap',
        }
      },
        filtered.map((item) => {
          const isActive = pathname === item.href;
          return React.createElement(Link, {
            key: item.href,
            href: item.href,
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '9px',
              fontSize: '12px',
              textDecoration: 'none',
              whiteSpace: 'nowrap',
              background: isActive ? 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' : 'rgba(255, 255, 255, 0.08)',
              color: isActive ? '#ffffff' : '#ecfdf5',
              fontWeight: isActive ? 800 : 600,
              border: isActive ? '1px solid #fed7aa' : '1px solid rgba(255, 255, 255, 0.12)',
              boxShadow: isActive ? '0 4px 12px rgba(234, 88, 12, 0.45)' : 'none',
            }
          },
            React.createElement('span', { style: { fontSize: '14px' } }, item.icon),
            React.createElement('span', null, item.name)
          );
        })
      )
    ),
    billOpen && React.createElement('div', { style: { position: 'fixed', inset: 0, backgroundColor: 'rgba(3,38,26,0.68)', backdropFilter: 'blur(4px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' } },
      React.createElement('form', { onSubmit: submitExtraCharge, style: { backgroundColor: '#ffffff', borderRadius: '16px', padding: '20px', width: '440px', maxWidth: '100%', boxShadow: '0 24px 48px rgba(0,0,0,0.35)', borderTop: '5px solid #ea580c' } },
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' } },
          React.createElement('strong', { style: { fontSize: '15px', color: '#043927' } }, '➕ General Billing — Add Extra Charge'),
          React.createElement('button', { type: 'button', onClick: () => setBillOpen(false), style: { backgroundColor: '#dc2626', color: '#ffffff', border: 'none', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontWeight: 800, fontSize: '14px' } }, '✕')
        ),
        React.createElement('select', { required: true, value: billPtId, onChange: (e: any) => setBillPtId(e.target.value), style: { width: '100%', padding: '9px', borderRadius: '8px', border: '1.5px solid #cbd5e1', marginBottom: '8px', fontSize: '12px', fontWeight: 700 } },
          React.createElement('option', { value: '' }, '-- Select Active Patient --'),
          activePts.map((p) => React.createElement('option', { key: p.id, value: p.id }, p.patient_name + ' (' + p.status.toUpperCase() + ' • Bill: KES ' + Number(p.total_amount || 0).toLocaleString() + ')'))
        ),
        React.createElement('select', { value: billDept, onChange: (e: any) => setBillDept(e.target.value), style: { width: '100%', padding: '9px', borderRadius: '8px', border: '1.5px solid #cbd5e1', marginBottom: '8px', fontSize: '12px' } },
          ['Nursing / Consumables', 'Procedures / Dressing', 'Pharmacy Extra', 'Laboratory Add-On', 'Radiology Add-On', 'Oxygen / Ward Care', 'Ambulance / Other'].map((d) => React.createElement('option', { key: d, value: d }, d))
        ),
        React.createElement('input', { required: true, placeholder: 'Item / Service (e.g. Cannula + IV Set, Extra Dressing, Oxygen 2hrs)...', value: billItem, onChange: (e: any) => setBillItem(e.target.value), style: { width: '100%', padding: '9px', borderRadius: '8px', border: '1.5px solid #cbd5e1', marginBottom: '8px', fontSize: '12px', boxSizing: 'border-box' } }),
        React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' } },
          React.createElement('input', { type: 'number', min: 1, value: billQty, onChange: (e: any) => setBillQty(Number(e.target.value)), placeholder: 'Qty', style: { padding: '9px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '12px' } }),
          React.createElement('input', { type: 'number', min: 0, value: billPrice, onChange: (e: any) => setBillPrice(Number(e.target.value)), placeholder: 'Unit Price (KES)', style: { padding: '9px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '12px' } })
        ),
        React.createElement('button', { type: 'submit', style: { width: '100%', background: 'linear-gradient(135deg, #065f46 0%, #ea580c 100%)', color: '#ffffff', padding: '11px', borderRadius: '9px', border: 'none', fontWeight: 800, fontSize: '13px', cursor: 'pointer' } }, 'Add KES ' + (Number(billQty || 1) * Number(billPrice || 0)).toLocaleString() + ' to Patient Bill')
      )
    ),
    React.createElement('main', { style: { flex: 1, overflowX: 'hidden', width: '100%' } }, isAllowedRoute ? children : React.createElement('div', { style: { maxWidth: '520px', margin: '60px auto', backgroundColor: '#ffffff', border: '1px solid #fecaca', borderRadius: '14px', padding: '24px', textAlign: 'center', boxShadow: '0 6px 20px rgba(0,0,0,0.06)' } }, React.createElement('h2', { style: { color: '#991b1b', margin: '0 0 8px 0', fontSize: '18px' } }, 'Access Restricted'), React.createElement('p', { style: { color: '#475569', fontSize: '13px', marginBottom: '16px' } }, 'Your role (' + staffRole + ') does not have permission to view this department.'), React.createElement('button', { type: 'button', onClick: () => router.push(allowedHrefs[0] || '/staff'), style: { backgroundColor: '#14532d', color: '#ffffff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' } }, 'Go to My Workspace')))
  );
}
export default SidebarShell;



