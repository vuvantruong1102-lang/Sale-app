import { createClient } from '@/lib/supabase/server';
import ExternalInvoicesClient from './ExternalInvoicesClient';
import { fetchAll } from '@/lib/fetchAll';

// Luôn render mới để thấy dữ liệu cập nhật ngay
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ExternalInvoicesPage() {
  const supabase = createClient();
  const [inv, prods, ords, invStatus] = await Promise.all([
    supabase.from('external_invoices').select('*').order('created_at', { ascending: false }),
    supabase.from('products').select('sku,name,invoice_name,price').order('sku'),
    // fetchAll: vượt giới hạn 1000 dòng/request của Supabase
    fetchAll(supabase as any, 'orders', { select: 'order_id,sku,product_name,quantity,price_deal', orderBy: null }),
    fetchAll(supabase as any, 'invoice_status', { select: 'order_id,invoice_no', orderBy: null }),
  ]);

  return (
    <ExternalInvoicesClient
      initialInvoices={inv.data || []}
      products={prods.data || []}
      orders={ords}
      invoiceStatus={invStatus}
    />
  );
}
