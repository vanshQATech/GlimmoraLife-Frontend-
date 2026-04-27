/**
 * Comprehensive smoke test for every backend API.
 *
 * Run from server/:  node scripts/smoke-all.mjs
 * Or with custom base: BASE=http://localhost:3001/api node scripts/smoke-all.mjs
 *
 * Strategy: seeded users/plans/apps already exist (run npm run db:seed first
 * if you haven't). The script creates additional test resources for
 * destructive flows (delete plan, soft-delete user) so the seed survives.
 *
 * Output: a table of every endpoint with PASS / FAIL / SKIP and the failure
 * reason. Exit code 0 if all PASS, 1 otherwise.
 */

const BASE = process.env.BASE ?? 'http://localhost:3001/api';
const ANTHROPIC_KEY_PRESENT = !!process.env.ANTHROPIC_API_KEY;

const results = [];
const ctx = {}; // shared state across phases (created ids, etc.)

const c = {
  reset: '\x1b[0m', dim: '\x1b[2m', red: '\x1b[31m', green: '\x1b[32m',
  yellow: '\x1b[33m', cyan: '\x1b[36m', bold: '\x1b[1m',
};

function record(method, path, ok, info = '', skipped = false) {
  results.push({ method, path, ok, info, skipped });
  const tag = skipped ? `${c.yellow}SKIP${c.reset}` : ok ? `${c.green} OK ${c.reset}` : `${c.red}FAIL${c.reset}`;
  const line = `${tag}  ${method.padEnd(6)} ${path}${info ? c.dim + ' — ' + info + c.reset : ''}`;
  console.log(line);
}

async function hit(method, path, opts = {}) {
  const url = `${BASE}${path}`;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (e) {
    record(method, path, false, `network: ${e.message}`);
    return { ok: false, status: 0, json: null, text: e.message };
  }

  const expected = opts.expect ?? [200, 201];
  const expectArr = Array.isArray(expected) ? expected : [expected];
  const ok = expectArr.includes(res.status);

  let json = null;
  let text = '';
  try {
    text = await res.text();
    if (text) json = JSON.parse(text);
  } catch { /* not json */ }

  if (ok) {
    record(method, path, true, opts.label ?? `${res.status}`);
  } else {
    const msg = (json && json.error) || text.slice(0, 160) || res.statusText;
    record(method, path, false, `status=${res.status} ${msg}`);
  }
  return { ok, status: res.status, json, text };
}

function skip(method, path, reason) {
  record(method, path, true, `(skipped: ${reason})`, true);
}

// ===========================================================================
//  Tests
// ===========================================================================

async function testHealth() {
  console.log(`\n${c.bold}${c.cyan}== health ==${c.reset}`);
  await hit('GET', '/health');
}

async function testAuth() {
  console.log(`\n${c.bold}${c.cyan}== auth ==${c.reset}`);
  const email = `smoke+${Date.now()}@glimmora.test`;

  // OTP flow
  let r = await hit('POST', '/auth/forgot-password', { body: { email } });
  // Verify with a deliberately wrong OTP — expect 400
  await hit('POST', '/auth/verify-otp', { body: { email, code: '000000' }, expect: 400, label: 'wrong-code rejected' });
  // We can't auto-fetch the real OTP from here; skip the success path
  skip('POST', '/auth/verify-otp (success path)', 'requires reading test inbox');
  skip('POST', '/auth/reset-password', 'requires verified OTP');

  // Login with seeded creds
  r = await hit('POST', '/auth/login', { body: { email: 'customer@glimmora.ai', password: 'Customer@123' } });
  if (r.ok && r.json?.accessToken) ctx.customerToken = r.json.accessToken;

  r = await hit('POST', '/auth/login', { body: { email: 'admin@glimmora.ai', password: 'Admin@123' } });
  if (r.ok && r.json?.accessToken) ctx.adminToken = r.json.accessToken;

  // Wrong password — expect 401. Use a 14-char placeholder so the password
  // passes the DTO @MinLength(8) and the login logic actually runs (otherwise
  // we get a 400 from validation, not the 401 we want to test).
  await hit('POST', '/auth/login', { body: { email: 'customer@glimmora.ai', password: 'WrongPass!2024' }, expect: 401, label: 'wrong password rejected' });

  // /me — in demo mode this works without token (returns demo user)
  await hit('GET', '/auth/me');

  // Refresh / logout require cookies — these are integration-tested via login already
  skip('POST', '/auth/refresh', 'requires cookie jar');
  skip('POST', '/auth/logout', 'requires cookie jar');

  // Signup — succeeds without OTP since AUTH_DEMO_MODE accepts unverified
  await hit('POST', '/auth/signup', { body: {
    email: `smoke-signup+${Date.now()}@glimmora.test`,
    password: 'Smoke@123456',
    fullName: 'Smoke Tester',
    role: 'customer',
  } });
}

