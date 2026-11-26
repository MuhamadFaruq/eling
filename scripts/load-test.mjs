#!/usr/bin/env node
/**
 * Zero-dependency API Concurrency & Latency Benchmark for Elingways
 * Authenticates via /api/auth/login so benchmark passes with ENFORCE_RBAC=true.
 * Usage: CONCURRENCY=20 TOTAL_REQUESTS=100 TARGET_URL=http://localhost:5001 node scripts/load-test.mjs
 */

const TARGET_URL = process.env.TARGET_URL || 'http://localhost:5001';
const CONCURRENCY = Math.max(1, Number(process.env.CONCURRENCY || 20));
const TOTAL_REQUESTS = Math.max(CONCURRENCY, Number(process.env.TOTAL_REQUESTS || 100));
const TEST_EMAIL = process.env.TEST_EMAIL || 'rina@student.ush.ac.id';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'student123';

const ENDPOINTS = [
  '/api/health',
  '/api/student/dashboard',
];

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

async function authenticate() {
  const res = await fetch(`${TARGET_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success || !json?.data?.token) {
    throw new Error(`Authentication failed (${res.status}): ${json?.message || 'unknown error'}`);
  }
  return json.data.token;
}

async function main() {
  const token = await authenticate();
  const latencies = [];
  let completed = 0;
  let errors = 0;
  let cursor = 0;

  const startAll = performance.now();

  async function worker() {
    while (true) {
      const i = cursor++;
      if (i >= TOTAL_REQUESTS) break;
      const endpoint = ENDPOINTS[i % ENDPOINTS.length];
      const t0 = performance.now();
      try {
        const res = await fetch(`${TARGET_URL}${endpoint}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        await res.arrayBuffer();
        const dt = performance.now() - t0;
        latencies.push(dt);
        if (!res.ok) errors++;
      } catch {
        latencies.push(performance.now() - t0);
        errors++;
      }
      completed++;
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const totalSec = (performance.now() - startAll) / 1000;
  latencies.sort((a, b) => a - b);

  const rps = completed / totalSec;
  const errorRate = (errors / completed) * 100;

  console.log('=== Elingways API Concurrency Benchmark ===');
  console.log(`Target:      ${TARGET_URL}`);
  console.log(`Requests:    ${completed} (${CONCURRENCY} concurrent workers)`);
  console.log(`Duration:    ${totalSec.toFixed(2)}s`);
  console.log(`Throughput:  ${rps.toFixed(1)} req/s`);
  console.log(`Error Rate:  ${errorRate.toFixed(2)}% (${errors} failed)`);
  console.log(`Latency p50: ${percentile(latencies, 50).toFixed(1)} ms`);
  console.log(`Latency p95: ${percentile(latencies, 95).toFixed(1)} ms`);
  console.log(`Latency p99: ${percentile(latencies, 99).toFixed(1)} ms`);

  if (errorRate > 0) {
    process.exitCode = 1;
  }
}

main();
