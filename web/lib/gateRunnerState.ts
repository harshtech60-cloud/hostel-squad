export type GateRunnerMode = "volunteer" | "self_collect";

export interface GateRunnerCandidate {
  id: string;
  firstName: string;
  wing: string;
}

export interface GateRunnerUiState {
  mode: GateRunnerMode;
  volunteerAcceptOpen: boolean;
  volunteerAccepted: boolean;
  pendingVolunteerId: string;
  reassignOpen: boolean;
  reassignAccepted: boolean;
  pendingRepId: string;
  unavailableRunnerId: string | null;
}

export function createInitialGateRunnerUiState(
  collectorId: string,
  candidates: readonly GateRunnerCandidate[],
  initialMode: GateRunnerMode = "self_collect"
): GateRunnerUiState {
  return {
    mode: initialMode,
    volunteerAcceptOpen: false,
    volunteerAccepted: false,
    pendingVolunteerId: collectorId || candidates[0]?.id || "",
    reassignOpen: false,
    reassignAccepted: false,
    pendingRepId: candidates[0]?.id ?? "",
    unavailableRunnerId: null,
  };
}

export function getReplacementCandidates<T extends GateRunnerCandidate>(
  candidates: readonly T[],
  unavailableRunnerId: string | null,
  currentCollectorId?: string
): T[] {
  return candidates.filter(
    (rep) => rep.id !== unavailableRunnerId && rep.id !== currentCollectorId
  );
}

export function openVolunteerSelection(
  state: GateRunnerUiState,
  currentCollectorId: string | undefined,
  candidates: readonly GateRunnerCandidate[]
): GateRunnerUiState {
  if (state.mode === "volunteer") return state;
  return {
    ...state,
    pendingVolunteerId: currentCollectorId || candidates[0]?.id || "",
    volunteerAccepted: false,
    volunteerAcceptOpen: true,
  };
}

export function selectVolunteerCandidate(
  state: GateRunnerUiState,
  nextVolunteerId: string
): GateRunnerUiState {
  return {
    ...state,
    pendingVolunteerId: nextVolunteerId,
    volunteerAccepted: nextVolunteerId === state.pendingVolunteerId ? state.volunteerAccepted : false,
  };
}

export function setVolunteerAcceptance(
  state: GateRunnerUiState,
  accepted: boolean
): GateRunnerUiState {
  return {
    ...state,
    volunteerAccepted: accepted,
  };
}

export function confirmVolunteerRunner(
  state: GateRunnerUiState
): { nextState: GateRunnerUiState; assignedMemberId: string | null } {
  if (!state.volunteerAccepted) {
    return { nextState: state, assignedMemberId: null };
  }
  return {
    nextState: {
      ...state,
      mode: "volunteer",
      volunteerAcceptOpen: false,
      volunteerAccepted: false,
    },
    assignedMemberId: state.pendingVolunteerId || null,
  };
}

export function switchToSelfCollect(state: GateRunnerUiState): GateRunnerUiState {
  return {
    ...state,
    mode: "self_collect",
    volunteerAcceptOpen: false,
    volunteerAccepted: false,
    reassignOpen: false,
    reassignAccepted: false,
  };
}

export function toggleReassignSelection(
  state: GateRunnerUiState,
  replacementCandidates: readonly GateRunnerCandidate[]
): GateRunnerUiState {
  const firstCandidate = replacementCandidates[0]?.id ?? "";
  return {
    ...state,
    pendingRepId: firstCandidate,
    reassignAccepted: false,
    reassignOpen: !state.reassignOpen,
  };
}

export function markRunnerUnavailableState(
  state: GateRunnerUiState,
  currentCollectorId: string | undefined,
  candidates: readonly GateRunnerCandidate[]
): GateRunnerUiState {
  const nextCandidates = candidates.filter((rep) => rep.id !== currentCollectorId);
  return {
    ...state,
    unavailableRunnerId: currentCollectorId ?? null,
    pendingRepId: nextCandidates[0]?.id ?? "",
    reassignAccepted: false,
    reassignOpen: true,
  };
}

export function selectReplacementCandidate(
  state: GateRunnerUiState,
  nextRepId: string
): GateRunnerUiState {
  return {
    ...state,
    pendingRepId: nextRepId,
    reassignAccepted: nextRepId === state.pendingRepId ? state.reassignAccepted : false,
  };
}

export function setReplacementAcceptance(
  state: GateRunnerUiState,
  accepted: boolean
): GateRunnerUiState {
  return {
    ...state,
    reassignAccepted: accepted,
  };
}

export function confirmReassignmentState(
  state: GateRunnerUiState
): { nextState: GateRunnerUiState; reassignedMemberId: string | null } {
  if (!state.reassignAccepted || !state.pendingRepId) {
    return { nextState: state, reassignedMemberId: null };
  }
  return {
    nextState: {
      ...state,
      reassignOpen: false,
      reassignAccepted: false,
      unavailableRunnerId: null,
    },
    reassignedMemberId: state.pendingRepId,
  };
}
