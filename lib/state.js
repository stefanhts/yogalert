export function decide(cls, state) {
  if (state?.status === 'registered') return 'skip';
  if (cls.spots === 0) return state ? 'clear' : 'skip';
  if (!state) return 'notify';
  return cls.spots > state.spots ? 'notify' : 'skip';
}
