import type { Schemas } from '../api/client'
import { lookup } from '../i18n'

export function channelLabel(channel: string): string {
  return lookup('channels', channel) ?? channel
}

/** Whether a customer who calls or writes is really answered: a number or address is
 *  connected, and the service behind it is running. */
export function isAnswering(channels: Schemas['ProfileChannelsOut'] | undefined): boolean {
  if (!channels) return false
  return (channels.calls_enabled && channels.phone_numbers.length > 0) || (channels.email_enabled && channels.email_addresses.length > 0)
}
