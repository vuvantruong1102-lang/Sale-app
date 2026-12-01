'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { fetchAll } from '@/lib/fetchAll';

// ============================================================
// Các hook fetch dữ liệu phía client, có cache qua React Query.
// Nhờ staleTime ở QueryProvider, chuyển panel qua lại sẽ hiện
// ngay từ cache, không fetch lại trong 5 phút.
//
// MẶC ĐỊNH: chỉ tải đơn trong 90 ngày gần nhất cho nhẹ.
// Dữ liệu cũ hơn VẪN CÒN NGUYÊN trong database, không bị xóa —
// chỉ cần gọi với fullHistory=true là tải đủ tất cả.
// ============================================================

// Số ngày hiển thị mặc định cho từng panel. Đổi số ở đây nếu cần.
export const ORDERS_WINDOW_DAYS = 30;
export const INVOICES_WINDOW_DAYS = 60;
export const RETURNS_WINDOW_DAYS = 40;

// Trả về chuỗi ISO của mốc "N ngày trước" tính từ bây giờ.
function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

// ---------- ORDERS panel ----------
export function useOrdersData(fullHistory = false) {
  const since = fullHistory ? undefined : daysAgoISO(ORDERS_WINDOW_DAYS);

  return useQuery({
    // queryKey khác nhau giữa "90 ngày" và "tất cả" -> cache riêng, không đè nhau.
    queryKey: ['orders-panel', fullHistory ? 'all' : '30d'],
    queryFn: async () => {
      const supabase = createClient();
      const [orders, productsRes, reconRes] = await Promise.all([
        fetchAll(supabase as any, 'orders', {
          orderBy: 'date_order',
          ascending: false,
          // Chỉ lấy đơn mới hơn mốc 90 ngày (bỏ qua nếu fullHistory).
          sinceColumn: since ? 'date_order' : undefined,
          sinceDate: since,
        }),
        supabase.from('products').select('sku,cost'),
        fetchAll(supabase as any, 'reconciliation', { orderBy: null }),
      ]);
      return {
        orders,
        products: productsRes.data || [],
        reconciliation: reconRes as any[],
      };
    },
  });
}

// ---------- INVOICES panel ----------
export function useInvoicesData(fullHistory = false) {
  const since = fullHistory ? undefined : daysAgoISO(INVOICES_WINDOW_DAYS);

  return useQuery({
    queryKey: ['invoices-panel', fullHistory ? 'all' : '60d'],
    queryFn: async () => {
      const supabase = createClient();

      // LƯU Ý: Supabase (PostgREST) chỉ trả TỐI ĐA 1000 dòng mỗi request, kể cả khi
      // gọi .limit(20000). Trước đây các bảng dưới đây select('*') thẳng → khi bảng
      // vượt 1000 dòng, những dòng mới import nằm ngoài 1000 dòng đầu sẽ "biến mất"
      // sau khi refresh. Dùng fetchAll để phân trang lấy đủ.
      const [orders, misa, invStatus, extInv] = await Promise.all([
        fetchAll(supabase as any, 'orders', {
          orderBy: 'date_order',
          ascending: false,
          sinceColumn: since ? 'date_order' : undefined,
          sinceDate: since,
        }),
        fetchAll(supabase as any, 'misa_orders', { orderBy: null }),
        fetchAll(supabase as any, 'invoice_status', { orderBy: null }),
        fetchAll(supabase as any, 'external_invoices', { select: 'order_id', orderBy: null }),
      ]);
      return {
        orders: orders as any[],
        misa: misa as any[],
        invStatus: invStatus as any[],
        external: extInv as any[],
      };
    },
  });
}

// ---------- RETURNS (Đơn hủy/Trả hàng) panel ----------
export function useReturnsData(fullHistory = false) {
  const since = fullHistory ? undefined : daysAgoISO(RETURNS_WINDOW_DAYS);

  return useQuery({
    queryKey: ['returns-panel', fullHistory ? 'all' : '40d'],
    queryFn: async () => {
      const supabase = createClient();
      const [orders, returns, reconciliation, invStatus] = await Promise.all([
        // Chỉ orders lọc theo ngày (bảng nặng nhất). Các bảng còn lại nhỏ,
        // tải đủ để đối chiếu đúng với đơn.
        fetchAll(supabase as any, 'orders', {
          orderBy: 'date_order',
          ascending: false,
          sinceColumn: since ? 'date_order' : undefined,
          sinceDate: since,
        }),
        fetchAll(supabase as any, 'returns', { orderBy: null }),
        fetchAll(supabase as any, 'reconciliation', { orderBy: null }),
        fetchAll(supabase as any, 'invoice_status', { orderBy: null }),
      ]);
      return {
        orders: orders as any[],
        returns: returns as any[],
        reconciliation: reconciliation as any[],
        invStatus: invStatus as any[],
      };
    },
  });
}
