'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

// ============================================================
// Làm mới dữ liệu sau khi GHI vào database (import file, sửa, xóa...).
//
// Các panel Đơn hàng / Hóa đơn / Đơn hủy tải dữ liệu qua React Query và giữ cache
// 5 phút (staleTime). router.refresh() KHÔNG chạm vào cache này, nên trước đây sau
// khi import, bấm Back hoặc chuyển panel rồi quay lại sẽ hiện lại dữ liệu CŨ trong
// cache → trông như dữ liệu vừa import "biến mất".
//
// markStale(): đánh dấu toàn bộ cache là cũ nhưng KHÔNG tải lại ngay (refetchType
// 'none') — để màn hình đang mở giữ nguyên trạng thái (thông báo import, bộ lọc...).
// Lần sau mở lại panel, React Query sẽ tải mới từ database.
// ============================================================

export function useMarkDataStale() {
  const queryClient = useQueryClient();
  return useCallback(() => {
    queryClient.invalidateQueries({ refetchType: 'none' });
  }, [queryClient]);
}

export function useRefreshData() {
  const router = useRouter();
  const markStale = useMarkDataStale();
  return useCallback(() => {
    markStale();
    // Vẫn giữ router.refresh() cho các trang render phía server (Hóa đơn ngoài, Kho, QC...)
    router.refresh();
  }, [markStale, router]);
}
