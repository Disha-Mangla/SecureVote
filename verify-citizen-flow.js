const base = 'http://localhost:3000';
const email = 'citizen-verify-two@example.com';
const password = 'Password123!';

async function request(path, options = {}) {
  const res = await fetch(base + path, options);
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch (err) { data = { raw: text }; }
  return { res, data };
}

(async () => {
  let r = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Verify Citizen Two', email, password })
  });

  if (!r.res.ok && r.data.message !== 'A user with this email already exists') {
    console.error('register failed', r.data);
    process.exit(1);
  }

  let login = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  if (!login.res.ok) {
    console.error('login failed', login.data);
    process.exit(1);
  }

  const token = login.data.token;

  let elections = await request('/api/elections', {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!elections.res.ok) {
    console.error('elections failed', elections.data);
    process.exit(1);
  }

  const election = elections.data.elections[0];
  console.log('electionId', election._id);

  let candidates = await request(`/api/elections/${election._id}/candidates`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  console.log('candidates status', candidates.res.status);
  console.log('candidates payload', JSON.stringify(candidates.data, null, 2));

  const candidateId = candidates.data.candidates[0]._id;

  let vote = await request(`/api/elections/${election._id}/vote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ candidateId })
  });

  console.log('vote status', vote.res.status);
  console.log('vote payload', JSON.stringify(vote.data, null, 2));
})();
