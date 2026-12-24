import type { Plural } from './plural'

export const businesses = {
  missing: 'This business was not found',
  openYours: 'Open your business',
  notReady: 'Your business is not ready yet',
  notReadyDetail: 'The AgentIQ team sets it up for you. Please ask them about it.',
  kind: { clinic: 'Clinic', hotel: 'Hotel', restaurant: 'Restaurant' },
  // What an example brings
  services: { one: '{count} service: {names}', other: '{count} services: {names}' } satisfies Plural,
  resources: 'Bookings for {names}',
  hours: { one: 'Open {count} day a week', other: 'Open {count} days a week' } satisfies Plural,
  nights: 'Check-in {arrive}, check-out {leave}',
  reminders: 'Reminders {hours} hours before',
  and: '{first} and {last}',
}

// The first days of a business: what is left to do before customers can call.
export const start = {
  title: 'Welcome to AgentIQ',
  left: { one: '{count} step left before customers can call.', other: '{count} steps left before customers can call.' } satisfies Plural,
  ready: 'Everything is ready. Your assistant can take calls.',
  progress: 'Setup progress',
  done: 'Done',
  toDo: 'To do',
  right: 'These are right',
  exampleNote: 'Still the example. Change it, or say it is right.',
  steps: {
    business: { title: 'Business details', does: 'Say who you are and where you are' },
    services: { title: 'Services and prices', does: 'Tell callers what things cost' },
    bookable: { title: 'Who can be booked', does: 'Offer the right people, rooms or tables' },
    hours: { title: 'Opening hours', does: 'Offer times you are really open' },
    try: { title: 'Try your assistant', does: 'Say what you want it to say' },
    phone: { title: 'Phone number', does: 'Answer real calls and texts' },
  },
  phoneNote: 'The AgentIQ team connects your number for you.',
  can: 'What your assistant can do',
  canDetail: 'Each step you finish teaches it something.',
  now: 'It can do this now',
  notYet: 'Not yet',
}