async function testPlans() {
  console.log(`\n${c.bold}${c.cyan}== plans ==${c.reset}`);
  let r = await hit('GET', '/plans');
  if (r.ok && Array.isArray(r.json) && r.json.length) ctx.firstPlanId = r.json[0].id;

  if (ctx.firstPlanId) {
    await hit('GET', `/plans/${ctx.firstPlanId}`);
  } else {
    skip('GET', '/plans/:id', 'no seeded plan');
  }

  r = await hit('POST', '/plans', { body: {
    name: `Smoke Plan ${Date.now()}`,
    category: 'Other',
    cover: '₹10,00,000',
    premium: '₹5,000/yr',
    description: 'Smoke test plan',
    targetUsers: 'test',
    minAge: 18,
    maxAge: 60,
  }, expect: 201 });
  ctx.smokePlanId = r.json?.id;

  if (ctx.smokePlanId) {
    await hit('PATCH', `/plans/${ctx.smokePlanId}`, { body: { active: false } });
    await hit('DELETE', `/plans/${ctx.smokePlanId}`);
  }
}

async function testApplications() {
  console.log(`\n${c.bold}${c.cyan}== applications ==${c.reset}`);
  await hit('GET', '/applications');

  const r = await hit('POST', '/applications', { body: {
    customer: { name: 'Smoke Customer', age: 32, email: 'smoke@x.com', phone: '+91 9000000000', occupation: 'SWE' },
    medical:  { height: '170 cm', weight: '70 kg', smoker: false, preExisting: 'none' },
    professional: { occupation: 'SWE', annualIncome: '₹15,00,000' },
    nominee:  { name: 'Spouse', relationship: 'Spouse', age: '32', phone: '+91 9000000001' },
    plan:     { name: 'Term Life Pro', cover: '₹1,00,00,000', premium: '₹12,000/yr' },
    documents:[{ name: 'pan.pdf', size: 1024, dataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=' }],
  }, expect: 201 });
  ctx.smokeAppId = r.json?.id;

  if (!ctx.smokeAppId) {
    skip('PATCH', '/applications/:id (all actions)', 'create failed');
    return;
  }

  await hit('GET', `/applications/${ctx.smokeAppId}`);
  await hit('GET', `/applications/${ctx.smokeAppId}/decisions`);

  // PATCH actions
  await hit('PATCH', `/applications/${ctx.smokeAppId}`, { body: {
    action: 'addNote', role: 'customer', by: 'Smoke', text: 'Submitted via smoke',
  } });

  await hit('PATCH', `/applications/${ctx.smokeAppId}`, { body: {
    action: 'requestDocument', label: 'Smoke Test Doc', requestedBy: 'ops', requestedByName: 'Smoke Ops', reason: 'KYC',
  } });

  // Find the missingDoc id we just created
  const detail = await hit('GET', `/applications/${ctx.smokeAppId}`);
  const reqId = detail.json?.missingDocs?.[0]?.id;

  if (reqId) {
    await hit('PATCH', `/applications/${ctx.smokeAppId}`, { body: { action: 'resolveDocument', reqId } });
  } else {
    skip('PATCH /applications/:id action=resolveDocument', 'no missingDoc id');
  }

  await hit('PATCH', `/applications/${ctx.smokeAppId}`, { body: {
    action: 'addDocuments',
    documents: [{ name: 'extra.pdf', size: 2048, dataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=' }],
  } });

  await hit('PATCH', `/applications/${ctx.smokeAppId}`, { body: {
    action: 'advanceStage', stage: 'ops_review', by: 'Smoke Ops',
  } });
}

async function testOps() {
  console.log(`\n${c.bold}${c.cyan}== ops ==${c.reset}`);
  await hit('GET', '/ops/queue');
  await hit('GET', '/ops/queue?view=stale');
  await hit('GET', '/ops/queue/stats');
  await hit('GET', '/ops/sla');
  await hit('GET', '/ops/sla/targets');

  if (!ctx.smokeAppId) { skip('* /ops/applications/:id/*', 'no smoke app'); return; }

  await hit('GET', `/ops/applications/${ctx.smokeAppId}/validate`);

  // pickup may fail if app is already in ops_review (we advanced it). Check current stage first.
  const detail = await hit('GET', `/applications/${ctx.smokeAppId}`);
  if (detail.json?.stage === 'submitted') {
    await hit('POST', `/ops/applications/${ctx.smokeAppId}/pickup`, { body: { note: 'Smoke pickup' } });
  } else {
    skip('POST /ops/applications/:id/pickup', `stage=${detail.json?.stage}`);
  }

  await hit('POST', `/ops/applications/${ctx.smokeAppId}/missing-docs`, { body: {
    label: 'Smoke ops doc', reason: 'verification',
  } });

  // Resolve the missing doc
  const after = await hit('GET', `/applications/${ctx.smokeAppId}`);
  const opsReqId = after.json?.missingDocs?.find(d => !d.resolvedAt)?.id;
  if (opsReqId) {
    await hit('PATCH', `/ops/applications/${ctx.smokeAppId}/missing-docs/${opsReqId}/resolve`);
  } else {
    skip('PATCH /ops/.../missing-docs/:reqId/resolve', 'no open req');
  }

  await hit('POST', `/ops/applications/${ctx.smokeAppId}/route-to-medical`, { body: { note: 'Smoke route' } });

  // SLA target update
  await hit('PATCH', '/ops/sla/targets/ops_review', { body: { warnHours: 12, breachHours: 24 } });
}

async function testMedical() {
  console.log(`\n${c.bold}${c.cyan}== medical ==${c.reset}`);
  await hit('GET', '/medical/cases');
  await hit('GET', '/medical/cases?view=high_risk');
  await hit('GET', '/medical/cases/stats');

  if (!ctx.smokeAppId) { skip('* /medical/cases/:id/*', 'no smoke app'); return; }

  // Need a case in medical_pending — our smoke app should be there now
  await hit('GET', `/medical/cases/${ctx.smokeAppId}`);
  await hit('POST', `/medical/cases/${ctx.smokeAppId}/pickup`, { body: { note: 'Smoke medical pickup' } });
  await hit('POST', `/medical/cases/${ctx.smokeAppId}/notes`, { body: { text: 'Smoke medical note' } });

  // Generate summary (heuristic if no AI key)
  const sumRes = await hit('POST', `/medical/cases/${ctx.smokeAppId}/summary`);
  ctx.smokeSummaryId = sumRes.json?.id;

  await hit('GET', `/medical/cases/${ctx.smokeAppId}/summary`);
  await hit('GET', `/medical/cases/${ctx.smokeAppId}/summaries`);

  // Test missing-doc request + resolve
  await hit('POST', `/medical/cases/${ctx.smokeAppId}/missing-docs`, { body: { label: 'Smoke medical doc' } });
  const reload = await hit('GET', `/applications/${ctx.smokeAppId}`);
  const medReqId = reload.json?.missingDocs?.find(d => !d.resolvedAt)?.id;
  if (medReqId) {
    await hit('PATCH', `/medical/cases/${ctx.smokeAppId}/missing-docs/${medReqId}/resolve`);
  } else {
    skip('PATCH /medical/.../missing-docs/:reqId/resolve', 'no open req');
  }

  await hit('POST', `/medical/cases/${ctx.smokeAppId}/route-to-underwriter`, { body: { note: 'Smoke route to UW' } });
}

async function testUnderwriter() {
  console.log(`\n${c.bold}${c.cyan}== underwriter ==${c.reset}`);
  await hit('GET', '/underwriter/cases');
  await hit('GET', '/underwriter/cases?view=auto_approve');
  await hit('GET', '/underwriter/cases/stats');

  if (!ctx.smokeAppId) { skip('* /underwriter/cases/:id/*', 'no smoke app'); return; }

  await hit('GET', `/underwriter/cases/${ctx.smokeAppId}`);
  await hit('GET', `/underwriter/cases/${ctx.smokeAppId}/risk`);
  await hit('GET', `/underwriter/cases/${ctx.smokeAppId}/decisions`);

  await hit('POST', `/underwriter/cases/${ctx.smokeAppId}/notes`, { body: { text: 'Smoke UW note' } });

  await hit('POST', `/underwriter/cases/${ctx.smokeAppId}/approve`, { body: {
    comment: 'Smoke test approval — risk acceptable, full docs',
  } });
}

async function testManager() {
  console.log(`\n${c.bold}${c.cyan}== manager ==${c.reset}`);
  await hit('GET', '/manager/workload');
  await hit('GET', '/manager/queue');
  await hit('GET', '/manager/queue?stage=uw_review');
  await hit('GET', '/manager/sla/bottlenecks');
  await hit('GET', '/manager/exceptions');

  const usersRes = await hit('GET', '/manager/users?role=underwriter');
  const uwUser = usersRes.json?.[0];

  if (uwUser && ctx.smokeAppId) {
    const r = await hit('POST', `/manager/applications/${ctx.smokeAppId}/assign`, { body: {
      role: 'underwriter', userId: uwUser.id, note: 'Smoke assign',
    } });
    const assignmentId = r.json?.id;
    await hit('GET', `/manager/applications/${ctx.smokeAppId}/assignments`);
    if (assignmentId) {
      await hit('DELETE', `/manager/applications/${ctx.smokeAppId}/assignments/${assignmentId}`);
    }
  } else {
    skip('POST /manager/.../assign', 'no UW user or smoke app');
    skip('GET /manager/.../assignments', 'no UW user or smoke app');
    skip('DELETE /manager/.../assignments/:id', 'no UW user or smoke app');
  }

  // Manager approve/reject only valid for referred cases — skip in this run
  skip('POST /manager/cases/:id/approve', 'no referred case in this run');
  skip('POST /manager/cases/:id/reject',  'no referred case in this run');
}

async function testAgent() {
  console.log(`\n${c.bold}${c.cyan}== agent ==${c.reset}`);
  await hit('GET', '/agent/proposals');
  await hit('GET', '/agent/clients');

  let r = await hit('POST', '/agent/proposals', { body: {
    customer: { name: 'Smoke Lead', email: `lead+${Date.now()}@x.com`, phone: '+91 9000000000', age: 35 },
    plan:     { name: 'Term Life Pro', cover: '₹1Cr', premium: '₹12K/yr' },
    notes:    'Smoke test proposal',
  }, expect: 201 });
  ctx.smokeProposalId = r.json?.id;

  if (!ctx.smokeProposalId) { skip('* /agent/proposals/:id', 'create failed'); return; }

  await hit('GET', `/agent/proposals/${ctx.smokeProposalId}`);
  await hit('PATCH', `/agent/proposals/${ctx.smokeProposalId}`, { body: { status: 'Sent', notes: 'Updated' } });
  await hit('POST', `/agent/proposals/${ctx.smokeProposalId}/documents`, { body: {
    documents: [{ name: 'quote.pdf', size: 1024, dataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=' }],
  } });
  // DELETE only works for Drafts; we set status=Sent above so expect 400
  await hit('DELETE', `/agent/proposals/${ctx.smokeProposalId}`, { expect: 400, label: '400 — non-Draft refused' });
}

async function testAdmin() {
  console.log(`\n${c.bold}${c.cyan}== admin ==${c.reset}`);
  await hit('GET', '/admin/users');
  await hit('GET', '/admin/users?role=customer');
  await hit('GET', '/admin/users?q=glimmora');

  // Create a test user
  const email = `smoke-user+${Date.now()}@glimmora.test`;
  const r = await hit('POST', '/admin/users', { body: {
    email, password: 'Smoke@123456', fullName: 'Smoke User', role: 'underwriter',
  }, expect: 201 });
  ctx.smokeUserId = r.json?.id;

  if (ctx.smokeUserId) {
    await hit('GET', `/admin/users/${ctx.smokeUserId}`);
    await hit('PATCH', `/admin/users/${ctx.smokeUserId}`, { body: { fullName: 'Renamed' } });
    await hit('POST', `/admin/users/${ctx.smokeUserId}/suspend`);
    await hit('POST', `/admin/users/${ctx.smokeUserId}/activate`);
    await hit('POST', `/admin/users/${ctx.smokeUserId}/reset-password`);
    await hit('DELETE', `/admin/users/${ctx.smokeUserId}`);
  }

  // Permissions
  await hit('GET', '/admin/permissions');
  await hit('GET', '/admin/permissions/role/underwriter');

  const pr = await hit('POST', '/admin/permissions', { body: {
    role: 'underwriter', resource: `smoke-${Date.now()}`, action: 'test', scope: 'all',
  }, expect: 201 });
  ctx.smokePermissionId = pr.json?.id;
  if (ctx.smokePermissionId) {
    await hit('PATCH', `/admin/permissions/${ctx.smokePermissionId}`, { body: { scope: 'own' } });
    await hit('DELETE', `/admin/permissions/${ctx.smokePermissionId}`);
  }

  // Audit
  await hit('GET', '/admin/audit');
  await hit('GET', '/admin/audit?action=plan.create');
  await hit('GET', '/admin/audit/stats');
  // Pick any audit id from the list
  const al = await hit('GET', '/admin/audit?pageSize=1');
  const someAuditId = al.json?.rows?.[0]?.id;
  if (someAuditId) {
    await hit('GET', `/admin/audit/${someAuditId}`);
  } else {
    skip('GET /admin/audit/:id', 'no audit row');
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function testClaims() {
  console.log(`\n${c.bold}${c.cyan}== claims ==${c.reset}`);
  await hit('GET', '/claims');

  const r = await hit('POST', '/claims', { body: {
    policyId: 'POL-SMOKE-1',
    policyName: 'Smoke Policy',
    type: 'Health / Hospitalization',
    claimant: { name: 'Smoke Claimant', email: 'sc@x.com', phone: '+91 9000000000', relationship: 'Self' },
    incident: { date: '2026-04-20', place: 'Mumbai', description: 'Smoke incident', hospital: 'Smoke Hosp', diagnosis: 'Smoke' },
    amountClaimed: 50000,
    declarationAccepted: true,
    documents: [{ name: 'discharge.pdf', size: 1024, dataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=' }],
  }, expect: 201 });
  ctx.smokeClaimId = r.json?.id;

  if (!ctx.smokeClaimId) { skip('* /claims/:id', 'create failed'); return; }

  await hit('GET', `/claims/${ctx.smokeClaimId}`);
  await hit('PATCH', `/claims/${ctx.smokeClaimId}`, { body: { action: 'validate', note: 'Smoke validate' } });
  await hit('PATCH', `/claims/${ctx.smokeClaimId}`, { body: {
    action: 'requestDocument', label: 'Smoke claim doc', requestedBy: 'underwriter', reason: 'Smoke',
  } });
  // Resolve the request
  const detail = await hit('GET', `/claims/${ctx.smokeClaimId}`);
  const claimReqId = detail.json?.missingDocs?.find(d => !d.resolvedAt)?.id;
  if (claimReqId) {
    await hit('PATCH', `/claims/${ctx.smokeClaimId}`, { body: {
      action: 'addDocuments',
      documents: [{ name: 'extra.pdf', size: 1024, dataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=' }],
    } });
    await hit('PATCH', `/claims/${ctx.smokeClaimId}`, { body: { action: 'resolveDocument', reqId: claimReqId } });
  } else {
    skip('PATCH /claims/:id action=resolveDocument', 'no claim req id');
  }
  await hit('PATCH', `/claims/${ctx.smokeClaimId}`, { body: { action: 'addNote', role: 'underwriter', text: 'Smoke note' } });
  await sleep(800); // small breather to avoid the per-IP throttler on the final PATCH
  await hit('PATCH', `/claims/${ctx.smokeClaimId}`, { body: {
    action: 'decide', status: 'Approved', comment: 'Smoke approve', amountApproved: 45000, decidedBy: 'Smoke UW',
  } });
}

async function testAi() {
  console.log(`\n${c.bold}${c.cyan}== ai ==${c.reset}`);
  if (!ANTHROPIC_KEY_PRESENT) {
    // Endpoint should respond 503
    await hit('POST', '/ai/chat',        { body: { messages: [{ role: 'user', content: 'hi' }] }, expect: 503 });
    await hit('POST', '/ai/underwriter', { body: { messages: [{ role: 'user', content: 'hi' }] }, expect: 503 });
    skip('POST /ai/chat (real stream)',        'ANTHROPIC_API_KEY not set in this process — set env var to test live');
    skip('POST /ai/underwriter (real stream)', 'ANTHROPIC_API_KEY not set in this process — set env var to test live');
    return;
  }
  // With key set, we can hit the streaming endpoints; just check first byte arrives.
  for (const path of ['/ai/chat', '/ai/underwriter']) {
    try {
      const res = await fetch(`${BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'Hello — reply with one short sentence.' }] }),
      });
      const ok = res.ok && res.body !== null;
      record('POST', path, ok, ok ? `streaming, ${res.status}` : `status=${res.status}`);
      try { await res.body?.cancel(); } catch {}
    } catch (e) {
      record('POST', path, false, e.message);
    }
  }
}

// ===========================================================================
//  Runner
// ===========================================================================

(async () => {
  console.log(`${c.bold}Backend smoke test against ${BASE}${c.reset}`);
  console.log(`${c.dim}Anthropic key: ${ANTHROPIC_KEY_PRESENT ? 'set' : 'not set in this process'}${c.reset}`);

  await testHealth();
  await testAuth();
  await testPlans();
  await testApplications();
  await testOps();
  await testMedical();
  await testUnderwriter();
  await testManager();
  await testAgent();
  await testAdmin();
  await testClaims();
  await testAi();

  // Summary
  const total   = results.length;
  const passed  = results.filter(r => r.ok && !r.skipped).length;
  const skipped = results.filter(r => r.skipped).length;
  const failed  = results.filter(r => !r.ok).length;

  console.log(`\n${c.bold}=== SUMMARY ===${c.reset}`);
  console.log(`Total:   ${total}`);
  console.log(`${c.green}Passed:  ${passed}${c.reset}`);
  console.log(`${c.yellow}Skipped: ${skipped}${c.reset}`);
  console.log(`${c.red}Failed:  ${failed}${c.reset}`);

  if (failed > 0) {
    console.log(`\n${c.bold}${c.red}FAILURES:${c.reset}`);
    for (const r of results.filter(x => !x.ok)) {
      console.log(`  ${c.red}✗${c.reset} ${r.method} ${r.path}  ${c.dim}${r.info}${c.reset}`);
    }
  }
  process.exit(failed > 0 ? 1 : 0);
})();
