// Every word the screens show, in English, one file per area in `en/`. To add a language,
// translate the folder and add a line in index.ts; the types make sure nothing is missing.
//
// {name} is replaced by a value: keep it, and move it to where the sentence needs it.
// A pair of `one` / `other` is chosen by the number ({count}).
import { admin } from './en/admin'
import { bookings } from './en/bookings'
import { businesses, start } from './en/businesses'
import { account, channels, common, mood, nav, notFound, status } from './en/common'
import { conversations, results } from './en/conversations'
import { followUps } from './en/follow-ups'
import { home, reasons } from './en/home'
import { demo, landing, login } from './en/public'
import { search } from './en/search'
import { errors, setup, time } from './en/setup'

export type { Plural } from './en/plural'

export const en = {
  common,
  account,
  nav,
  mood,
  channels,
  status,
  notFound,
  landing,
  login,
  demo,
  home,
  reasons,
  businesses,
  start,
  search,
  conversations,
  results,
  bookings,
  followUps,
  setup,
  time,
  errors,
  admin,
}

export type Texts = typeof en
