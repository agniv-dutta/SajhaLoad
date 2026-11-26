export type RequesterType = 'FARMER' | 'TRADER' | 'FPO' | 'AGGREGATOR';
export type Commodity = 'ONIONS' | 'TOMATOES' | 'POTATOES' | 'GRAINS' | 'FERTILISER';
export type HandlingRequirement = 'STANDARD' | 'VENTILATED' | 'MOISTURE_PROTECTED' | 'CRATED';
export type ShipmentStatus = 'AVAILABLE' | 'ASSIGNED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';

export type VehicleType = 'PICKUP' | 'TEMPO' | 'MINI_TRUCK' | 'TRACTOR_TROLLEY';
export type VehicleStatus = 'AVAILABLE' | 'ASSIGNED' | 'UNAVAILABLE';

export type TripStatus = 'PROPOSED' | 'AWAITING_APPROVAL' | 'CONFIRMED' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED';

export interface Location {
  id: string;
  code: string;
  name: string;
  type: 'MANDI' | 'VILLAGE' | 'FARM';
  latitude: number;
  longitude: number;
  region: string;
}

export interface Shipment {
  id: string;
  reference: string;
  requester_name: string;
  requester_type: RequesterType;
  commodity: Commodity;
  weight_kg: number;
  pickup_location_id: string;
  pickup_location?: Location;
  delivery_location_id: string;
  delivery_location?: Location;
  earliest_pickup: string;
  latest_delivery: string;
  handling_requirement: HandlingRequirement;
  max_detour_km?: number | null;
  max_freight_cost_paise?: number | null;
  status: ShipmentStatus;
  assigned_trip_id?: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Vehicle {
  id: string;
  code: string;
  operator_name: string;
  operator_contact: string;
  vehicle_type: VehicleType;
  payload_capacity_kg: number;
  fixed_cost_paise: number;
  per_km_cost_paise: number;
  surcharge_percentage: number;
  supported_handling: HandlingRequirement[];
  current_location_id: string;
  current_location?: Location;
  available_from: string;
  available_until: string;
  is_available: boolean;
  status: VehicleStatus;
  assigned_trip_id?: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at?: string;
}

export interface TripStop {
  id?: string;
  sequence: number;
  location_id: string;
  location_code?: string;
  location_name?: string;
  location?: Location;
  stop_type: 'ORIGIN' | 'PICKUP' | 'DELIVERY';
  shipment_id?: string | null;
  shipment_reference?: string;
  estimated_arrival?: string | null;
  estimated_departure?: string | null;
  load_after_stop_kg: number;
}

export interface TripAllocation {
  shipment_id: string;
  shipment_reference?: string;
  allocated_cost_paise: number;
  weight_kg: number;
  weight_ratio: number;
}

export interface Trip {
  id: string;
  reference: string;
  vehicle_id: string;
  vehicle_code?: string;
  vehicle?: Vehicle;
  status: TripStatus;
  optimisation_run_id?: string | null;
  total_distance_km: number;
  empty_distance_km: number;
  total_duration_minutes: number;
  total_cost_paise: number;
  total_weight_kg: number;
  capacity_utilization_pct: number;
  created_at: string;
  stops: TripStop[];
  allocations: TripAllocation[];
  shipments?: Shipment[];
}

export interface OptimisationRunRequest {
  shipment_scope?: 'AVAILABLE' | 'SELECTED';
  selected_shipment_ids?: string[];
  solver_time_limit_seconds?: number;
  include_baselines?: boolean;
  objective_weights?: {
    distance_weight?: number;
    cost_weight?: number;
    delay_weight?: number;
    empty_km_weight?: number;
  };
}

export interface OptimisationRunResponse {
  id: string;
  run_id: string;
  status: string;
  solver_status: string;
  execution_duration_ms: number;
  total_cost_paise: number;
  total_distance_km: number;
  total_trips_created: number;
  total_shipments_assigned: number;
  total_shipments_unassigned: number;
  average_capacity_utilization_pct: number;
  unassigned_reasons?: Record<string, string>;
  proposed_trips?: Trip[];
  created_at: string;
  baselines?: BaselineComparison;
}

export interface BaselineMetric {
  name: string;
  trips_count: number;
  assigned_shipments: number;
  unassigned_shipments: number;
  total_cost_paise: number;
  total_distance_km: number;
  empty_distance_km: number;
  average_capacity_utilization_pct: number;
  execution_duration_ms?: number;
}

export interface BaselineComparison {
  run_id: string;
  sajhaload: BaselineMetric;
  greedy: BaselineMetric;
  independent: BaselineMetric;
  notes?: string;
}

export interface BackhaulCandidate {
  shipment_id: string;
  shipment_reference: string;
  commodity: Commodity;
  weight_kg: number;
  pickup_location_id: string;
  pickup_location_name?: string;
  delivery_location_id: string;
  delivery_location_name?: string;
  added_distance_km: number;
  added_duration_minutes: number;
  incremental_cost_paise: number;
  compatibility_status: 'COMPATIBLE' | 'NEAR_MATCH' | 'INCOMPATIBLE';
  reasons: string[];
}

export interface AssistantStatus {
  provider: string;
  model: string;
  is_available: boolean;
  groq_configured: boolean;
  mode: 'groq' | 'mock' | 'unavailable';
}

export interface AssistantMessageResponse {
  response: string;
  extracted_fields?: {
    commodity?: string;
    weight_kg?: number;
    pickup_location?: string;
    delivery_location?: string;
    ready_date?: string;
  };
  missing_details?: string[];
  clarification_questions?: string[];
  suggested_actions?: string[];
  is_draft?: boolean;
}

export interface DemoSummary {
  region: string;
  shipment_count: number;
  available_shipment_count: number;
  vehicle_count: number;
  available_vehicle_count: number;
  trip_count: number;
  unassigned_count: number;
  last_run_timestamp?: string | null;
  last_run_seed?: number;
  distance_source: string;
  llm_provider: string;
  backend_status: string;
  planned_freight_cost_paise?: number;
  average_capacity_utilization_pct?: number;
}

export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  database: string;
  timestamp: string;
}

export type DemoRole = 'farmer' | 'transporter' | 'coordinator';
