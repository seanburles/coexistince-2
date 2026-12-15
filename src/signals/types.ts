// What the world outside is doing, as the work takes it in.
// Every reading keeps where it came from, when it was true, and what kind of truth it is.

/** observed: measured by an instrument. modelled: a forecast model's value for the place.
 *  calculated: worked out from the calendar and the sky. archived: a kept reading, shown
 *  because the live one could not be had. */
export type Status = 'observed' | 'modelled' | 'calculated' | 'archived';

export interface Sample {
  id: string;
  name: string;
  place: string;
  provider: string;
  link: string;
  value: number;
  unit: string;
  /** the value as it is shown */
  text: string;
  status: Status;
  /** the time the value is true for, and the time it was fetched (ISO, UTC) */
  valid: string;
  received: string;
  /** how often a new value is expected, in minutes; 0 where it does not come on a clock */
  every: number;
  /** a few words more: where an earthquake was, which way the tide is going */
  note?: string;
  /** an event's own id, so the same event is never answered twice */
  event?: string;
  /** what led up to it: earlier values, oldest first, each with its time in ms since 1970 */
  trace?: [number, number][];
}

export interface Signals {
  at: string;
  samples: Record<string, Sample>;
}
