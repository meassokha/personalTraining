const DAY = 86_400_000

/** What a user row currently entitles them to. */
export function accessFor(user, now = Date.now()) {
  const paid = user.paid_until ? Date.parse(user.paid_until) : 0
  const trial = Date.parse(user.trial_ends_at)
  const until = paid > now ? paid : trial > now ? trial : Math.max(paid, trial)
  // 'new' has no access yet, but may still start the free trial.
  const status = paid > now ? 'active' : trial > now ? 'trial' : user.trial_available ? 'new' : 'expired'
  return { status, until: new Date(until).toISOString(), daysLeft: Math.max(0, Math.ceil((until - now) / DAY)) }
}
