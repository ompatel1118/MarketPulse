const scores = {
  homepage_visit: 5,
  product_visit: 10,
  pricing_visit: 20,
  brochure_download: 15,
  contact_form_submission: 30,
  repeated_visit: 10
};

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

module.exports = { scores, classifyIntent, awardIntentScore };
