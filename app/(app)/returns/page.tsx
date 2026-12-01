'use client';

import { useState } from 'react';
import { useReturnsData, RETURNS_WINDOW_DAYS as WIN } from '@/lib/queries';
import ReturnsClient from './ReturnsClient';

export default function ReturnsPage() {
  const [fullHistory, setFullHistory] = useState(false);
  const { data, isLoading, isFetching, isStale, isError, error, dataUpdatedAt } = useReturnsData(fullHistory);
  // Cache đã cũ (vd vừa import ở panel khác) và đang tải lại → hiện "Đang tải" thay vì
  // dữ liệu cũ. Client component giữ dữ liệu bằng useState(initial...) nên nếu render
  // dữ liệu cũ trước, nó sẽ KHÔNG tự cập nhật khi dữ liệu mới về.
  const showLoading = isLoading || (isFetching && isStale);

  return (
    <div>
      <div className="flex items-center gap-3 px-4 py-2 text-xs text-gray-600 border-b bg-gray-50">
        <span>
          {fullHistory
            ? 'Đang hiển thị: tất cả'
            : `Đang hiển thị: ${WIN} ngày gần nhất`}
        </span>
        <button
          onClick={() => setFullHistory(v => !v)}
          className="px-2 py-1 rounded border bg-white hover:bg-gray-100"
        >
          {fullHistory ? `Chỉ ${WIN} ngày gần nhất` : 'Xem tất cả'}
        </button>
        {isFetching && <span className="text-gray-400">đang tải…</span>}
      </div>

      {showLoading ? (
        <div className="p-6 text-sm text-gray-500">Đang tải dữ liệu…</div>
      ) : isError ? (
        <div className="p-6 text-sm text-red-600">
          Lỗi tải dữ liệu: {(error as Error)?.message || 'không rõ'}
        </div>
      ) : (
        <ReturnsClient
          key={dataUpdatedAt}
          initialOrders={data!.orders}
          initialReturns={data!.returns}
          reconciliation={data!.reconciliation}
          initialInvStatus={data!.invStatus}
        />
      )}
    </div>
  );
}
