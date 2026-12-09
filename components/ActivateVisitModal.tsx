'use client';
import React, { useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';

const INSURANCE_PAYERS: Record<string, string[]> = {
  'SHA (SOCIAL HEALTH AUTHORITY)': ['SHIF (Social Health Insurance Fund)', 'Primary Healthcare Fund (PHC)', 'Emergency, Chronic & Critical Illness Fund', 'Linda Mama / Maternal Cover'],
  'BRITAM INSURANCE COMPANY': ['KITUI COUNTY GOVERNMENT', 'KENYA WILDLIFE SERVICE', 'KENYA FOREST SERVICE', 'BIMA YA WANANCHI', 'ENGIE ENERGY ACCESS KENYA', 'GIVE POWER KENYA', 'COUNTY GOVERNMENT OF NYERI', 'MILELE RETAIL PLATINUM'],
  'JUBILEE HEALTH INSURANCE': ['J-CARE PLATINUM', 'J-CARE GOLD', 'J-CARE SILVER', 'COUNTY EXECUTIVE SCHEME', 'CORPORATE COMPREHENSIVE'],
  'CIC GENERAL INSURANCE': ['CIC MEDISURE', 'CO-OPERATIVE BANK STAFF', 'TEACHERS / TSC ENHANCED', 'FAMILY MEDISURE'],
  'AAR INSURANCE KENYA': ['AAR GOLD', 'AAR SILVER', 'AAR BRONZE', 'CORPORATE EXECUTIVE'],
  'MADISON GENERAL INSURANCE': ['BETTER LIFE GOLD', 'BETTER LIFE SILVER', 'CORPORATE HEALTH'],
  'UAP OLD MUTUAL INSURANCE': ['AFYA IMARA', 'CORPORATE MEDICAL', 'COUNTY STAFF COVER'],
  'LIASON INSURANCE COMPANY': ['CORPORATE MEDICAL SCHEME', 'PARASTATAL STAFF COVER'],
  'EQUITY HEALTHCARE': ['EQUITY STAFF SCHEME', 'EQUIAFYA COMPREHENSIVE'],
  'DEFENCE FORCES MEDICAL INSURANCE': ['KDF SERVING PERSONNEL', 'KDF DEPENDANTS'],
  'APA INSURANCE': ['JAMII PLUS', 'CORPORATE COMPREHENSIVE'],
  'NHIF / CIVIL SERVANTS SCHEME': ['NATIONAL POLICE SERVICE', 'KENYA PRISONS SERVICE', 'MINISTRY OF HEALTH STAFF'],
};

const MSH_CLINICS = [
  'GP CLINIC', 'OPTHAMOLOGY CLINIC', 'FAMILY PLANNING CLINIC', 'SPECIALIST DOCTOR CONSULTATION',
  'SURGEON/ENDOSCOPY CLINIC', 'PHYSICIAN/CARDIOLOGIST CLINIC', 'OBS/GYNA CLINIC',
  'ORTHOPEDIC CLINIC', 'NUTRITIONIST CLINIC', 'ENT CLINIC', 'PEADIATRIC CLINIC', 'DENTAL',
];

const MSH_DOCTORS = [
  'Dr. Mohamednur Mohamud Maalim Ali', 'Dr. Samira Hassan Said', 'EDGAR KARANGA KARANGA',
  'JOSEPH MAMBO MUTUA', 'Julius Mbithi Muendo', 'GRACE SAGINI', "Lydiah ng'ang'a",
  'RACHEAL NJERI NJERI', 'Linet Wanjiru Muchoki', 'Derrick Mwendwa', 'Charles Matheka',
  'ANN LIMIRI', 'Fregustus Musili', 'Nelly Kanda', 'Said Abdulrahman Salim',
  'Peter Akoko Oketch', 'Lilian Tsuma',
];

type Props = { patient: any; patientNo: string; onClose: () => void; onActivated: (visit: any) => void; };

export default function ActivateVisitModal({ patient, patientNo, onClose, onActivated }: Props) {
  const [subTab, setSubTab] = useState<'info' | 'sendto'>('info');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 16).replace('T', ' '));
  const [serviceType, setServiceType] = useState('Consultation');
  const [visitType, setVisitType] = useState('Outpatient');
  const [referralSource, setReferralSource] = useState('Self Referral');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Credit'>(patient?.sha_number ? 'Credit' : 'Cash');
  const [cashType, setCashType] = useState('Primary Cash Price');
  const [sponsor, setSponsor] = useState('');
  const [cashFee, setCashFee] = useState<number>(300);
  const [payerSearch, setPayerSearch] = useState('');
  const [selectedPayer, setSelectedPayer] = useState('SHA (SOCIAL HEALTH AUTHORITY)');
  const [schemeSearch, setSchemeSearch] = useState('');
  const [selectedScheme, setSelectedScheme] = useState('SHIF (Social Health Insurance Fund)');
  const [memberName, setMemberName] = useState(patient?.full_name || '');
  const [policyNo, setPolicyNo] = useState(patient?.sha_number || '');
  const [relation, setRelation] = useState('Principal');
  const [idPassportNo, setIdPassportNo] = useState('');
  const [principalName, setPrincipalName] = useState(patient?.full_name || '');
  const [principalPolicyNo, setPrincipalPolicyNo] = useState(patient?.sha_number || '');
  const [authCode, setAuthCode] = useState('');
  const [insuranceRemarks, setInsuranceRemarks] = useState('');
  const [hasSecondary, setHasSecondary] = useState(false);
  const [secondaryPayer, setSecondaryPayer] = useState('');
  const [destination, setDestination] = useState<'triage' | 'doctor' | 'lab' | 'radiology' | 'pharmacy'>('triage');
  const [locationPoint, setLocationPoint] = useState('Outpatient Department (OPD)');
  const [selectedClinic, setSelectedClinic] = useState('GP CLINIC');
  const [practitionerRole, setPractitionerRole] = useState('Doctor');
  const [isExternalDoctor, setIsExternalDoctor] = useState(false);
  const [doctorSearch, setDoctorSearch] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(MSH_DOCTORS[0]);
  const [visitPurpose, setVisitPurpose] = useState('Outpatient Specialist / GP Review');
  const [priority, setPriority] = useState<'Routine' | 'Urgent' | 'Emergency'>('Routine');
  const [saving, setSaving] = useState(false);

  const filteredPayers = useMemo(() => {
    const keys = Object.keys(INSURANCE_PAYERS);
    return !payerSearch.trim() ? keys : keys.filter((k) => k.toLowerCase().includes(payerSearch.toLowerCase()));
  }, [payerSearch]);

  const filteredSchemes = useMemo(() => {
    const list = INSURANCE_PAYERS[selectedPayer] || ['Standard Comprehensive Scheme'];
    return !schemeSearch.trim() ? list : list.filter((s) => s.toLowerCase().includes(schemeSearch.toLowerCase()));
  }, [selectedPayer, schemeSearch]);

  const filteredDoctors = useMemo(() => {
    return !doctorSearch.trim() ? MSH_DOCTORS : MSH_DOCTORS.filter((d) => d.toLowerCase().includes(doctorSearch.toLowerCase()));
  }, [doctorSearch]);
  const handleActivate = async () => {
    setSaving(true);
    const isCash = paymentMethod === 'Cash';
    const feeAmt = isCash ? Number(cashFee || 0) : 0;
    const payLabel = isCash ? `Cash (${cashType}${sponsor ? ' - ' + sponsor : ''})` : `${selectedPayer} - ${selectedScheme}`;
    const visitPayload = {
      patient_no: patientNo,
      patient_name: patient.full_name,
      patient_phone: patient.phone || '',
      age: patient.age || null,
      gender: patient.gender || 'Female',
      age_gender: `${patient.age || '-'} Years / ${patient.gender || '-'}`,
      payment_mode: isCash ? 'Cash' : selectedPayer.startsWith('SHA') ? 'SHA' : 'Insurance',
      status: destination,
      chief_complaint: `[${selectedClinic}] ${visitPurpose}${notes ? ' - ' + notes : ''}`,
      doctor_notes: `[CLINIC: ${selectedClinic}] [${practitionerRole.toUpperCase()}: ${selectedDoctor}${isExternalDoctor ? ' (External)' : ''}] [PAYER: ${payLabel}] [POLICY: ${policyNo || 'N/A'}] [AUTH: ${authCode || 'N/A'}]`,
      total_amount: feeAmt,
    };
    const { data, error } = await supabase.from('hospital_visits').insert([visitPayload]).select().single();
    if (error) { setSaving(false); alert('Error activating visit: ' + error.message); return; }
    const deptMap: Record<string, string> = {
      triage: `Triage -> ${selectedClinic} (${selectedDoctor})`,
      doctor: `${selectedClinic} (${selectedDoctor})`,
      lab: 'Laboratory',
      radiology: 'Radiology & Imaging',
      pharmacy: 'Pharmacy & Dispensing',
    };
    await supabase.from('patient_queue').insert([{ patient_name: patient.full_name, department: deptMap[destination] || 'Triage & Nursing', priority, status: 'waiting' }]);
    setSaving(false);
    onActivated(data);
  };

  const inp = { width: '100%', padding: '7px 10px', border: '1.5px solid #cbd5e1', borderRadius: '7px', fontSize: '12px', boxSizing: 'border-box' as const, backgroundColor: '#fff' };
  const lbl = { display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: '4px' };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '14px', zIndex: 70 }}>
      <div style={{ backgroundColor: '#f8fafc', borderRadius: '14px', maxWidth: '1160px', width: '100%', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 24px 48px rgba(0,0,0,0.3)', border: '1px solid #cbd5e1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#043927', color: '#fff', padding: '14px 20px', borderTopLeftRadius: '14px', borderTopRightRadius: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" onClick={onClose} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', fontWeight: 800 }}>Back</button>
            <span style={{ fontSize: '17px', fontWeight: 900 }}>Activate Visit</span>
            <span style={{ fontSize: '13px', color: '#fed7aa' }}>Visit of <strong>{patient.full_name}</strong> - Patient Number: <strong>{patientNo}</strong></span>
          </div>
          {paymentMethod === 'Credit' && (
            <button type="button" onClick={() => setHasSecondary(!hasSecondary)} style={{ backgroundColor: '#ea580c', color: '#fff', border: 'none', borderRadius: '7px', padding: '6px 12px', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}>
              {hasSecondary ? 'Remove Secondary Insurance' : '+ Add Secondary Insurance'}
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '4px', backgroundColor: '#fff', padding: '10px 20px 0 20px', borderBottom: '1px solid #cbd5e1' }}>
          <button type="button" onClick={() => setSubTab('info')} style={{ padding: '9px 18px', border: 'none', borderBottom: subTab === 'info' ? '3px solid #ea580c' : '3px solid transparent', backgroundColor: 'transparent', color: subTab === 'info' ? '#c2410c' : '#475569', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>
            1. Visit Info & Payer / Insurance
          </button>
          <button type="button" onClick={() => setSubTab('sendto')} style={{ padding: '9px 18px', border: 'none', borderBottom: subTab === 'sendto' ? '3px solid #065f46' : '3px solid transparent', backgroundColor: 'transparent', color: subTab === 'sendto' ? '#065f46' : '#475569', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>
            2. Send To (Clinic / Specialty & Doctor)
          </button>
        </div>

        {subTab === 'info' && (
          <div style={{ padding: '18px 20px', display: 'grid', gridTemplateColumns: '1fr 1.35fr', gap: '18px', alignItems: 'start' }}>
            <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'grid', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div><label style={lbl}>* Start Date</label><input value={startDate} onChange={(e) => setStartDate(e.target.value)} style={inp} /></div>
                <div>
                  <label style={lbl}>* Service Type</label>
                  <select value={serviceType} onChange={(e) => setServiceType(e.target.value)} style={{ ...inp, fontWeight: 700 }}>
                    <option value="Consultation">Consultation</option>
                    <option value="Review">Review</option>
                    <option value="Follow Up">Follow Up</option>
                    <option value="Direct Lab / Diagnostics">Direct Lab / Diagnostics</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={lbl}>Visit Type</label>
                  <select value={visitType} onChange={(e) => setVisitType(e.target.value)} style={inp}>
                    <option value="Outpatient">Outpatient</option>
                    <option value="Emergency">Emergency</option>
                    <option value="MCH / Antenatal">MCH / Antenatal</option>
                    <option value="Inpatient">Inpatient</option>
                  </select>
                </div>
                <div>
                  <label style={lbl}>* Referral Source</label>
                  <select value={referralSource} onChange={(e) => setReferralSource(e.target.value)} style={inp}>
                    <option value="Self Referral">Self Referral</option>
                    <option value="Facility Referral">Facility Referral</option>
                    <option value="Community / CHW">Community / CHW</option>
                    <option value="Ambulance Transfer">Ambulance Transfer</option>
                  </select>
                </div>
              </div>
              <div><label style={lbl}>Notes / Comments</label><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Enter clinical visit notes or triage remarks..." style={inp} /></div>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <label style={lbl}>Payment Method</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '14px' }}>
                <button type="button" onClick={() => setPaymentMethod('Cash')} style={{ padding: '9px', borderRadius: '7px', border: paymentMethod === 'Cash' ? '2px solid #065f46' : '1px solid #cbd5e1', backgroundColor: paymentMethod === 'Cash' ? '#065f46' : '#f8fafc', color: paymentMethod === 'Cash' ? '#fff' : '#334155', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>Cash</button>
                <button type="button" onClick={() => setPaymentMethod('Credit')} style={{ padding: '9px', borderRadius: '7px', border: paymentMethod === 'Credit' ? '2px solid #ea580c' : '1px solid #cbd5e1', backgroundColor: paymentMethod === 'Credit' ? '#ea580c' : '#f8fafc', color: paymentMethod === 'Credit' ? '#fff' : '#334155', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>Credit / Insurance / SHA</button>
              </div>
              {paymentMethod === 'Cash' ? (
                <div style={{ display: 'grid', gap: '12px', backgroundColor: '#ecfdf5', padding: '14px', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div><label style={lbl}>Cash Type</label><select value={cashType} onChange={(e) => setCashType(e.target.value)} style={inp}><option value="Primary Cash Price">Primary Cash Price</option><option value="Staff / Concession">Staff / Concession</option><option value="Corporate Cash">Corporate Cash</option></select></div>
                    <div><label style={lbl}>Sponsor (Optional)</label><input value={sponsor} onChange={(e) => setSponsor(e.target.value)} placeholder="Select or type sponsor..." style={inp} /></div>
                  </div>
                  <div><label style={lbl}>Consultation / Visit Charge (KES)</label><input type="number" value={cashFee} onChange={(e) => setCashFee(Number(e.target.value))} style={{ ...inp, fontWeight: 800, maxWidth: '180px' }} /></div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', backgroundColor: '#fff7ed', padding: '10px', borderRadius: '8px', border: '1px solid #fdba74' }}>
                    <div>
                      <label style={lbl}>Search & Select Insurance Payer *</label>
                      <input value={payerSearch} onChange={(e) => { setPayerSearch(e.target.value); const m = Object.keys(INSURANCE_PAYERS).find((k) => k.toLowerCase().includes(e.target.value.toLowerCase())); if (m) { setSelectedPayer(m); setSelectedScheme(INSURANCE_PAYERS[m][0]); } }} placeholder="Search SHA, Britam, Jubilee..." style={{ ...inp, marginBottom: '5px' }} />
                      <select value={selectedPayer} onChange={(e) => { setSelectedPayer(e.target.value); setSelectedScheme((INSURANCE_PAYERS[e.target.value] || ['Comprehensive'])[0]); }} style={{ ...inp, fontWeight: 800, color: '#c2410c' }}>{filteredPayers.map((p) => <option key={p} value={p}>{p}</option>)}</select>
                    </div>
                    <div>
                      <label style={lbl}>Search & Select Scheme *</label>
                      <input value={schemeSearch} onChange={(e) => { setSchemeSearch(e.target.value); const s = (INSURANCE_PAYERS[selectedPayer] || []).find((x) => x.toLowerCase().includes(e.target.value.toLowerCase())); if (s) setSelectedScheme(s); }} placeholder="Filter scheme..." style={{ ...inp, marginBottom: '5px' }} />
                      <select value={selectedScheme} onChange={(e) => setSelectedScheme(e.target.value)} style={{ ...inp, fontWeight: 700 }}>{filteredSchemes.map((s) => <option key={s} value={s}>{s}</option>)}</select>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div><label style={lbl}>Member Name</label><input value={memberName} onChange={(e) => setMemberName(e.target.value)} style={inp} /></div>
                    <div><label style={lbl}>Policy No. / SHA No.</label><input value={policyNo} onChange={(e) => setPolicyNo(e.target.value)} placeholder="e.g. CR6921824094991-8" style={{ ...inp, fontWeight: 700 }} /></div>
                    <div><label style={lbl}>Relation</label><select value={relation} onChange={(e) => setRelation(e.target.value)} style={inp}><option value="Principal">Principal</option><option value="Spouse">Spouse</option><option value="Child">Child</option><option value="Dependant">Dependant</option></select></div>
                    <div><label style={lbl}>ID No. / Passport No.</label><input value={idPassportNo} onChange={(e) => setIdPassportNo(e.target.value)} placeholder="National ID / Passport" style={inp} /></div>
                    <div><label style={lbl}>Principal Member Name</label><input value={principalName} onChange={(e) => setPrincipalName(e.target.value)} style={inp} /></div>
                    <div><label style={lbl}>Principal Member Policy No.</label><input value={principalPolicyNo} onChange={(e) => setPrincipalPolicyNo(e.target.value)} style={inp} /></div>
                    <div><label style={lbl}>Authorization Code</label><input value={authCode} onChange={(e) => setAuthCode(e.target.value)} placeholder="SHA / Pre-Auth Code" style={inp} /></div>
                    <div><label style={lbl}>Remarks</label><input value={insuranceRemarks} onChange={(e) => setInsuranceRemarks(e.target.value)} placeholder="Scheme remarks..." style={inp} /></div>
                  </div>
                  {hasSecondary && <div style={{ marginTop: '6px', padding: '8px', backgroundColor: '#f1f5f9', borderRadius: '6px' }}><label style={lbl}>Secondary Insurance Payer / Policy</label><input value={secondaryPayer} onChange={(e) => setSecondaryPayer(e.target.value)} placeholder="Enter secondary insurer & policy number..." style={inp} /></div>}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
                <button type="button" onClick={() => setSubTab('sendto')} style={{ padding: '9px 18px', borderRadius: '8px', border: 'none', backgroundColor: '#065f46', color: '#fff', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>Next: Send To Clinic & Doctor</button>
              </div>
            </div>
          </div>
        )}
        {subTab === 'sendto' && (
          <div style={{ padding: '20px' }}>
            <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '20px', maxWidth: '880px', margin: '0 auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={lbl}>* Queue Point</label>
                  <select value={destination} onChange={(e) => setDestination(e.target.value as any)} style={{ ...inp, fontWeight: 800 }}>
                    <option value="triage">Triage & Nursing (Then to Doctor)</option>
                    <option value="doctor">Consultation Room (Direct to Doctor)</option>
                    <option value="lab">Laboratory (Direct Lab Request)</option>
                    <option value="radiology">Radiology & Imaging</option>
                    <option value="pharmacy">Pharmacy & Dispensing</option>
                  </select>
                </div>
                <div>
                  <label style={lbl}>* Location</label>
                  <select value={locationPoint} onChange={(e) => setLocationPoint(e.target.value)} style={inp}>
                    <option value="Outpatient Department (OPD)">Outpatient Department (OPD)</option>
                    <option value="Specialist Clinics Wing">Specialist Clinics Wing</option>
                    <option value="MCH / Family Planning Unit">MCH / Family Planning Unit</option>
                    <option value="Emergency / Casualty">Emergency / Casualty</option>
                    <option value="Dental & ENT Unit">Dental & ENT Unit</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={lbl}>* Clinic / Specialty</label>
                <select value={selectedClinic} onChange={(e) => setSelectedClinic(e.target.value)} style={{ ...inp, fontWeight: 800, color: '#065f46', backgroundColor: '#ecfdf5' }}>
                  {MSH_CLINICS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div style={{ marginBottom: '10px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#475569', cursor: 'pointer' }}>
                  <input type="checkbox" checked={isExternalDoctor} onChange={(e) => setIsExternalDoctor(e.target.checked)} /> Is External Doctor
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '14px', backgroundColor: '#fff7ed', padding: '14px', borderRadius: '10px', border: '1px solid #fdba74', marginBottom: '14px' }}>
                <div>
                  <label style={lbl}>Practitioner</label>
                  <select value={practitionerRole} onChange={(e) => setPractitionerRole(e.target.value)} style={{ ...inp, fontWeight: 700 }}>
                    <option value="Doctor">Doctor</option>
                    <option value="Radiographer">Radiographer</option>
                    <option value="Nurse">Nurse</option>
                    <option value="Lab Tech">Lab Tech</option>
                    <option value="Dentist">Dentist</option>
                    <option value="Cardiographer">Cardiographer</option>
                  </select>
                  <div style={{ marginTop: '10px' }}>
                    <label style={lbl}>Queue Priority</label>
                    <select value={priority} onChange={(e) => setPriority(e.target.value as any)} style={inp}>
                      <option value="Routine">Routine</option>
                      <option value="Urgent">Urgent</option>
                      <option value="Emergency">Emergency</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={lbl}>* Practitioner Name (Select Specific Doctor)</label>
                  <input value={doctorSearch} onChange={(e) => { setDoctorSearch(e.target.value); const m = MSH_DOCTORS.find((d) => d.toLowerCase().includes(e.target.value.toLowerCase())); if (m) setSelectedDoctor(m); }} placeholder="Search doctor by name..." style={{ ...inp, marginBottom: '6px' }} />
                  <select value={selectedDoctor} onChange={(e) => setSelectedDoctor(e.target.value)} style={{ ...inp, fontWeight: 800, color: '#c2410c' }}>
                    {filteredDoctors.map((doc) => <option key={doc} value={doc}>{doc}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', color: '#0f172a', marginBottom: '14px' }}>
                <strong>Routing Summary:</strong> {patient.full_name} ({patientNo}) to <strong>{selectedClinic}</strong> with <strong>{selectedDoctor}</strong> - Payer: <strong>{paymentMethod === 'Cash' ? `Cash (${cashType})` : `${selectedPayer} - ${selectedScheme}`}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button type="button" onClick={() => setSubTab('info')} style={{ padding: '10px 18px', borderRadius: '8px', border: '2px solid #6b21a8', backgroundColor: '#7e22ce', color: '#ffffff', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>Back to Visit Info</button>
                <button type="button" disabled={saving} onClick={handleActivate} style={{ padding: '10px 22px', borderRadius: '8px', border: '2px solid #043927', backgroundColor: '#065f46', color: '#ffffff', fontWeight: 900, fontSize: '13px', cursor: 'pointer' }}>
                  {saving ? 'Activating Visit...' : 'Save & Exit (Activate Visit)'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}