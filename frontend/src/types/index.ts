/**
 * API types aligned exactly with the FastAPI OpenAPI document
 * (backend/openapi.json). Regenerate/update this file whenever the
 * backend contract changes - do not guess fields.
 *
 * Units: weight/capacity in kg, distance in km, duration in minutes,
 * money in integer paise (1 INR = 100 paise), timestamps ISO-8601 UTC.
 */

// ---------------------------------------------------------------------------
// Enums (must match backend app/models/enums.py)
// ---------------------------------------------------------------------------

export type RequesterType = 'FARMER' | 'SMALL_BUSINESS' | 'FPO';
export type Commodity = 'ONIONS' | 'TOMATOES' | 'POTATOES' | 'GRAINS' | 'SPICES';
export type HandlingType = 'STANDARD' | 'FRAGILE' | 'PERISHABLE' | 'TEMPERATURE_CONTROLLED';
export type ShipmentStatus =
  | 'DRAFT'
  | 'AVAILABLE'
  | 'PROPOSED'
  | 'ASSIGNED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'UNASSIGNED';

export type VehicleType = 'MINI_TRUCK' | 'PICKUP' | 'TEMPO' | 'TRACTOR_TROLLEY';
export type VehicleStatus = 'AVAILABLE' | 'ASSIGNED' | 'UNAVAILABLE' | 'IN_TRANSIT';

export type TripStatus =
  | 'PROPOSED'
  | 'AWAITING_APPROVAL'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'REQUIRES_REASSIGNMENT';

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

