import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    );
    const { invoiceId, paymentMethod, mpesaRef, patientKraPin } = await request.json();

    const cuNumber = `0100000001${Math.floor(100000 + Math.random() * 900000)}`;
    const receiptNo = `MSH-RCP-${Date.now().toString().slice(-6)}`;
    const mshPin = process.env.NEXT_PUBLIC_MSH_KRA_PIN || 'P051585850Q';
    const etimsQrUrl = `https://kra.go.ke{mshPin}00${cuNumber}`;

    const { data: updatedInvoice, error } = await supabase
      .from('invoices')
      .update({
        status: 'PAID',
        receipt_number: receiptNo,
        patient_kra_pin: patientKraPin || null,
        etims_cu_number: cuNumber,
        etims_qr_url: etimsQrUrl,
        etims_status: 'TRANSMITTED',
        payment_method: paymentMethod,
        mpesa_ref: mpesaRef || null,
        paid_at: new Date().toISOString(),
      })
      .eq('id', invoiceId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, invoice: updatedInvoice });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
