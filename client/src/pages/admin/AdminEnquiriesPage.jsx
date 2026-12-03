import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { listEnquiries, updateEnquiryStatus, useFetch } from '../../api';
import Seo from '../../components/Seo';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  SelectField,
  Skeleton,
  useToast,
} from '../../components/ui';
import { PAGE_SIZE } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'closed', label: 'Closed' },
];

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
];

function notifyEnquiriesUpdated() {
  window.dispatchEvent(new CustomEvent('mb:enquiries-updated'));
}

export default function AdminEnquiriesPage() {
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const statusParam = searchParams.get('status') || 'all';
  const statusFilter = ['all', 'new', 'contacted', 'closed'].includes(statusParam)
    ? statusParam
    : 'all';
  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [selected, setSelected] = useState(null);
  const [updatingId, setUpdatingId] = useState('');

  const updateParams = useCallback(
    (patch, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([key, val]) => {
            if (
              val === undefined ||
              val === null ||
              val === '' ||
              (key === 'status' && val === 'all')
            ) {
              next.delete(key);
            } else {
              next.set(key, String(val));
            }
          });
          if (resetPage) next.delete('page');
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const handleSearchChange = useCallback(
    (nextSearch) => {
      if (nextSearch === search) return;
      updateParams({ search: nextSearch }, true);
    },
    [search, updateParams]
  );

  const { data, meta, loading, error, refetch } = useFetch(
    ({ signal }) =>
      listEnquiries(
        {
          page,
          limit: PAGE_SIZE,
          status: statusFilter,
          search: search || undefined,
        },
        { signal }
      ),
    [page, statusFilter, search]
  );

  const handleStatusChange = useCallback(
    async (enquiry, nextStatus) => {
      if (!enquiry || enquiry.status === nextStatus) return;
      setUpdatingId(enquiry._id);
      try {
        const { data: updated } = await updateEnquiryStatus(enquiry._id, nextStatus);
        addToast({
          title: 'Enquiry status updated',
          message: `${enquiry.company} marked as ${nextStatus}.`,
          variant: 'success',
        });
        if (selected?._id === enquiry._id) {
          setSelected(updated);
        }
        notifyEnquiriesUpdated();
        refetch();
      } catch (err) {
        addToast({
          title: 'Update failed',
          message: err.message || 'Could not update enquiry status.',
          variant: 'danger',
        });
      } finally {
        setUpdatingId('');
      }
    },
    [addToast, refetch, selected]
  );

  const columns = useMemo(
    () => [
      {
        key: 'createdAt',
        header: 'Received',
        render: (row) => (
          <span className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
            {formatDateTime(row.createdAt)}
          </span>
        ),
      },
      {
        key: 'contact',
        header: 'Contact & Company',
        render: (row) => (
          <div>
            <div style={{ fontWeight: 600 }}>{row.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.company}</div>
          </div>
        ),
      },
      {
        key: 'email',
        header: 'Email & Phone',
        render: (row) => (
          <div>
            <div>{row.email}</div>
            {row.phone && (
              <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {row.phone}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'interest',
        header: 'Tape Interest',
        render: (row) => row.interest || 'General Enquiry',
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => <Badge status={row.status} />,
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (row) => (
          <div className="mb-action-group" onClick={(e) => e.stopPropagation()}>
            <select
              aria-label={`Change status for ${row.company}`}
              className="mb-select"
              style={{ minHeight: 32, padding: '4px 8px', width: 'auto', fontSize: 13 }}
              value={row.status}
              disabled={updatingId === row._id}
              onChange={(e) => handleStatusChange(row, e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelected(row)}
              aria-label={`View message from ${row.name}`}
            >
              <Eye size={14} aria-hidden="true" />
              View
            </Button>
          </div>
        ),
      },
    ],
    [handleStatusChange, updatingId]
  );

  const enquiries = Array.isArray(data) ? data : [];
  const newCount = meta?.newCount ?? 0;

  return (
    <>
      <Seo title="Enquiries — Admin Portal" noindex />

      <PageHeader
        title="Enquiries"
        subtitle="Inbound B2B quote requests and product enquiries from the public website."
        actions={
          newCount > 0 ? (
            <Badge status="new">{newCount} unread</Badge>
          ) : null
        }
      />

      <Card>
        <div className="mb-admin-filter-row" style={{ marginBottom: 'var(--space-4)' }}>
          <div className="mb-admin-filter-row__controls">
            <SearchInput
              value={search}
              onChange={handleSearchChange}
              placeholder="Search name, company, email, or tape..."
              aria-label="Search enquiries"
            />
            <div className="mb-tabs" role="tablist" aria-label="Filter enquiries by status">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab.key}
                  className={`mb-tab ${statusFilter === tab.key ? 'mb-tab--active' : ''}`.trim()}
                  onClick={() => updateParams({ status: tab.key }, true)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="mb-stack">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : error ? (
          <ErrorState
            description={error.message || 'Could not load enquiries from /api/enquiries.'}
            onRetry={refetch}
          />
        ) : enquiries.length === 0 ? (
          <EmptyState
            title="No enquiries found"
            description={
              search || statusFilter !== 'all'
                ? 'Try clearing the search or switching status filters.'
                : 'Inbound quote requests submitted on the public website will appear here.'
            }
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={enquiries}
              caption="Website enquiries"
              onRowClick={(row) => setSelected(row)}
            />
            <Pagination
              page={meta?.page || page}
              pages={meta?.pages || 1}
              total={meta?.total || enquiries.length}
              onPageChange={(nextPage) => updateParams({ page: nextPage }, false)}
            />
          </>
        )}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Enquiry — ${selected.company}` : 'Enquiry Details'}
        footer={
          selected && (
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
          )
        }
      >
        {selected && (
          <div className="mb-stack">
            <div className="mb-summary-grid">
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Contact Name</div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{selected.name}</div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Received</div>
                <div className="tabular-nums" style={{ fontWeight: 600, marginTop: 4 }}>
                  {formatDateTime(selected.createdAt)}
                </div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Email</div>
                <div style={{ marginTop: 4 }}>
                  <a href={`mailto:${selected.email}`}>{selected.email}</a>
                </div>
              </div>
              <div className="mb-summary-item">
                <div className="mb-summary-item__label">Phone</div>
                <div className="tabular-nums" style={{ marginTop: 4 }}>
                  {selected.phone || '—'}
                </div>
              </div>
            </div>

            <div>
              <div className="mb-summary-item__label" style={{ marginBottom: 4 }}>
                Tape Interest
              </div>
              <div style={{ fontWeight: 600 }}>{selected.interest || 'General Enquiry'}</div>
            </div>

            <div>
              <div className="mb-summary-item__label" style={{ marginBottom: 4 }}>
                Message
              </div>
              <p
                style={{
                  whiteSpace: 'pre-wrap',
                  padding: 'var(--space-4)',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 14,
                }}
              >
                {selected.message}
              </p>
            </div>

            <SelectField
              id="enquiry-detail-status"
              label="Status"
              options={STATUS_OPTIONS}
              value={selected.status}
              disabled={updatingId === selected._id}
              onChange={(e) => handleStatusChange(selected, e.target.value)}
            />
          </div>
        )}
      </Modal>
    </>
  );
}