export interface PageMeta {
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

export interface Page<T> {
  items: T[];
  page: PageMeta;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/** UI-only demo atlas location (frontend constant, not served by the API). */
export interface AtlasLocation {
  id: string;
  code: string;
  name: string;
  type: 'MANDI' | 'VILLAGE' | 'FARM';
  latitude: number;
  longitude: number;
  region: string;
}

// ---------------------------------------------------------------------------
// Health (GET /health -> raw dict)
// ---------------------------------------------------------------------------

export interface HealthResponse {
  status: string;
  database: string;
  synthetic_data_only: boolean;
}

// ---------------------------------------------------------------------------
// Demo & data
// ---------------------------------------------------------------------------

export interface SeedRequest {
  reset?: boolean;
  seed?: number;
  shipment_count?: number;
  vehicle_count?: number;
  location_count?: number;
  unavailable_vehicle_count?: number;
}

export interface SeedResponse {
  seeded: boolean;
  seed: number;
  region_label: string;
  counts: Record<string, number>;
  synthetic_data_notice: string;
  message: string;
}

export interface DemoSummary {
  shipments: number;
  vehicles: number;
  trips: number;
  optimisation_runs: number;
  available_shipments: number;
  available_vehicles: number;
  seed: number | null;
  region_label: string;
  is_synthetic: boolean;
  synthetic_data_notice: string;
}

// ---------------------------------------------------------------------------
// Shipment
// ---------------------------------------------------------------------------

export interface Shipment {
  id: string;
  reference_code: string;
  requester_name: string;
  requester_type: RequesterType;
  commodity: Commodity;
  weight_kg: number;
  pickup_name: string;
  pickup_lat: number;
  pickup_lon: number;
  delivery_name: string;
  delivery_lat: number;
  delivery_lon: number;
  earliest_pickup_at: string;
  latest_delivery_at: string;
  handling_type: HandlingType;
  max_detour_km: number | null;
  max_cost_inr: string | null;
  max_cost_paise: number | null;
  notes: string | null;
  status: ShipmentStatus;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
  active_trip_id: string | null;
}

export interface ShipmentCreate {
  requester_name: string;
  requester_type: RequesterType;
  commodity: Commodity;
  weight_kg: number;
  pickup_name: string;
  pickup_lat: number;
  pickup_lon: number;
  delivery_name: string;
  delivery_lat: number;
  delivery_lon: number;
  earliest_pickup_at: string;
  latest_delivery_at: string;
  handling_type?: HandlingType;
  max_detour_km?: number | null;
  max_cost_inr?: string | null;
  notes?: string | null;
  status?: 'DRAFT' | 'AVAILABLE';
  is_synthetic?: boolean;
}

export type ShipmentUpdate = Partial<Omit<ShipmentCreate, 'status' | 'is_synthetic'>> & {
  status?: ShipmentStatus;
};

// ---------------------------------------------------------------------------
// Vehicle
// ---------------------------------------------------------------------------

export interface Vehicle {
  id: string;
  vehicle_code: string;
  operator_name: string;
  vehicle_type: VehicleType;
  capacity_kg: number;
  cost_per_km_inr: string;
  fixed_trip_cost_inr: string;
  cost_per_km_paise: number;
  fixed_trip_cost_paise: number;
  current_lat: number;
  current_lon: number;
  available_from: string;
  available_until: string;
  max_route_km: number;
  supported_handling_types: HandlingType[];
  status: VehicleStatus;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
  active_trip_id: string | null;
}

export interface VehicleCreate {
  operator_name: string;
  vehicle_type: VehicleType;
  capacity_kg: number;
  cost_per_km_inr?: string;
  fixed_trip_cost_inr?: string;
  current_lat: number;
  current_lon: number;
  available_from: string;
  available_until: string;
  max_route_km?: number;
  supported_handling_types?: HandlingType[];
  status?: 'AVAILABLE' | 'UNAVAILABLE';
  is_synthetic?: boolean;
}

export type VehicleUpdate = Partial<Omit<VehicleCreate, 'status' | 'is_synthetic'>> & {
  status?: VehicleStatus;
};

// ---------------------------------------------------------------------------
// Trips, stops and cost allocation
// ---------------------------------------------------------------------------

export interface TripStop {
  seq: number;
  kind: 'START' | 'PICKUP' | 'DELIVERY' | 'END' | string;
  location: string;
  lat: number;
  lon: number;
  shipment_id: string | null;
  shipment_reference: string | null;
  eta: string | null;
}

export interface TripAllocation {
  shipment_id: string;
  shipment_reference: string;
  shipment_weight_kg: number;
  allocated_cost_paise: number;
  allocated_cost_inr: string;
  allocation_share: number;
  explanation: string;
}

export interface CancellationAuditEntry {
  at: string;
  action: string;
  actor: string;
  reason: string | null;
}

export interface Trip {
  id: string;
  trip_code: string;
  vehicle_id: string;
  vehicle_code: string | null;
  optimisation_run_id: string | null;
  status: TripStatus | string;
  requires_human_approval: boolean;
  total_load_kg: number;
  capacity_utilisation_pct: number;
  total_distance_km: number;
  estimated_duration_minutes: number;
  estimated_total_cost_paise: number;
  estimated_total_cost_inr: string;
  shipment_ids: string[];
  ordered_stops: Record<string, unknown>[];
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
  stops: TripStop[];
  allocations: TripAllocation[];
}

export interface TripActionResponse {
  trip: Trip;
  message: string;
  audit: CancellationAuditEntry[];
}

// ---------------------------------------------------------------------------
// Optimisation
// ---------------------------------------------------------------------------

export interface ObjectiveWeights {
  transport_cost?: number;
  empty_km?: number;
  delivery_delay?: number;
  unserved_shipments?: number;
}

export interface OptimisationRunRequest {
  shipment_scope?: 'AVAILABLE' | 'SELECTED';
  selected_shipment_ids?: string[] | null;
  objective_weights?: ObjectiveWeights;
  solver_time_limit_seconds?: number;
  include_baselines?: boolean;
  scenario_seed?: number | null;
}

export interface OptimisationMetrics {
  total_cost_paise: number;
  total_cost_inr: string;
  cost_per_kg_paise: number | null;
  total_route_km: number;
  empty_km: number;
  vehicle_utilisation_pct: number;
  fulfilment_rate_pct: number;
  trip_count: number;
  avg_delivery_delay_minutes: number;
  unassigned_count: number;
  total_shipments: number;
}

export interface UnassignedItem {
  shipment_id: string;
  shipment_reference: string;
  reasons: string[];
}

export interface TripSummary {
  id: string;
  trip_code: string;
  vehicle_id: string;
  vehicle_code: string;
  status: string;
  total_load_kg: number;
  capacity_utilisation_pct: number;
  total_distance_km: number;
  estimated_duration_minutes: number;
  estimated_total_cost_paise: number;
  estimated_total_cost_inr: string;
  shipment_count: number;
  requires_human_approval: boolean;
  is_synthetic: boolean;
}

export interface AssignmentResult {
  trip: TripSummary;
  stops: TripStop[];
  allocations: TripAllocation[];
}

export interface OptimisationRun {
  id: string;
  run_code: string;
  status: string;
  shipment_scope: string;
  objective_weights: Record<string, number>;
  solver_config: Record<string, unknown>;
  distance_source: string;
  solver_status: string | null;
  execution_time_ms: number | null;
  metrics: OptimisationMetrics;
  unassigned: UnassignedItem[];
  input_shipment_ids: string[];
  input_vehicle_ids: string[];
  cost_assumptions: Record<string, unknown>;
  baselines?: Record<string, unknown>;
  is_synthetic: boolean;
  created_at: string;
  assignments: AssignmentResult[];
}

export interface BaselineMethodResult {
  method: string;
  label: string;
  metrics: OptimisationMetrics;
  raw: Record<string, unknown>;
}

export interface BaselineComparison {
  run_id: string;
  run_code: string;
  methods: BaselineMethodResult[];
  improvement_vs_baselines: Record<string, Record<string, number | null>>;
  metric_definitions: Record<string, string>;
  disclaimer: string;
}

// ---------------------------------------------------------------------------
// Backhaul
// ---------------------------------------------------------------------------

export interface BackhaulCandidate {
  shipment_id: string;
  shipment_reference: string;
  commodity: Commodity | string;
  weight_kg: number;
  pickup_name: string;
  delivery_name: string;
  added_distance_km: number;
  estimated_added_minutes: number;
  capacity_after_kg: number;
  capacity_utilisation_after_pct: number;
  estimated_incremental_cost_paise: number;
  estimated_incremental_cost_inr: string;
  is_compatible: boolean;
  failed_constraints: string[];
  reason: string;
  score: number;
}

export interface BackhaulResponse {
  trip_id: string;
  trip_code: string;
  vehicle_id: string;
  destination_name: string;
  remaining_capacity_kg: number;
  distance_source: string;
  candidates: BackhaulCandidate[];
  disclaimer: string;
}

export interface SimulateCancellationResponse {
  cancelled_trip_id: string;
  cancelled_trip_code: string;
  unavailable_vehicle_id: string;
  affected_shipment_ids: string[];
  alternative_proposals: Trip[];
  unassigned: UnassignedItem[];
  requires_approval: boolean;
  message: string;
}

// ---------------------------------------------------------------------------
// Assistant (Groq is only ever called server-side)
// ---------------------------------------------------------------------------

export interface AssistantStatus {
  provider: string;
  model: string | null;
  configured: boolean;
  healthy: boolean | null;
  detail: string;
  fallback: string;
}

export interface AssistantMessageRequest {
  message: string;
  session_id?: string | null;
  language?: string;
  allow_side_effects?: boolean;
}

export interface ToolCallResult {
  tool_name: string;
  arguments: Record<string, unknown>;
  status: string;
  result: unknown;
  error: string | null;
  audit_id: string | null;
}

export interface AssistantMessageResponse {
  reply: string;
  provider: string;
  model: string | null;
  tool_calls: ToolCallResult[];
  needs_clarification: boolean;
  extracted_fields: Record<string, unknown>;
  missing_fields: string[];
  language: string;
  disclaimers: string[];
}

export type DemoRole = 'farmer' | 'transporter' | 'coordinator';
