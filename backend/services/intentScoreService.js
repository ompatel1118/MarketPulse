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

module.exports = { scores, classifyIntent };
