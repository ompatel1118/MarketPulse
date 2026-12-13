const test = require('node:test');
const assert = require('node:assert/strict');
const { scores, classifyIntent, awardIntentScore, scoringRules, decayFactor, scoreContribution, isWithinDailyEventCap } = require('../services/intentScoreService');

test('official activity weights are stable', () => {
  assert.deepEqual(scores, {
    homepage_visit: 5,
    product_visit: 10,
    pricing_visit: 20,
    brochure_download: 15,
    contact_form_submission: 30,
    repeated_visit: 10
  });
  assert.equal(scoringRules.maxVisitorEventsPerTypePerDay, 1);
});

test('intent score is capped at 100 and rejects unsupported events', () => {
  assert.equal(awardIntentScore(95, 'homepage_visit'), 100);
  assert.equal(awardIntentScore(0, 'pricing_visit'), 20);
  assert.throws(() => awardIntentScore(0, 'unknown_event'), /Unsupported/);
});

test('intent classification boundaries are low 0-39, medium 40-69, high 70-100', () => {
  assert.equal(classifyIntent(0), 'Low');
  assert.equal(classifyIntent(39), 'Low');
  assert.equal(classifyIntent(40), 'Medium');
  assert.equal(classifyIntent(69), 'Medium');
  assert.equal(classifyIntent(70), 'High');
  assert.equal(classifyIntent(100), 'High');
});

test('intent activity contributions decay by the configured half-life', () => {
  const now = new Date('2026-12-13T00:00:00.000Z');
  const halfLifeAgo = new Date(now.getTime() - scoringRules.halfLifeDays * 86400000);
  assert.equal(decayFactor(now, now), 1);
  assert.equal(decayFactor(halfLifeAgo, now), 0.5);
  assert.equal(scoreContribution('pricing_visit', halfLifeAgo, now), 10);
});

test('visitor activity respects the configured daily event cap', () => {
  assert.equal(isWithinDailyEventCap(0), true);
  assert.equal(isWithinDailyEventCap(scoringRules.maxVisitorEventsPerTypePerDay), false);
});
