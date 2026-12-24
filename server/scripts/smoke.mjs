// A quick check that the API works from start to finish.
//
//   npm run smoke                                    tests http://localhost:5000
//   npm run smoke -- https://your-api.onrender.com   tests your deployed server
//
// It creates two small test accounts each time it runs (smoke-xxxx@example.com).
const base = (process.argv[2] || process.env.BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API = `${base}/api`;

let passed = 0;
let failed = 0;
const check = (name, ok, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? '✅' : '❌'} ${name}${ok ? '' : `   ${String(detail).slice(0, 200)}`}`);
};

const call = async (method, path, token, body) => {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  return { status: res.status, data };
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const today = day(0);
const run = Math.random().toString(36).slice(2, 8);

console.log(`\nTesting ${API}\n(a free Render server may need up to a minute to wake up)\n`);

// ---------- server and database
let r = await call('GET', '/health');
check('Server is running and connected to the database', r.status === 200 && r.data.database === 'connected', JSON.stringify(r.data));
if (r.status !== 200) {
  console.log('\nThe server did not answer correctly, so the other checks were skipped.');
  process.exit(1);
}

// ---------- accounts
const register = async (name) => {
  const res = await call('POST', '/auth/register', null, { username: name, email: `smoke-${name}-${run}@example.com`, password: 'smoke-pass-1' });
  return { token: res.data.token, user: res.data.user, email: `smoke-${name}-${run}@example.com`, status: res.status };
};
const alice = await register('alice');
const bob = await register('bob');
check('Register two users', alice.status === 201 && bob.status === 201 && /^UH-/.test(alice.user.uid));
r = await call('POST', '/auth/login', null, { email: alice.email, password: 'smoke-pass-1' });
check('Log in', r.status === 200 && !!r.data.token);
r = await call('POST', '/auth/login', null, { email: alice.email, password: 'wrong-password' });
check('A wrong password is refused', r.status === 401);
r = await call('GET', '/auth/me', alice.token);
check('Token identifies the user', r.status === 200 && r.data.user.email === alice.email);
r = await call('GET', '/todos');
check('Private routes need a login', r.status === 401);

// ---------- to-do
r = await call('POST', '/todos', alice.token, { title: 'Smoke to-do', priority: 'high', dueDate: day(1) });
const todo = r.data.todo;
check('Create a to-do', r.status === 201 && todo.title === 'Smoke to-do');
r = await call('PATCH', `/todos/${todo?._id}/toggle`, alice.token);
check('Complete a to-do', r.status === 200 && r.data.todo.status === 'completed');
r = await call('GET', '/todos?status=completed', alice.token);
check('List completed to-dos', r.status === 200 && r.data.todos.length === 1 && r.data.counts.completed === 1);

// ---------- projects, members, tasks
r = await call('POST', '/projects', alice.token, { projectName: 'Smoke project', startDate: day(-1), endDate: day(30) });
const projectId = r.data.project?._id;
check('Create a project (creator becomes owner)', r.status === 201 && r.data.project.members[0].role === 'owner');
r = await call('POST', `/projects/${projectId}/members`, alice.token, { identifier: bob.user.uid });
check('Add a registered user by User ID', r.status === 201 && r.data.members.length === 2);
r = await call('POST', '/tasks', alice.token, { projectId, title: 'Smoke task', assignedTo: bob.user._id, priority: 'medium', dueDate: day(2) });
const task = r.data.task;
check('Create and assign a project task', r.status === 201 && task.assignedTo.username === 'bob');
r = await call('POST', '/tasks', bob.token, { projectId, title: 'Not allowed' });
check('A plain member cannot create tasks', r.status === 403);
r = await call('GET', '/tasks?view=received', bob.token);
check('The assignee sees the task', r.status === 200 && r.data.tasks.length === 1);
r = await call('PATCH', `/tasks/${task?._id}/status`, bob.token, { status: 'completed' });
check('The assignee completes it', r.status === 200 && r.data.task.status === 'completed');
r = await call('GET', `/projects/${projectId}`, alice.token);
check('Project progress is 100%', r.status === 200 && r.data.project.stats.progress === 100);
r = await call('GET', '/team', alice.token);
check('Team lists the teammate', r.status === 200 && r.data.team.some((t) => t.user.username === 'bob'));

// ---------- dashboard, calendar, analytics
r = await call('GET', `/dashboard?today=${today}&tzOffset=0`, alice.token);
check('Dashboard numbers', r.status === 200 && r.data.stats.totalProjects === 1 && r.data.stats.completed === 1, JSON.stringify(r.data.stats));
r = await call('GET', `/calendar?from=${day(-7)}&to=${day(35)}&today=${today}`, alice.token);
check('Calendar events', r.status === 200 && r.data.events.some((e) => e.type === 'project'));
r = await call('GET', `/analytics?today=${today}&tzOffset=0`, alice.token);
check('Analytics', r.status === 200 && r.data.summary.totalTasks === 1 && r.data.weeks.length === 8);

// ---------- messages
r = await call('POST', `/messages/direct/${bob.user._id}`, alice.token, { text: 'Hello Bob' });
check('Send a one-to-one message', r.status === 201 && r.data.message.sender.username === 'alice');
r = await call('GET', `/messages/direct/${alice.user._id}`, bob.token);
check('The other person reads it', r.status === 200 && r.data.messages[0].text === 'Hello Bob');
r = await call('POST', `/messages/project/${projectId}`, bob.token, { text: 'Hello team' });
check('Send a project group message', r.status === 201);
r = await call('GET', '/messages/conversations', alice.token);
check('Conversation list', r.status === 200 && r.data.conversations.length === 2);

// ---------- AI assistant (not used here, only checked)
r = await call('GET', '/ai/status', alice.token);
check(`AI Assistant status (${r.data.configured ? `key set, model ${r.data.model}` : 'no GEMINI_API_KEY yet'})`, r.status === 200 && typeof r.data.configured === 'boolean');

// ---------- settings
r = await call('PUT', '/users/me/profile', alice.token, { fullName: 'Alice Smoke', bio: 'Testing' });
check('Update profile', r.status === 200 && r.data.user.profile.fullName === 'Alice Smoke');
r = await call('PUT', '/users/me/preferences', alice.token, { theme: 'dark' });
check('Save the theme', r.status === 200 && r.data.user.preferences.theme === 'dark');
r = await call('PUT', '/users/me/password', alice.token, { currentPassword: 'nope-nope', newPassword: 'smoke-pass-2' });
check('Wrong current password is refused (400)', r.status === 400);
await wait(1100); // login tokens are dated to the second
r = await call('PUT', '/users/me/password', alice.token, { currentPassword: 'smoke-pass-1', newPassword: 'smoke-pass-2' });
const newToken = r.data.token;
check('Change the password', r.status === 200 && !!newToken);
r = await call('GET', '/auth/me', alice.token);
check('The old login token stops working', r.status === 401);
r = await call('GET', '/auth/me', newToken);
check('The new token works', r.status === 200);

// ---------- clean up what can be removed
r = await call('DELETE', `/todos/${todo?._id}`, newToken);
check('Delete the to-do', r.status === 200);
r = await call('DELETE', `/projects/${projectId}`, newToken);
check('Delete the project (its tasks and messages go with it)', r.status === 200);

console.log(`\n${failed === 0 ? '🎉 All good' : '⚠️  Something needs attention'}: ${passed} passed, ${failed} failed.\n`);
process.exit(failed === 0 ? 0 : 1);
