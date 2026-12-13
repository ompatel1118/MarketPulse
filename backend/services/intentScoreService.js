const scoringRules = Object.freeze({
  halfLifeDays: Number(process.env.INTENT_SCORE_HALF_LIFE_DAYS) > 0 ? Number(process.env.INTENT_SCORE_HALF_LIFE_DAYS) : 30,
  maxVisitorEventsPerTypePerDay: Number(process.env.INTENT_DAILY_EVENT_CAP) > 0 ? Number(process.env.INTENT_DAILY_EVENT_CAP) : 1,
  weights: Object.freeze({
  homepage_visit: 5,
  product_visit: 10,
  pricing_visit: 20,
  brochure_download: 15,
  contact_form_submission: 30,
    repeated_visit: 10
  })
});
const scores = scoringRules.weights;

const classifyIntent = (score) => {
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
};

const awardIntentScore = (currentScore, eventType) => {
  if (!Object.prototype.hasOwnProperty.call(scores, eventType)) throw new TypeError('Unsupported activity event');
  const safeScore = Number.isFinite(Number(currentScore)) ? Math.max(0, Number(currentScore)) : 0;
  return Math.min(100, safeScore + scores[eventType]);
};

const decayFactor = (occurredAt, now = new Date()) => {
  const ageMs = Math.max(0, new Date(now).getTime() - new Date(occurredAt).getTime());
  return 0.5 ** (ageMs / (scoringRules.halfLifeDays * 86400000));
};

const scoreContribution = (eventType, occurredAt, now = new Date()) => {
  if (!Object.prototype.hasOwnProperty.call(scores, eventType)) throw new TypeError('Unsupported activity event');
  return Math.round(scores[eventType] * decayFactor(occurredAt, now) * 100) / 100;
};

const isWithinDailyEventCap = (count) => Number(count) < scoringRules.maxVisitorEventsPerTypePerDay;

module.exports = { scores, scoringRules, classifyIntent, awardIntentScore, decayFactor, scoreContribution, isWithinDailyEventCap };
