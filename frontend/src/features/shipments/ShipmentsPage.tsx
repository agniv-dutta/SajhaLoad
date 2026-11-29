import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api/client';
import { Shipment, ShipmentStatus } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge, BadgeVariant } from '../../components/ui/Badge';
import { CommodityTag } from '../../components/ui/CommodityTag';
import { EmptyState } from '../../components/ui/EmptyState';
import { CreateShipmentModal } from './CreateShipmentModal';
import { ShipmentDetailDrawer } from './ShipmentDetailDrawer';
import { formatWeight, formatDateTime } from '../../lib/formatters';
import { Package, Plus, Search, RotateCcw } from 'lucide-react';

const getStatusBadgeVariant = (status: ShipmentStatus): BadgeVariant => {
  switch (status) {
    case 'AVAILABLE':
      return 'warning';
    case 'CANCELLED':
    case 'UNASSIGNED':
      return 'danger';
    case 'PROPOSED':
    case 'IN_TRANSIT':
      return 'info';
    default:
      return 'success';
  }
};

export const ShipmentsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [commodityFilter, setCommodityFilter] = useState<string>('ALL');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);

  const isCreateOpen = searchParams.get('action') === 'new';

  const { data: shipments = [], isLoading, refetch } = useQuery({
    queryKey: ['shipments', statusFilter, commodityFilter],
    queryFn: () =>
      api.getShipments({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        commodity: commodityFilter === 'ALL' ? undefined : commodityFilter,
      }),
  });

  const filteredShipments = shipments.filter((s) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      s.reference_code.toLowerCase().includes(term) ||
      s.requester_name.toLowerCase().includes(term) ||
      s.commodity.toLowerCase().includes(term) ||
      s.pickup_name.toLowerCase().includes(term)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div className="crate-tag" style={{ marginBottom: '4px' }}>
            REGIONAL LOAD BOARD
          </div>
          <h1 style={{ fontSize: '1.65rem' }}>Shipment Requests</h1>
          <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Register produce lots, browse village pickups, and inspect consolidation feasibility.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Button
            variant="secondary"
            onClick={() => refetch()}
            leftIcon={<RotateCcw size={14} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            onClick={() => setSearchParams({ action: 'new' })}
            leftIcon={<Plus size={16} />}
          >
            Register Shipment
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--color-ink-muted)' }}
            />
            <input
              type="text"
              placeholder="Search reference, farmer or commodity..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px 8px 32px',
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.85rem',
                backgroundColor: '#FFFFFF',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              STATUS:
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: '6px 10px',
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.82rem',
                backgroundColor: '#FFF',
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="AVAILABLE">Available</option>
              <option value="PROPOSED">Proposed</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="DELIVERED">Delivered</option>
              <option value="UNASSIGNED">Unassigned</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              COMMODITY:
            </span>
            <select
              value={commodityFilter}
              onChange={(e) => setCommodityFilter(e.target.value)}
              style={{
                padding: '6px 10px',
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.82rem',
                backgroundColor: '#FFF',
              }}
            >
              <option value="ALL">All Commodities</option>
              <option value="ONIONS">Onions</option>
              <option value="TOMATOES">Tomatoes</option>
              <option value="POTATOES">Potatoes</option>
              <option value="GRAINS">Grains</option>
              <option value="SPICES">Spices</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Shipments Table & Ledger View */}
      {filteredShipments.length === 0 && !isLoading ? (
        <EmptyState
          icon={<Package size={36} />}
          title="No loads match your current filters"
          description="Try clearing search queries or register a new shipment to expand available freight."
          action={
            <Button variant="primary" onClick={() => setSearchParams({ action: 'new' })}>
              Register New Load
            </Button>
          }
        />
      ) : (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-line)',
            borderRadius: 'var(--radius-sm)',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAF5EA', borderBottom: '1px solid var(--border-line)' }}>
                  <th style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>REFERENCE</th>
                  <th style={{ padding: '10px 14px' }}>PRODUCE</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>WEIGHT</th>
                  <th style={{ padding: '10px 14px' }}>PICKUP POINT</th>
                  <th style={{ padding: '10px 14px' }}>DESTINATION</th>
                  <th style={{ padding: '10px 14px' }}>REQUESTER</th>
                  <th style={{ padding: '10px 14px' }}>STATUS</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {filteredShipments.map((s) => (
                  <tr
                    key={s.id}
                    style={{
                      borderBottom: '1px solid var(--border-line)',
                      cursor: 'pointer',
                      transition: 'background 0.1s ease',
                    }}
                    onClick={() => setSelectedShipment(s)}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FCF8F2')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      {s.reference_code}
                      {s.is_synthetic && (
                        <span style={{ fontSize: '0.65rem', color: 'var(--color-ink-muted)', display: 'block' }}>
                          SYNTHETIC
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <CommodityTag commodity={s.commodity} />
                    </td>
                    <td style={{ padding: '10px 14px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      {formatWeight(s.weight_kg)}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div>{s.pickup_name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(s.earliest_pickup_at)}
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div>{s.delivery_name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(s.latest_delivery_at)}
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div>{s.requester_name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{s.requester_type}</div>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <Badge variant={getStatusBadgeVariant(s.status)}>
                        {s.status}
                      </Badge>
                    </td>
                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedShipment(s);
                        }}
                      >
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Guided Create Modal */}
      <CreateShipmentModal
        isOpen={isCreateOpen}
        onClose={() => setSearchParams({})}
        onSuccess={() => {
          refetch();
          setSearchParams({});
        }}
      />

      {/* Detail Drawer */}
      <ShipmentDetailDrawer
        shipment={selectedShipment}
        onClose={() => setSelectedShipment(null)}
      />
    </div>
  );
};
