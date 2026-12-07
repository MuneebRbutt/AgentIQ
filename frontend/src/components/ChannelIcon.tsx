import { Mail, MessageSquare, Phone, Smartphone } from 'lucide-react'

/** The channel a conversation came in on. */
export function ChannelIcon({ channel, className = 'size-3.5' }: { channel: string; className?: string }) {
  if (channel === 'voice') return <Phone aria-hidden className={className} />
  if (channel === 'email') return <Mail aria-hidden className={className} />
  if (channel === 'sms') return <Smartphone aria-hidden className={className} />
  return <MessageSquare aria-hidden className={className} />
}
