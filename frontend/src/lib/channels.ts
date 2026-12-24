import { lookup } from '../i18n'

export function channelLabel(channel: string): string {
  return lookup('channels', channel) ?? channel
}
