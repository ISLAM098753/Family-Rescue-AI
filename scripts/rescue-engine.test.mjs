import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessRisk, bearingDegrees, canonicalSos, directionArabic, distanceMeters, nextRetry } from '../src/lib/rescue.ts';

test('haversine distance and bearing are correct', () => {
  assert.equal(distanceMeters(24, 46, 24, 46), 0);
  assert.ok(Math.abs(distanceMeters(0, 0, 1, 0) - 111195) < 200);
  assert.ok(Math.abs(bearingDegrees(0, 0, 0, 1) - 90) < 0.001);
  assert.equal(directionArabic(90), 'شرق');
});
test('manual SOS bypasses probabilistic model', () => {
  const result = assessRisk({ speedKph: 0, routeDeviationMeters: 0, connectionGapMinutes: 0, locationAccuracyMeters: 20, stationaryMinutes: 0, failedUnlocks: 0, manualSos: true });
  assert.equal(result.level, 'CRITICAL'); assert.equal(result.score, 100); assert.equal(result.requiresHumanConfirmation, false);
});
test('ordinary signals do not create an alarm', () => {
  const result = assessRisk({ speedKph: 4.5, routeDeviationMeters: 0, connectionGapMinutes: 0, locationAccuracyMeters: 20, stationaryMinutes: 0, failedUnlocks: 0 });
  assert.equal(result.level, 'LOW'); assert.equal(result.reasons.length, 0);
});
test('multiple anomalies remain advisory not automatic SOS', () => {
  const result = assessRisk({ speedKph: 75, routeDeviationMeters: 2400, connectionGapMinutes: 50, locationAccuracyMeters: 20, stationaryMinutes: 0, failedUnlocks: 5 });
  assert.ok(result.score > 40); assert.ok(result.reasons.length >= 3); assert.equal(result.requiresHumanConfirmation, true);
});
test('poor accuracy suppresses risk confidence', () => {
  const base = { speedKph: 75, routeDeviationMeters: 2400, connectionGapMinutes: 0, stationaryMinutes: 0, failedUnlocks: 0 };
  const good = assessRisk({ ...base, locationAccuracyMeters: 20 });
  const poor = assessRisk({ ...base, locationAccuracyMeters: 900 });
  assert.ok(poor.confidence < good.confidence); assert.ok(poor.score <= good.score);
});
test('canonical SOS preserves unknown location honestly', () => {
  const payload = canonicalSos({ id: 'm', incidentId: 'i', createdAtMs: 1, nonce: 'n', latitude: null, longitude: null, accuracyMeters: null });
  assert.ok(payload.includes('lat=unknown')); assert.ok(payload.includes('accuracy=unknown'));
});
test('first failed delivery waits fifteen seconds', () => {
  assert.deepEqual(nextRetry(1, 10000), { expired: false, at: 25000 });
});
test('outbox expires after bounded attempts', () => {
  assert.equal(nextRetry(12, 10000).expired, true);
});
