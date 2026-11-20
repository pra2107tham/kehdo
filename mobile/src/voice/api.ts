// The tap screens read the same state the agent does, so a ticket booked by
// voice is the ticket the ticket screen shows.
const GATEWAY_HTTP = (
  process.env.EXPO_PUBLIC_GATEWAY_URL ?? 'ws://localhost:8000'
).replace(/^ws/, 'http');

export type Ticket = {
  pnr: string;
  train_no: string;
  name: string;
  date: string;
  from_code: string;
  to_code: string;
  travel_class: string;
  status: string;
};

export async function fetchTickets(user = 'demo'): Promise<Ticket[]> {
  const r = await fetch(`${GATEWAY_HTTP}/api/tickets?user=${encodeURIComponent(user)}`);
  if (!r.ok) throw new Error(`tickets: ${r.status}`);
  return (await r.json()).tickets ?? [];
}
