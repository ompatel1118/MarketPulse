const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(value) {
  return emailPattern.test(value.trim())
}

export function getPasswordStrength(value) {
  if (!value) return { label: 'Not entered', score: 0 }
  let score = 0
  if (value.length >= 8) score += 1
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1
  if (/\d/.test(value)) score += 1
  if (/[^A-Za-z0-9]/.test(value)) score += 1
  const labels = ['Needs work', 'Fair', 'Good', 'Strong', 'Strong']
  return { label: labels[score], score }
}
