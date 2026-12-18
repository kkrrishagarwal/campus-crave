import { calculateDistanceKm } from "@/lib/geo/distance";
import { buildSimulatedRoadGridRoute } from "@/lib/geo/routing";
import type {
  DeliverySimulationState,
  OrderStatus,
  RouteCoordinate,
  RoutePlan,
  SimulatedDriverProfile,
  SimulationSpeedMode,
  StageRecord,
} from "@/types";

export interface StageDefinition {
  status: Exclude<OrderStatus, "CANCELLED">;
  label: string;
  description: string;
  acceleratedMs: number;
  normalMs: number;
}

export const DELIVERY_STAGE_DEFINITIONS: StageDefinition[] = [
  {
    status: "PLACED",
    label: "Order Placed",
    description: "Your order has been received by the platform.",
    acceleratedMs: 4000,
    normalMs: 60000,
  },
  {
    status: "ACCEPTED",
    label: "Restaurant Accepted",
    description: "The campus kitchen confirmed your order.",
    acceleratedMs: 5000,
    normalMs: 90000,
  },
  {
    status: "PREPARING",
    label: "Food Preparation",
    description: "Your dishes are being freshly prepared.",
    acceleratedMs: 12000,
    normalMs: 480000,
  },
  {
    status: "PARTNER_ASSIGNED",
    label: "Delivery Partner Assigned",
    description: "A simulated delivery partner has accepted the pickup.",
    acceleratedMs: 5000,
    normalMs: 90000,
  },
  {
    status: "TRAVELLING_TO_RESTAURANT",
    label: "Partner Travelling to Restaurant",
    description: "Simulated rider is heading to the kitchen for pickup.",
    acceleratedMs: 12000,
    normalMs: 240000,
  },
  {
    status: "PICKED_UP",
    label: "Food Picked Up",
    description: "Order collected from the restaurant counter.",
    acceleratedMs: 4000,
    normalMs: 60000,
  },
  {
    status: "TRAVELLING_TO_CUSTOMER",
    label: "Partner Travelling to Customer",
    description: "Simulated rider is following the road route to your address.",
    acceleratedMs: 22000,
    normalMs: 480000,
  },
  {
    status: "ARRIVED",
    label: "Arrived at Delivery Location",
    description: "Simulated rider has reached your hostel/delivery gate.",
    acceleratedMs: 6000,
    normalMs: 90000,
  },
  {
    status: "DELIVERED",
    label: "Delivered",
    description: "Order delivered. Enjoy your meal!",
    acceleratedMs: 0,
    normalMs: 0,
  },
];

const FICTIONAL_DRIVERS: Omit<SimulatedDriverProfile, "id" | "assignmentStatus" | "isSimulated">[] = [
  {
    name: "Rohan Verma (Simulated)",
    avatarInitials: "RV",
    vehicleType: "Electric Scooter",
    registrationNumber: "KA-01-DEMO-4042 (Fictional)",
    simulatedPhone: "+91 90000 10042 (Simulated)",
  },
  {
    name: "Karthik Nair (Simulated)",
    avatarInitials: "KN",
    vehicleType: "Campus E-Bike",
    registrationNumber: "KA-05-DEMO-2088 (Fictional)",
    simulatedPhone: "+91 90000 20088 (Simulated)",
  },
  {
    name: "Vikram Yadav (Simulated)",
    avatarInitials: "VY",
    vehicleType: "Motorbike",
    registrationNumber: "MH-02-DEMO-7719 (Fictional)",
    simulatedPhone: "+91 90000 37719 (Simulated)",
  },
];

export function generateSimulatedDriver(orderId: string): SimulatedDriverProfile {
  let hash = 0;
  for (let i = 0; i < orderId.length; i += 1) {
    hash = (hash * 31 + orderId.charCodeAt(i)) >>> 0;
  }
  const base = FICTIONAL_DRIVERS[hash % FICTIONAL_DRIVERS.length];
  return {
    id: `sim-driver-${orderId}`,
    ...base,
    assignmentStatus: "Assigned (Simulated)",
    isSimulated: true,
  };
}

export function buildStageTimeline(
  startedAtMs: number,
  mode: SimulationSpeedMode
): StageRecord[] {
  let cursor = startedAtMs;
  return DELIVERY_STAGE_DEFINITIONS.map((def) => {
    const durationMs =
      mode === "accelerated" ? def.acceleratedMs : def.normalMs;
    const start = cursor;
    const end = cursor + durationMs;
    cursor = end;
    return {
      status: def.status,
      label: def.label,
      description: def.description,
      startedAt: new Date(start).toISOString(),
      endedAt: new Date(end).toISOString(),
      durationMs,
    };
  });
}

