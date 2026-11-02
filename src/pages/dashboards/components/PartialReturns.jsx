import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { RefreshCw } from 'lucide-react';
import { bookingService } from '@/services/bookingService';
import { useAuth } from '@/context/AuthContext';
import CustomTable from '@/components/CustomTable';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

const inr = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const Badge = ({ color, children }) => {
  const colors = {
    green: 'bg-green-50 text-green-700 border-green-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    gray: 'bg-gray-100 text-gray-600 border-gray-200'
  };
  return (
    <span className={`inline-block px-2 py-0.5 rounded border text-xs font-semibold ${colors[color] || colors.gray}`}>
      {children}
    </span>
  );
};

const legBadge = (status) =>
  status === 'BOOKED' ? <Badge color="green">Ticketed</Badge> : status === 'FAILED' ? <Badge color="red">Failed</Badge> : <Badge color="gray">{status || '—'}</Badge>;

const refundBadge = (refund) => {
  if (!refund) return <Badge color="gray">No refund yet</Badge>;
  const label = {
    scheduled: ['Refund scheduled', 'blue'],
    verifying: ['Refunding…', 'blue'],
    pending: ['Refund initiated', 'blue'],
    processed: ['Refund processed', 'green'],
    failed: ['Refund failed', 'red'],
    manual_review: ['Manual review', 'orange'],
    none: ['—', 'gray']
  }[refund.status] || [refund.status, 'gray'];
  return (
    <div>
      <Badge color={label[1]}>{label[0]}</Badge>
      {refund.amount ? <div className="text-xs text-gray-500 mt-1">{inr(refund.amount)}</div> : null}
      {refund.lastError ? <div className="text-xs text-red-600 mt-1 max-w-[180px]">{refund.lastError}</div> : null}
    </div>
  );
};

