import type { TicketMessage, TicketStatus } from './types';

export type ChatDay = { label: string; messages: TicketMessage[] };

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** The conversation split by day, so a time alone is enough on each message. */
export function chatDays(messages: TicketMessage[], now = new Date()): ChatDay[] {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const days: ChatDay[] = [];
  for (const m of messages) {
    const at = new Date(m.at);
    const label = Number.isNaN(at.getTime())
      ? ''
      : sameDay(at, now)
        ? 'Today'
        : sameDay(at, yesterday)
          ? 'Yesterday'
          : at.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const last = days[days.length - 1];
    if (last && last.label === label) last.messages.push(m);
    else days.push({ label, messages: [m] });
  }
  return days;
}

export function chatTime(iso: string): string {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? '' : at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export type ChatState = { art: string; title: string; text: string };

/** What happens next, shown under the last message. Nothing when the reply above says it all. */
export function chatState(status: TicketStatus, lastAuthor: TicketMessage['author'] | undefined): ChatState | null {
  if (status === 'closed')
    return { art: 'help-done', title: 'This request is closed', text: 'Open a new one if you still need help.' };
  if (status === 'resolved')
    return { art: 'help-done', title: 'Marked as solved', text: 'Not solved? Write below and it opens again.' };
  if (status === 'open' && lastAuthor === 'customer')
    return { art: 'help-postbox', title: 'Your message is with us', text: 'Our reply will show here.' };
  return null;
}
