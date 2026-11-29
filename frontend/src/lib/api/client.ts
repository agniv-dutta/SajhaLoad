/**
 * Typed SajhaLoad API client.
 *
 * Single place for every backend network call. Uses VITE_API_BASE_URL
 * (one configured API base URL) and the FastAPI OpenAPI contract as the
 * source of truth. Never returns mock success from the real client.
 */
import {
  AssistantMessageRequest,
  AssistantMessageResponse,
  AssistantStatus,
  AtlasLocation,
  BackhaulResponse,
  BaselineComparison,
  DemoSummary,
  HealthResponse,
  OptimisationRun,
  OptimisationRunRequest,
  Page,
  SeedRequest,
  SeedResponse,
  Shipment,
  ShipmentCreate,
  ShipmentUpdate,
  Trip,
  TripActionResponse,
  SimulateCancellationResponse,
  Vehicle,
  VehicleCreate,
  VehicleUpdate,
} from '../../types';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

/** Request timeout in ms; surfaced as a distinct error code. */
const REQUEST_TIMEOUT_MS = 30_000;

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
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, { ...options, headers, signal: controller.signal });
  } catch (err: unknown) {
    if (controller.signal.aborted) {
      throw new ApiError('The request timed out. Is the backend running?', 'TIMEOUT', 0, err);
    }
    const message = err instanceof Error ? err.message : 'Network connection to backend failed';
    throw new ApiError(message, 'NETWORK_ERROR', 0, err);
  } finally {
    clearTimeout(timeout);
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  let data: unknown = null;
  if (isJson) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const body = data as { error?: { code?: string; message?: string; details?: unknown } } | null;
    const message =
      body?.error?.message ||
      (typeof body === 'object' && body && 'detail' in body
        ? JSON.stringify((body as { detail: unknown }).detail)
        : null) ||
      response.statusText ||
      'Request failed';
    const code = body?.error?.code || `HTTP_${response.status}`;
    throw new ApiError(message, code, response.status, body?.error?.details ?? data);
  }

  if (data === null) {
    throw new ApiError('Backend returned a non-JSON response', 'INVALID_RESPONSE', response.status);
  }

  return data as T;
}

/** List endpoints return an { items, page } envelope. */
function unwrapList<T>(page: Page<T>): T[] {
  return page.items;
}

export const api = {
  // --- Health ------------------------------------------------------------
  getHealth: () => request<HealthResponse>('/health'),

  // --- Demo & data -------------------------------------------------------
  getDemoSummary: () => request<DemoSummary>('/demo/summary'),

  seedDemoData: (params: SeedRequest) =>
    request<SeedResponse>('/demo/seed', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  // --- Shipments ---------------------------------------------------------
  getShipments: (params?: {
    status?: string;
    commodity?: string;
    requester_type?: string;
    handling_type?: string;
    pickup_area?: string;
    limit?: number;
    offset?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.commodity) query.append('commodity', params.commodity);
    if (params?.requester_type) query.append('requester_type', params.requester_type);
    if (params?.handling_type) query.append('handling_type', params.handling_type);
    if (params?.pickup_area) query.append('pickup_area', params.pickup_area);
    if (params?.limit !== undefined) query.append('limit', String(params.limit));
    if (params?.offset !== undefined) query.append('offset', String(params.offset));
    const qs = query.toString();
    return request<Page<Shipment>>(`/shipments${qs ? `?${qs}` : ''}`).then(unwrapList);
  },

  getShipment: (id: string) => request<Shipment>(`/shipments/${id}`),

  createShipment: (payload: ShipmentCreate) =>
    request<Shipment>('/shipments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateShipment: (id: string, payload: ShipmentUpdate) =>
    request<Shipment>(`/shipments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // --- Vehicles ----------------------------------------------------------
  getVehicles: (params?: {
    status?: string;
    vehicle_type?: string;
    handling_type?: string;
    is_synthetic?: boolean;
    limit?: number;
    offset?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.vehicle_type) query.append('vehicle_type', params.vehicle_type);
    if (params?.handling_type) query.append('handling_type', params.handling_type);
    if (params?.is_synthetic !== undefined) query.append('is_synthetic', String(params.is_synthetic));
    if (params?.limit !== undefined) query.append('limit', String(params.limit));
    if (params?.offset !== undefined) query.append('offset', String(params.offset));
    const qs = query.toString();
    return request<Page<Vehicle>>(`/vehicles${qs ? `?${qs}` : ''}`).then(unwrapList);
  },

  getVehicle: (id: string) => request<Vehicle>(`/vehicles/${id}`),

  createVehicle: (payload: VehicleCreate) =>
    request<Vehicle>('/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateVehicle: (id: string, payload: VehicleUpdate) =>
    request<Vehicle>(`/vehicles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // --- Optimisation ------------------------------------------------------
  runOptimisation: (req: OptimisationRunRequest) =>
    request<OptimisationRun>('/optimisation/run', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  getOptimisationRun: (id: string) => request<OptimisationRun>(`/optimisation/runs/${id}`),

  getOptimisationComparison: (id: string) =>
    request<BaselineComparison>(`/optimisation/runs/${id}/comparison`),

  // --- Trips -------------------------------------------------------------
  getTrips: (params?: { status?: string; limit?: number; offset?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.limit !== undefined) query.append('limit', String(params.limit));
    if (params?.offset !== undefined) query.append('offset', String(params.offset));
    const qs = query.toString();
    return request<Page<Trip>>(`/trips${qs ? `?${qs}` : ''}`).then(unwrapList);
  },

  getTrip: (id: string) => request<Trip>(`/trips/${id}`),

  approveTrip: (id: string) =>
    request<TripActionResponse>(`/trips/${id}/approve`, { method: 'POST' }),

  cancelTrip: (id: string, reason?: string) =>
    request<TripActionResponse>(`/trips/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Cancelled by coordinator' }),
    }),

  simulateTripCancellation: (id: string, reason?: string) =>
    request<SimulateCancellationResponse>(`/trips/${id}/simulate-cancellation`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Simulated breakdown during demo' }),
    }),

  // --- Backhaul ----------------------------------------------------------
  getBackhaulCandidates: (tripId: string) =>
    request<BackhaulResponse>(`/backhaul/candidates/${tripId}`),

  // --- Assistant (Groq is only called by FastAPI, never from the browser) -
  getAssistantStatus: () => request<AssistantStatus>('/assistant/status'),

  sendAssistantMessage: (payload: AssistantMessageRequest) =>
    request<AssistantMessageResponse>('/assistant/message', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

/**
 * Resolve a known atlas location by id so forms can submit explicit
 * coordinates. Returns null for unknown ids - callers must never guess.
 */
export function resolveAtlasLocation(
  locations: AtlasLocation[],
  id: string
): AtlasLocation | null {
  return locations.find((l) => l.id === id) ?? null;
}