export function createDeliverySimulation(params: {
  orderId: string;
  restaurantCoords?: RouteCoordinate;
  customerCoords?: RouteCoordinate;
  route?: RoutePlan;
  mode?: SimulationSpeedMode;
  nowMs?: number;
}): DeliverySimulationState {
  const nowMs = params.nowMs ?? Date.now();
  const mode = params.mode ?? "accelerated";
  const restaurantCoords = params.restaurantCoords ?? {
    lat: 12.9412,
    lng: 77.6198,
  };
  const customerCoords = params.customerCoords ?? {
    lat: 12.9352,
    lng: 77.6245,
  };

  const route =
    params.route ??
    buildSimulatedRoadGridRoute(
      restaurantCoords,
      customerCoords,
      "Initialized with simulated road-grid route"
    );

  return {
    mode,
    playback: "running",
    startedAtMs: nowMs,
    pausedAtMs: null,
    accumulatedPausedMs: 0,
    stages: buildStageTimeline(nowMs, mode),
    driver: generateSimulatedDriver(params.orderId),
    route,
    restaurantCoords,
    customerCoords,
  };
}

function interpolateAlongPolyline(
  points: RouteCoordinate[],
  progress: number
): { coord: RouteCoordinate; bearingDeg: number } {
  if (points.length === 0) {
    return { coord: { lat: 12.9352, lng: 77.6245 }, bearingDeg: 0 };
  }
  if (points.length === 1) {
    return { coord: points[0], bearingDeg: 0 };
  }

  const clamped = Math.max(0, Math.min(1, progress));
  const segLengths: number[] = [];
  let totalLen = 0;

  for (let i = 0; i < points.length - 1; i += 1) {
    const len = calculateDistanceKm(
      points[i].lat,
      points[i].lng,
      points[i + 1].lat,
      points[i + 1].lng
    );
    const safeLen = Math.max(len, 0.001);
    segLengths.push(safeLen);
    totalLen += safeLen;
  }

  let targetDist = clamped * totalLen;
  for (let i = 0; i < segLengths.length; i += 1) {
    const segLen = segLengths[i];
    if (targetDist <= segLen || i === segLengths.length - 1) {
      const t = Math.max(0, Math.min(1, targetDist / segLen));
      const p1 = points[i];
      const p2 = points[i + 1];
      const lat = p1.lat + (p2.lat - p1.lat) * t;
      const lng = p1.lng + (p2.lng - p1.lng) * t;
      const bearingDeg =
        (Math.atan2(p2.lng - p1.lng, p2.lat - p1.lat) * 180) / Math.PI;
      return { coord: { lat, lng }, bearingDeg };
    }
    targetDist -= segLen;
  }

  return { coord: points[points.length - 1], bearingDeg: 0 };
}

export interface SimulationSnapshot {
  currentStatus: OrderStatus;
  currentStageIndex: number;
  stages: Array<
    StageRecord & { state: "completed" | "active" | "upcoming" }
  >;
  riderCoords: RouteCoordinate;
  bearingDeg: number;
  remainingDistanceKm: number;
  etaSeconds: number;
  progressPercent: number;
  isCompleted: boolean;
  driverAssigned: boolean;
}

