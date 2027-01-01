import { HELP_TOPICS } from './help-topics.ts';

export const COMPLAINT_STEPS = ['About', 'Problem', 'Reply'] as const;

export type ComplaintDraft = {
  topic: string;
  subject: string;
  body: string;
  order_code: string;
  name: string;
  email: string;
  phone: string;
  website: string;
};

export const EMPTY_COMPLAINT: ComplaintDraft = {
  topic: '',
  subject: '',
  body: '',
  order_code: '',
  name: '',
  email: '',
  phone: '',
  website: '',
};

const SUBJECT_MAX = 160;

/** The team sees the topic at the start of the subject line. "Something else" adds nothing. */
const prefix = (topic: string) => {
  const t = HELP_TOPICS.find((x) => x.key === topic);
  return t && t.key !== 'other' ? `${t.label}: ` : '';
};

export const subjectRoom = (topic: string) => SUBJECT_MAX - prefix(topic).length;

/** Why this step cannot be left yet, in one sentence, or null. */
export function complaintProblem(step: number, d: ComplaintDraft): string | null {
  if (step === 0) return d.topic ? null : 'Pick the closest one.';
  if (step === 1) {
    if (!d.subject.trim()) return 'Say in a few words what went wrong.';
    return d.body.trim() ? null : 'Write your complaint.';
  }
  if (!d.name.trim()) return 'Write your name.';
  return /^\S+@\S+\.\S+$/.test(d.email.trim()) ? null : 'Write your email address, so we can reply.';
}

export function complaintPayload(d: ComplaintDraft) {
  return {
    name: d.name.trim(),
    email: d.email.trim(),
    phone: d.phone.trim() || undefined,
    order_code: d.order_code.trim() || undefined,
    subject: `${prefix(d.topic)}${d.subject.trim()}`.slice(0, SUBJECT_MAX),
    body: d.body.trim(),
    website: d.website,
  };
}

/** A signed-in customer is not asked for what the shop already knows; what they typed wins. */
export function withContact(
  d: ComplaintDraft,
  customer: { name: string; email: string; phone?: string | null } | null,
): ComplaintDraft {
  if (!customer) return d;
  return { ...d, name: d.name || customer.name, email: d.email || customer.email, phone: d.phone || (customer.phone ?? '') };
}
