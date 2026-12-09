'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function MshHorizontalLogin() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [facility, setFacility] = useState('MWINGI SPECIALIST HOSPITAL');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { data, error: dbError } = await supabase
      .from('staff_accounts')
      .select('*')
      .ilike('username', username.trim().toUpperCase())
      .eq('password_hash', password)
      .eq('is_active', true)
      .single();
    if (dbError || !data) {
      setError('Invalid Username or Password.');
      setLoading(false);
      return;
    }
    localStorage.setItem('msh_staff', JSON.stringify({ id: data.id, username: data.username, full_name: data.full_name, role: data.role, facility }));
    router.push('/staff');
  }
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #043927 0%, #065f46 45%, #ea580c 85%, #fb923c 100%)', fontFamily: 'system-ui, sans-serif', color: '#fff' }}>
      <img src='/staff-welcome.jpeg' alt='Mwingi Specialist Hospital Team' style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 25%', opacity: 0.34, pointerEvents: 'none', zIndex: 0 }} /><header style={{ position: 'relative', zIndex: 1,  display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, padding: '20px 40px', backgroundColor: 'rgba(3,38,26,0.75)', borderBottom: '2px solid rgba(251,146,60,0.45)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#f97316,#c2410c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 900, border: '2px solid rgba(255,255,255,0.35)' }}>+</div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 900 }}>MWINGI SPECIALIST HOSPITAL</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#fed7aa' }}>MSH HMIS v2.0 • QUALITY CARE. CLOSE TO HOME.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ backgroundColor: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.25)', padding: '6px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>Mwingi • Kitui County</span>
          <span style={{ backgroundColor: '#ea580c', padding: '6px 14px', borderRadius: 999, fontSize: 12, fontWeight: 800 }}>24/7 CLINICAL PORTAL</span>
        </div>
      </header>
      <main style={{ position: 'relative', zIndex: 1,  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 40px' }}>
        <div style={{ width: '100%', maxWidth: 1240, borderRadius: 24, background: 'linear-gradient(110deg, rgba(4,57,39,0.94) 0%, rgba(6,78,59,0.92) 52%, rgba(154,52,18,0.92) 100%)', border: '1.5px solid rgba(253,186,116,0.45)', boxShadow: '0 28px 65px -12px rgba(0,0,0,0.5)', padding: '36px 40px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20, paddingBottom: 26, marginBottom: 28, borderBottom: '1px solid rgba(254,215,170,0.28)' }}>
            <div>
              <div style={{ display: 'inline-block', backgroundColor: '#f97316', fontSize: 11, fontWeight: 800, padding: '4px 12px', borderRadius: 6, marginBottom: 10 }}>STAFF WORKSPACE ACCESS</div>
              <h1 style={{ margin: 0, fontSize: 52, fontWeight: 900, letterSpacing: '0.1em', color: '#ffffff' }}>KARIBU</h1>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {['Outpatient & Triage', 'SHA / M-Pesa Billing', 'Lab & Radiology', 'KRA eTIMS Ready'].map(x => (
                <span key={x} style={{ fontSize: 12, fontWeight: 700, padding: '7px 12px', borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.12)', border: '1px solid rgba(254,215,170,0.3)', color: '#fff7ed' }}>✓ {x}</span>
              ))}
            </div>
          </div>
          <form onSubmit={handleLogin}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18, alignItems: 'end' }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#fed7aa', marginBottom: 7 }}>FACILITY BRANCH</label>
                <select value={facility} onChange={e => setFacility(e.target.value)} style={{ width: '100%', height: 48, padding: '0 14px', borderRadius: 12, border: '1.5px solid rgba(253,186,116,0.55)', fontSize: 13, fontWeight: 800, color: '#fff', backgroundColor: 'rgba(3,38,26,0.75)' }}>
                  <option value="MWINGI SPECIALIST HOSPITAL" style={{ color: '#0f172a' }}>MWINGI SPECIALIST HOSPITAL</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#fed7aa', marginBottom: 7 }}>STAFF USERNAME</label>
                <input type="text" required value={username} onChange={e => setUsername(e.target.value)} placeholder="e.g. ZAKI.ABDI" style={{ width: '100%', height: 48, padding: '0 14px', borderRadius: 12, border: '1.5px solid rgba(253,186,116,0.55)', fontSize: 14, fontWeight: 600, color: '#fff', backgroundColor: 'rgba(3,38,26,0.75)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#fed7aa', marginBottom: 7 }}>PASSWORD</label>
                <div style={{ position: 'relative' }}>
                  <input type={showPassword ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" style={{ width: '100%', height: 48, padding: '0 62px 0 14px', borderRadius: 12, border: '1.5px solid rgba(253,186,116,0.55)', fontSize: 14, fontWeight: 600, color: '#fff', backgroundColor: 'rgba(3,38,26,0.75)', boxSizing: 'border-box' }} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#fdba74', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>{showPassword ? 'Hide' : 'Show'}</button>
                </div>
              </div>
              <button type="submit" disabled={loading} style={{ width: '100%', height: 48, borderRadius: 12, border: '1.5px solid #fed7aa', background: 'linear-gradient(135deg,#f97316,#ea580c,#c2410c)', color: '#fff', fontSize: 15, fontWeight: 900, cursor: loading ? 'not-allowed' : 'pointer' }}>{loading ? 'Signing In...' : 'Sign In →'}</button>
            </div>
            {error && <div style={{ marginTop: 16, backgroundColor: 'rgba(185,28,28,0.85)', border: '1px solid #fca5a5', padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700 }}>{error}</div>}
          </form>
        </div>
      </main>
      <footer style={{ position: 'relative', zIndex: 1,  display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: '16px 40px', backgroundColor: 'rgba(3,38,26,0.82)', borderTop: '1px solid rgba(251,146,60,0.35)', fontSize: 12, color: '#fed7aa', fontWeight: 600 }}>
        <span>P.O. Box 25–90400, Mwingi, Kenya • Tel: +254 712 022 222</span>
        <span>Protected Health Information System • Authorized Staff Only</span>
      </footer>
    </div>
  );
}



