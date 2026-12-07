const CHANNELS: Record<string, string> = { text: 'Chat', sms: 'SMS', voice: 'Phone call', email: 'Email' }

export function channelLabel(channel: string): string {
  return CHANNELS[channel] ?? channel
}
