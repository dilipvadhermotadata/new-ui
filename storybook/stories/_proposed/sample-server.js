// Sample data that behaves like the server, for every "from the server" example.
//
// Examples must show the real behaviour: type → "Loading…" for a moment → the
// matching results. Never a spinner that never stops or an empty list.
//
//   const searchRequesters = sampleServer(REQUESTERS)
//   await searchRequesters('pri')  // ~600ms later: [{ value, label, avatar }]

export const REQUESTERS = [
  ['priya.sharma', 'Priya Sharma'],
  ['rahul.mehta', 'Rahul Mehta'],
  ['ananya.iyer', 'Ananya Iyer'],
  ['vikram.singh', 'Vikram Singh'],
  ['neha.patel', 'Neha Patel'],
  ['arjun.nair', 'Arjun Nair'],
  ['sneha.reddy', 'Sneha Reddy'],
  ['karan.joshi', 'Karan Joshi'],
  ['meera.das', 'Meera Das'],
  ['rohan.gupta', 'Rohan Gupta'],
  ['isha.kapoor', 'Isha Kapoor'],
  ['aditya.rao', 'Aditya Rao'],
].map(([value, label]) => ({ value, label, avatar: true })) // one line: avatar + name, like the product's requester picker

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Returns async (query) => rows matching the query, after a server-like delay; at most `limit` rows. */
export const sampleServer = (rows, { delay = 600, limit = 8 } = {}) => async (query = '') => {
  await wait(delay)
  const q = String(query).trim().toLowerCase()
  return rows.filter((r) => !q || `${r.label} ${r.description || ''}`.toLowerCase().includes(q)).slice(0, limit)
}

export const searchRequesters = sampleServer(REQUESTERS)
