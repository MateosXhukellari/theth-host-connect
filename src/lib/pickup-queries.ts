import { queryOptions } from "@tanstack/react-query";

import { getGuesthouses, getInbox, getPickupRequest } from "./pickup.functions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isRequestId(value: string | undefined): value is string {
  return value !== undefined && UUID.test(value);
}

export const guesthousesQuery = queryOptions({
  queryKey: ["guesthouses"],
  queryFn: () => getGuesthouses(),
  staleTime: 5 * 60_000,
});

export const pickupRequestQuery = (id: string) =>
  queryOptions({
    queryKey: ["pickup-request", id],
    queryFn: () => getPickupRequest({ data: { id } }),
  });

export const inboxQuery = queryOptions({
  queryKey: ["pickup-inbox"],
  queryFn: () => getInbox(),
});
