import {
  AssistantMessageResponse,
  AssistantStatus,
  BackhaulCandidate,
  BaselineComparison,
  DemoSummary,
  HealthResponse,
  OptimisationRunRequest,
  OptimisationRunResponse,
  Shipment,
  Trip,
  Vehicle,
} from '../../types';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(message: string, code = 'unknown_error', status = 500, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...options.headers,
  };

  try {
    const response = await fetch(url, { ...options, headers });
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const errorMsg = data?.error?.message || data?.detail || response.statusText || 'Request failed';
      const errorCode = data?.error?.code || `HTTP_${response.status}`;
      const errorDetails = data?.error?.details || data;
      throw new ApiError(errorMsg, errorCode, response.status, errorDetails);
    }

    return data as T;
  } catch (err: unknown) {
    if (err instanceof ApiError) throw err;
    const message = err instanceof Error ? err.message : 'Network connection to backend failed';
    throw new ApiError(message, 'NETWORK_ERROR', 0, err);
  }
}

export const api = {
  // Health
  getHealth: () => request<HealthResponse>('/health'),

  // Demo & Data
  getDemoSummary: () => request<DemoSummary>('/demo/summary'),
  seedDemoData: (params: {
    seed?: number;
    shipment_count?: number;
    vehicle_count?: number;
    location_count?: number;
    unavailable_vehicle_count?: number;
    reset?: boolean;
  }) =>
    request<{ message: string; summary: DemoSummary }>('/demo/seed', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  // Shipments
  getShipments: (params?: { status?: string; commodity?: string; requester_type?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.commodity) query.append('commodity', params.commodity);
    if (params?.requester_type) query.append('requester_type', params.requester_type);
    if (params?.limit) query.append('limit', String(params.limit));
    const qs = query.toString();
    return request<Shipment[]>(`/shipments${qs ? `?${qs}` : ''}`);
  },

  getShipment: (id: string) => request<Shipment>(`/shipments/${id}`),

  createShipment: (payload: {
    reference?: string;
    requester_name: string;
    requester_type: string;
    commodity: string;
    weight_kg: number;
    pickup_location_id: string;
    delivery_location_id: string;
    earliest_pickup: string;
    latest_delivery: string;
    handling_requirement: string;
    max_detour_km?: number | null;
    max_freight_cost_paise?: number | null;
  }) =>
    request<Shipment>('/shipments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateShipment: (id: string, payload: Partial<Shipment>) =>
    request<Shipment>(`/shipments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Vehicles
  getVehicles: (params?: { status?: string; is_available?: boolean; vehicle_type?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.is_available !== undefined) query.append('is_available', String(params.is_available));
    if (params?.vehicle_type) query.append('vehicle_type', params.vehicle_type);
    if (params?.limit) query.append('limit', String(params.limit));
    const qs = query.toString();
    return request<Vehicle[]>(`/vehicles${qs ? `?${qs}` : ''}`);
  },

  getVehicle: (id: string) => request<Vehicle>(`/vehicles/${id}`),

  createVehicle: (payload: Partial<Vehicle>) =>
    request<Vehicle>('/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateVehicle: (id: string, payload: Partial<Vehicle>) =>
    request<Vehicle>(`/vehicles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Optimisation
  runOptimisation: (req: OptimisationRunRequest) =>
    request<OptimisationRunResponse>('/optimisation/run', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  getOptimisationRun: (id: string) => request<OptimisationRunResponse>(`/optimisation/runs/${id}`),

  getOptimisationComparison: (id: string) =>
    request<BaselineComparison>(`/optimisation/runs/${id}/comparison`),

  // Trips
  getTrips: (params?: { status?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.limit) query.append('limit', String(params.limit));
    const qs = query.toString();
    return request<Trip[]>(`/trips${qs ? `?${qs}` : ''}`);
  },

  getTrip: (id: string) => request<Trip>(`/trips/${id}`),

  approveTrip: (id: string) =>
    request<Trip>(`/trips/${id}/approve`, {
      method: 'POST',
    }),

  cancelTrip: (id: string, reason?: string) =>
    request<Trip>(`/trips/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Cancelled by coordinator' }),
    }),

  simulateTripCancellation: (id: string, reason?: string) =>
    request<{ cancelled_trip: Trip; replacement_trips: Trip[]; unassigned_shipments: string[] }>(
      `/trips/${id}/simulate-cancellation`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: reason || 'Simulated breakdown during demo' }),
      }
    ),

  // Backhaul
  getBackhaulCandidates: async (tripId: string) => {
    // Both endpoints are registered in backend; try primary first
    try {
      return await request<BackhaulCandidate[]>(`/backhaul/candidates/${tripId}`);
    } catch {
      return await request<BackhaulCandidate[]>(`/trips/${tripId}/backhaul/candidates`);
    }
  },

  // Assistant
  getAssistantStatus: () => request<AssistantStatus>('/assistant/status'),

  sendAssistantMessage: (message: string, context?: Record<string, unknown>) =>
    request<AssistantMessageResponse>('/assistant/message', {
      method: 'POST',
      body: JSON.stringify({ message, context }),
    }),
};
