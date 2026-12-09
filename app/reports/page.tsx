"use client";
import { HospitalPrintHeader } from '@/components/HospitalPrintHeader';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import { supabase } from "@/lib/supabase";

type Patient = { id: string; patient_number: string; full_name: string; gender: string; date_of_birth: string; phone: string; };
type StaffMember = { id: string; full_name: string | null; role: string; };
type ClinicalReport = {
  id: string;
  report_number: string;
  patient_id: string;
  author_id: string | null;
  report_type: string;
  admission_date: string | null;
  discharge_date: string | null;
  ward_or_clinic: string | null;
  final_diagnosis: string;
  clinical_summary: string;
  procedures_and_treatment: string | null;
  discharge_medications: string | null;
  follow_up_instructions: string | null;
  created_at: string;
};

const STAFF_ROLES = ["admin", "doctor", "nurse", "receptionist", "pharmacist"];
const REPORT_TYPES = ["Discharge Summary", "Medical Report", "Referral Letter", "Sick-Off Certificate"];

function generateReportNumber(type: string) {
  const prefix = type === "Discharge Summary" ? "DSC" : type === "Referral Letter" ? "REF" : "RPT";
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${rand}`;
}

export default function ReportsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [staffMap, setStaffMap] = useState<Map<string, StaffMember>>(new Map());
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [previewReport, setPreviewReport] = useState<ClinicalReport | null>(null);
  const [message, setMessage] = useState("");

  const [patientId, setPatientId] = useState("");
  const [reportType, setReportType] = useState("Discharge Summary");
  const [admissionDate, setAdmissionDate] = useState("");
  const [dischargeDate, setDischargeDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [wardOrClinic, setWardOrClinic] = useState("General Inpatient Ward");
  const [finalDiagnosis, setFinalDiagnosis] = useState("");
  const [clinicalSummary, setClinicalSummary] = useState("");
  const [procedures, setProcedures] = useState("");
  const [dischargeMeds, setDischargeMeds] = useState("");
  const [followUp, setFollowUp] = useState("");

  async function initPage() {
    if (!supabase) return;
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) { router.push("/login"); return; }
    const { data: me } = await supabase.from("profiles").select("role").eq("id", authData.user.id).single();
    if (!me || !STAFF_ROLES.includes(me.role)) { router.push("/dashboard"); return; }

    const [{ data: ptList }, { data: staffList }, { data: rptList }] = await Promise.all([
      supabase.from("patients").select("id, patient_number, full_name, gender, date_of_birth, phone").order("full_name"),
      supabase.from("profiles").select("id, full_name, role"),
      supabase.from("clinical_reports").select("*").order("created_at", { ascending: false }),
    ]);

    setPatients(ptList || []);
    setStaffMap(new Map((staffList || []).map((s) => [s.id, s])));
    setReports(rptList || []);
    if (ptList && ptList.length > 0) setPatientId(ptList[0].id);
    setLoading(false);
  }

  useEffect(() => { initPage(); }, []);

  async function handleSaveReport(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !patientId) return;
    setSaving(true);
    setMessage("");

    const { data, error } = await supabase.from("clinical_reports").insert({
      report_number: generateReportNumber(reportType),
      patient_id: patientId,
      report_type: reportType,
      admission_date: admissionDate || null,
      discharge_date: dischargeDate || null,
      ward_or_clinic: wardOrClinic.trim() || null,
      final_diagnosis: finalDiagnosis.trim(),
      clinical_summary: clinicalSummary.trim(),
      procedures_and_treatment: procedures.trim() || null,
      discharge_medications: dischargeMeds.trim() || null,
      follow_up_instructions: followUp.trim() || null,
    }).select().single();

    setSaving(false);
    if (error) { setMessage(`Error saving report: ${error.message}`); return; }
    if (data) {
      setReports((prev) => [data, ...prev]);
      setPreviewReport(data);
      setMessage(`Document ${data.report_number} saved and ready to print.`);
      setFinalDiagnosis(""); setClinicalSummary(""); setProcedures(""); setDischargeMeds(""); setFollowUp("");
    }
  }

  const patientMap = new Map(patients.map((p) => [p.id, p]));

  if (loading) {
    return (<main className="shell">
      <div id="printable-document"><HospitalPrintHeader documentTitle="MEDICAL REPORT & DISCHARGE SUMMARY" /></div>
      <div className="no-print" style={{ textAlign: 'right', marginBottom: 10 }}><button onClick={() => window.print()} style={{ background: '#15803d', color: '#fff', padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer' }}>Print Official Document</button></div><Header /><section className="panel"><p>Loading Clinical Reports...</p></section></main>);
  }

  return (
    <main className="shell">
      <div id="printable-document"><HospitalPrintHeader documentTitle="MEDICAL REPORT & DISCHARGE SUMMARY" /></div>
      <div className="no-print" style={{ textAlign: 'right', marginBottom: 10 }}><button onClick={() => window.print()} style={{ background: '#15803d', color: '#fff', padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer' }}>Print Official Document</button></div>
      <Header />

      {previewReport && (
        <section className="panel" style={{ border: "2px solid #166534", marginBottom: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <p className="sub">MWINGI SPECIALIST HOSPITAL - OFFICIAL CLINICAL DOCUMENT</p>
              <h2>{previewReport.report_type} ({previewReport.report_number})</h2>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn" onClick={() => window.print()}>Print / Save PDF</button>
              <button type="button" className="btn" onClick={() => setPreviewReport(null)}>Close Preview</button>
            </div>
          </div>

          {(() => {
            const pt = patientMap.get(previewReport.patient_id);
            const doc = previewReport.author_id ? staffMap.get(previewReport.author_id) : null;
            return (
              <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
                <p><strong>Patient:</strong> {pt?.full_name} ({pt?.patient_number}) | <strong>Gender/DOB:</strong> {pt?.gender}, {pt?.date_of_birth} | <strong>Phone:</strong> {pt?.phone}</p>
                <p><strong>Ward / Clinic:</strong> {previewReport.ward_or_clinic || "N/A"} | <strong>Admission:</strong> {previewReport.admission_date || "N/A"} | <strong>Discharge / Issue Date:</strong> {previewReport.discharge_date || "N/A"}</p>
                <p><strong>Final Diagnosis:</strong> {previewReport.final_diagnosis}</p>
                <p><strong>Clinical Summary & Findings:</strong> {previewReport.clinical_summary}</p>
                {previewReport.procedures_and_treatment && <p><strong>Procedures & Hospital Treatment:</strong> {previewReport.procedures_and_treatment}</p>}
                {previewReport.discharge_medications && <p><strong>Discharge Medications:</strong> {previewReport.discharge_medications}</p>}
                {previewReport.follow_up_instructions && <p><strong>Follow-Up / Advice:</strong> {previewReport.follow_up_instructions}</p>}
                <p style={{ marginTop: 10 }}><strong>Signed By:</strong> {doc?.full_name || "Attending Clinician"} ({doc?.role.toUpperCase() || "DOCTOR"}) - Mwingi Specialist Hospital</p>
              </div>
            );
          })()}
        </section>
      )}

      <section className="panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <p className="sub">MWINGI SPECIALIST HOSPITAL - CLINICAL DOCUMENTATION</p>
            <h1>Medical Reports & Discharge Summaries</h1>
          </div>
          <Link href="/staff" className="btn">Back to Staff Portal</Link>
        </div>

        {message && <p className="note" style={{ marginTop: 12, fontWeight: 600 }}>{message}</p>}

        <form onSubmit={handleSaveReport} style={{ marginTop: 20, display: "grid", gap: 14 }}>
          <div>
            <label>Document Type *</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
              {REPORT_TYPES.map((rt) => (
                <button key={rt} type="button" className="btn" onClick={() => setReportType(rt)} style={{ opacity: reportType === rt ? 1 : 0.55 }}>
                  {rt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label>Select Patient *</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
              {patients.map((p) => (
                <button key={p.id} type="button" className="btn" onClick={() => setPatientId(p.id)} style={{ opacity: patientId === p.id ? 1 : 0.55 }}>
                  {p.full_name} ({p.patient_number})
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            <div>
              <label>Admission Date</label>
              <input type="date" value={admissionDate} onChange={(e) => setAdmissionDate(e.target.value)} />
            </div>
            <div>
              <label>Discharge / Issue Date</label>
              <input type="date" value={dischargeDate} onChange={(e) => setDischargeDate(e.target.value)} />
            </div>
            <div>
              <label>Ward / Clinic</label>
              <input type="text" value={wardOrClinic} onChange={(e) => setWardOrClinic(e.target.value)} />
            </div>
            <div>
              <label>Final Diagnosis *</label>
              <input type="text" required placeholder="e.g. Severe Malaria - Resolved" value={finalDiagnosis} onChange={(e) => setFinalDiagnosis(e.target.value)} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
            <div>
              <label>Clinical Summary & Course *</label>
              <input type="text" required placeholder="Presenting illness, examination, lab/radiology findings..." value={clinicalSummary} onChange={(e) => setClinicalSummary(e.target.value)} />
            </div>
            <div>
              <label>Procedures & Treatment Given</label>
              <input type="text" placeholder="IV Artesunate, fluids, surgery, etc." value={procedures} onChange={(e) => setProcedures(e.target.value)} />
            </div>
            <div>
              <label>Discharge Medications (Take-Home Rx)</label>
              <input type="text" placeholder="Oral medications & duration" value={dischargeMeds} onChange={(e) => setDischargeMeds(e.target.value)} />
            </div>
            <div>
              <label>Follow-Up & Review Instructions</label>
              <input type="text" placeholder="Review in Outpatient Clinic after 7 days" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
            </div>
          </div>

          <div>
            <button type="submit" className="btn" disabled={saving || patients.length === 0}>
              {saving ? "Generating..." : `+ Save & Preview ${reportType}`}
            </button>
          </div>
        </form>
      </section>

      <section className="panel" style={{ marginTop: 24 }}>
        <h2>Issued Reports & Discharge Summaries ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="note" style={{ marginTop: 12 }}>No clinical reports written yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
            {reports.map((r) => {
              const pt = patientMap.get(r.patient_id);
              return (
                <div key={r.id} style={{ border: "1px solid rgba(0,0,0,0.12)", borderRadius: 10, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <span style={{ fontWeight: 700 }}>{r.report_number} - {r.report_type} ({pt?.full_name || "Patient"})</span>
                    <p style={{ marginTop: 4, fontSize: 14 }}>Diagnosis: {r.final_diagnosis} | Date: {r.discharge_date || r.created_at.slice(0, 10)}</p>
                  </div>
                  <button type="button" className="btn" onClick={() => setPreviewReport(r)}>Open & Print</button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}