export function computeSimulationSnapshot(
  sim: DeliverySimulationState,
  nowMs: number = Date.now()
): SimulationSnapshot {
  if (sim.playback === "cancelled") {
    return {
      currentStatus: "CANCELLED",
      currentStageIndex: -1,
      stages: sim.stages.map((s) => ({ ...s, state: "upcoming" as const })),
      riderCoords: sim.restaurantCoords,
      bearingDeg: 0,
      remainingDistanceKm: 0,
      etaSeconds: 0,
      progressPercent: 0,
      isCompleted: false,
      driverAssigned: false,
    };
  }

  const effectiveNow = sim.pausedAtMs ?? nowMs;
  const elapsedMs = Math.max(
    0,
    effectiveNow - sim.startedAtMs - sim.accumulatedPausedMs
  );

  const totalDurationMs = sim.stages.reduce((sum, s) => sum + s.durationMs, 0);
  let cumulative = 0;
  let currentStageIndex = sim.stages.length - 1;
  let stageElapsedMs = 0;

  for (let i = 0; i < sim.stages.length; i += 1) {
    const dur = sim.stages[i].durationMs;
    if (elapsedMs < cumulative + dur || i === sim.stages.length - 1) {
      currentStageIndex = i;
      stageElapsedMs = Math.max(0, elapsedMs - cumulative);
      break;
    }
    cumulative += dur;
  }

  const currentStage = sim.stages[currentStageIndex];
  const currentStatus = currentStage.status;
  const isCompleted = currentStatus === "DELIVERED";

  const stages = sim.stages.map((s, idx) => ({
    ...s,
    state:
      isCompleted || idx < currentStageIndex
        ? ("completed" as const)
        : idx === currentStageIndex
        ? ("active" as const)
        : ("upcoming" as const),
  }));

  // Compute rider position and bearing
  const stagingOrigin: RouteCoordinate = {
    lat: sim.restaurantCoords.lat + 0.004,
    lng: sim.restaurantCoords.lng - 0.004,
  };

  let riderCoords = sim.restaurantCoords;
  let bearingDeg = 0;
  let remainingDistanceKm = sim.route.distanceKm;

  if (currentStatus === "TRAVELLING_TO_RESTAURANT") {
    const t =
      currentStage.durationMs > 0
        ? stageElapsedMs / currentStage.durationMs
        : 1;
    const interp = interpolateAlongPolyline(
      [stagingOrigin, sim.restaurantCoords],
      t
    );
    riderCoords = interp.coord;
    bearingDeg = interp.bearingDeg;
    remainingDistanceKm = sim.route.distanceKm;
  } else if (currentStatus === "PICKED_UP") {
    riderCoords = sim.restaurantCoords;
    remainingDistanceKm = sim.route.distanceKm;
  } else if (currentStatus === "TRAVELLING_TO_CUSTOMER") {
    const t =
      currentStage.durationMs > 0
        ? stageElapsedMs / currentStage.durationMs
        : 1;
    const interp = interpolateAlongPolyline(sim.route.points, t);
    riderCoords = interp.coord;
    bearingDeg = interp.bearingDeg;
    remainingDistanceKm =
      Math.round(sim.route.distanceKm * Math.max(0, 1 - t) * 10) / 10;
  } else if (currentStatus === "ARRIVED" || currentStatus === "DELIVERED") {
    riderCoords = sim.customerCoords;
    remainingDistanceKm = 0;
  }

  const remainingMs = Math.max(0, totalDurationMs - elapsedMs);
  const etaSeconds = isCompleted ? 0 : Math.ceil(remainingMs / 1000);
  const progressPercent =
    totalDurationMs > 0
      ? Math.min(100, Math.round((elapsedMs / totalDurationMs) * 100))
      : 100;

  return {
    currentStatus,
    currentStageIndex,
    stages,
    riderCoords,
    bearingDeg,
    remainingDistanceKm,
    etaSeconds,
    progressPercent,
    isCompleted,
    driverAssigned: currentStageIndex >= 3,
  };
}

export function pauseSimulation(
  sim: DeliverySimulationState,
  nowMs: number = Date.now()
): DeliverySimulationState {
  if (sim.playback !== "running") return sim;
  return {
    ...sim,
    playback: "paused",
    pausedAtMs: nowMs,
  };
}

export function resumeSimulation(
  sim: DeliverySimulationState,
  nowMs: number = Date.now()
): DeliverySimulationState {
  if (sim.playback !== "paused" || sim.pausedAtMs === null) return sim;
  const pausedDelta = Math.max(0, nowMs - sim.pausedAtMs);
  return {
    ...sim,
    playback: "running",
    pausedAtMs: null,
    accumulatedPausedMs: sim.accumulatedPausedMs + pausedDelta,
  };
}

export function restartSimulation(
  sim: DeliverySimulationState,
  nowMs: number = Date.now()
): DeliverySimulationState {
  return {
    ...sim,
    playback: "running",
    startedAtMs: nowMs,
    pausedAtMs: null,
    accumulatedPausedMs: 0,
    stages: buildStageTimeline(nowMs, sim.mode),
  };
}

export function changeSimulationSpeed(
  sim: DeliverySimulationState,
  newMode: SimulationSpeedMode,
  nowMs: number = Date.now()
): DeliverySimulationState {
  if (sim.mode === newMode) return sim;
  const oldTotal = sim.stages.reduce((sum, s) => sum + s.durationMs, 0);
  const effectiveNow = sim.pausedAtMs ?? nowMs;
  const oldElapsed = Math.max(
    0,
    effectiveNow - sim.startedAtMs - sim.accumulatedPausedMs
  );
  const ratio = oldTotal > 0 ? Math.min(1, oldElapsed / oldTotal) : 0;

  const newStages = buildStageTimeline(nowMs, newMode);
  const newTotal = newStages.reduce((sum, s) => sum + s.durationMs, 0);
  const newElapsed = Math.round(ratio * newTotal);

  return {
    ...sim,
    mode: newMode,
    startedAtMs: effectiveNow - newElapsed,
    accumulatedPausedMs: 0,
    stages: buildStageTimeline(effectiveNow - newElapsed, newMode),
  };
}
