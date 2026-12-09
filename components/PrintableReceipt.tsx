'use client';

import React from 'react';
import { HospitalPrintHeader } from './HospitalPrintHeader';

export interface ReceiptData {
  id: string;
  receipt_number?: string;
  patient_name: string;
  patient_kra_pin?: string;
  description?: string;
  amount: number;
  payment_method?: string;
  mpesa_ref?: string;
  etims_cu_number?: string;
  etims_scu_id?: string;
  etims_qr_url?: string;
  paid_at?: string;
}

export function PrintableReceipt({ receipt }: { receipt: ReceiptData }) {
  const cuNumber = receipt.etims_cu_number || `0100000001${receipt.id.slice(0, 6).toUpperCase()}`;
  const qrImageUrl = `https://qrserver.com{encodeURIComponent(qrData)}`;

  return (
    <div id="printable-document" style={{ maxWidth: 420, margin: '0 auto', background: '#fff', padding: 20, border: '1px solid #e5e7eb', color: '#000', fontFamily: 'monospace', fontSize: 12 }}>
      <HospitalPrintHeader documentTitle="OFFICIAL KRA eTIMS TAX RECEIPT" compact />

      <div style={{ borderBottom: '1px dashed #666', paddingBottom: 8, marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Receipt No:</span>
          <strong>{receipt.receipt_number || `MSH-RCP-${receipt.id.slice(0, 6).toUpperCase()}`}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Date:</span>
          <span>{new Date(receipt.paid_at || Date.now()).toLocaleString('en-KE')}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Patient:</span>
          <strong>{receipt.patient_name}</strong>
        </div>
        {receipt.patient_kra_pin && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Customer PIN:</span>
            <span>{receipt.patient_kra_pin}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Payment Mode:</span>
          <span>{receipt.payment_method || 'CASH'} {receipt.mpesa_ref ? `(${receipt.mpesa_ref})` : ''}</span>
        </div>
      </div>

      <div style={{ borderBottom: '1px dashed #666', paddingBottom: 8, marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: 4 }}>
          <span>Service Description</span>
          <span>KES</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>{receipt.description || 'Medical Consultation & Services'} (EX)</span>
          <span>{Number(receipt.amount).toLocaleString()}</span>
        </div>
      </div>

      <div style={{ borderBottom: '1px dashed #666', paddingBottom: 8, marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 14 }}>
          <span>TOTAL PAID (KES):</span>
          <span>{Number(receipt.amount).toLocaleString()}</span>
        </div>
        <div style={{ fontSize: 10, color: '#4b5563', marginTop: 2 }}>EX = VAT Exempt Medical Service</div>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 700 }}>--- KRA eTIMS FISCAL DATA ---</div>
        <div>SCU ID: {receipt.etims_scu_id || 'KRACU0100000001'}</div>
        <div>CU Invoice No: {cuNumber}</div>
        <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0' }}>
          <img src={qrImageUrl} alt="KRA eTIMS QR" width={120} height={120} />
        </div>
        <div style={{ fontSize: 10 }}>Scan QR code to verify on KRA eTIMS</div>
        <div style={{ marginTop: 6, fontWeight: 700 }}>Quality Care . Close To Home</div>
      </div>
    </div>
  );
}
