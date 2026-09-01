import type { CharterRequestStatus } from "@prisma/client";

export const requestStatusLabels: Record<CharterRequestStatus, string> = {
  NEW: "New", AWAITING_REVIEW: "Awaiting review", READY_FOR_DISTRIBUTION: "Ready for distribution", DISTRIBUTED: "Distributed", QUOTES_RECEIVED: "Quotes received", CLOSED: "Closed", CANCELLED: "Cancelled",
};

const transitions: Record<CharterRequestStatus, CharterRequestStatus[]> = {
  NEW: ["AWAITING_REVIEW", "CANCELLED"],
  AWAITING_REVIEW: ["READY_FOR_DISTRIBUTION", "CANCELLED"],
  READY_FOR_DISTRIBUTION: ["AWAITING_REVIEW", "DISTRIBUTED", "CANCELLED"],
  DISTRIBUTED: ["QUOTES_RECEIVED", "CLOSED", "CANCELLED"],
  QUOTES_RECEIVED: ["CLOSED", "CANCELLED"],
  CLOSED: [], CANCELLED: [],
};
export function allowedRequestTransitions(status: CharterRequestStatus) { return transitions[status]; }
export function assertRequestTransition(previous: CharterRequestStatus, next: CharterRequestStatus) { if (!transitions[previous].includes(next)) throw new Error(`INVALID_STATUS_TRANSITION:${previous}:${next}`); }