const PartialReturns = () => {
  const { canAccess } = useAuth();
  const canEdit = canAccess('bookings', 'edit');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('needs_action');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [confirm, setConfirm] = useState(null); // { row, kind }
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingService.getPartialReturns({ filter, page, limit: 20 });
      setRows(res?.data?.data || []);
      setPagination(res?.data?.pagination || { total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load partial return bookings');
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const submitRefund = async () => {
    if (!confirm) return;
    setSubmitting(true);
    try {
      await bookingService.refundPartialReturn(confirm.row._id, confirm.kind);
      toast.success('Refund scheduled — it will be processed within a minute.');
      setConfirm(null);
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not schedule the refund');
    } finally {
      setSubmitting(false);
    }
  };

  const describe = (row, kind) =>
    kind === 'full'
      ? `Refund the FULL amount ${inr(row.totalAmount)} to the customer's original payment method. No ticket was issued for this booking.`
      : `Refund ${inr(row.plan?.kind === 'inbound_only' ? row.plan.amount : row.plan?.amount)} for the RETURN flight only (${row.inbound.route}). The outbound ticket (${row.outbound.pnr || 'PNR n/a'}) stays valid. The customer is notified automatically.`;

  const actionButtons = (row) => {
    if (!canEdit) return <span className="text-xs text-gray-400">View only</span>;
    if (!row.needsAction) return <span className="text-xs text-gray-400">—</span>;
    const btn = 'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition';
    // Unclear outcome: admin must choose after verifying both legs on TBO.
    if (row.plan.kind === 'manual' || row.refund?.status === 'manual_review' || row.refund?.status === 'failed') {
      return (
        <div className="flex flex-col gap-1.5">
          {row.canRefundInboundOnly && (
            <button className={`${btn} bg-orange-500 text-white hover:bg-orange-600`} onClick={() => setConfirm({ row, kind: 'inbound_only' })}>
              Refund return leg
            </button>
          )}
          {row.canRefundFull && (
            <button className={`${btn} bg-red-600 text-white hover:bg-red-700`} onClick={() => setConfirm({ row, kind: 'full' })}>
              Full refund
            </button>
          )}
        </div>
      );
    }
    return (
      <button className={`${btn} bg-orange-500 text-white hover:bg-orange-600`} onClick={() => setConfirm({ row, kind: row.plan.kind })}>
        {row.plan.kind === 'full' ? 'Refund full amount' : `Refund return leg (${inr(row.plan.amount)})`}
      </button>
    );
  };

  const columns = [
    {
      key: 'booking',
      header: 'Booking',
      accessor: (r) => r,
      render: (_v, r) => (
        <div>
          <div className="font-medium text-gray-800 text-sm">{String(r.bookingId).slice(0, 8)}…</div>
          <div className="text-xs text-gray-500">{r.createdAt ? new Date(r.createdAt).toLocaleString() : ''}</div>
        </div>
      )
    },
    {
      key: 'customer',
      header: 'Customer',
      accessor: (r) => r,
      render: (_v, r) => (
        <div className="text-sm">
          <div className="text-gray-800">{r.customer?.name || '—'}</div>
          <div className="text-xs text-gray-500">{r.customer?.phone || r.customer?.email || ''}</div>
        </div>
      )
    },
    { key: 'paid', header: 'Paid', accessor: (r) => r, render: (_v, r) => <span className="text-sm font-medium">{inr(r.totalAmount)}</span> },
    {
      key: 'outbound',
      header: 'Outbound',
      accessor: (r) => r,
      render: (_v, r) => (
        <div className="text-sm">
          <div>{r.outbound.route}</div>
          <div className="flex items-center gap-1.5 mt-1">{legBadge(r.outbound.status)}{r.outbound.pnr && <span className="text-xs text-gray-500">{r.outbound.pnr}</span>}</div>
        </div>
      )
    },
    {
      key: 'inbound',
      header: 'Return',
      accessor: (r) => r,
      render: (_v, r) => (
        <div className="text-sm">
          <div>{r.inbound.route}</div>
          <div className="mt-1">{legBadge(r.inbound.status)}</div>
        </div>
      )
    },
    {
      key: 'reason',
      header: 'Supplier said',
      accessor: (r) => r,
      render: (_v, r) => <div className="text-xs text-gray-600 max-w-[200px]">{r.supplierError || '—'}</div>
    },
    { key: 'refund', header: 'Refund', accessor: (r) => r, render: (_v, r) => refundBadge(r.refund) },
    { key: 'action', header: 'Action', accessor: (r) => r, render: (_v, r) => actionButtons(r) }
  ];

  return (
    <>
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <h3 className="text-xl font-semibold text-gray-800">Partial Return Bookings</h3>
          <div className="flex items-center gap-2">
            <select
              value={filter}
              onChange={(e) => {
                setPage(1);
                setFilter(e.target.value);
              }}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="needs_action">Needs action</option>
              <option value="all">All</option>
            </select>
            <button onClick={load} className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50" title="Refresh">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          Return trips the customer paid for where one or both flights could not be ticketed. New failures are refunded
          automatically; use this page for older bookings and for ones that need a manual decision. Refunds are issued
          through Razorpay to the original payment method.
        </p>

        {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded text-sm">{error}</div>}

        <CustomTable
          columns={columns}
          data={rows}
          emptyMessage={loading ? 'Loading…' : filter === 'needs_action' ? 'Nothing needs action 🎉' : 'No partial return bookings'}
        />

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-end gap-2 mt-4 text-sm">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 border rounded disabled:opacity-40">Prev</button>
            <span>
              Page {page} of {pagination.totalPages}
            </span>
            <button disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 border rounded disabled:opacity-40">Next</button>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!confirm}
        type="warning"
        title="Confirm refund"
        message={confirm ? describe(confirm.row, confirm.kind) : ''}
        confirmText={submitting ? 'Scheduling…' : 'Refund'}
        cancelText="Cancel"
        onConfirm={submitRefund}
        onCancel={() => !submitting && setConfirm(null)}
      />
    </>
  );
};

export default PartialReturns;
