export const COMPLAINT_STEPS = ['About', 'What happened', 'Reply to'] as const;

export const COMPLAINT_TOPICS = [
  { key: 'order', label: 'My order', art: 'help-order' },
  { key: 'delivery', label: 'Delivery', art: 'help-delivery' },
  { key: 'payment', label: 'Payment', art: 'help-payment' },
  { key: 'product', label: 'A product', art: 'help-product' },
  { key: 'account', label: 'My account', art: 'help-account' },
  { key: 'other', label: 'Something else', art: 'help-postbox' },
] as const;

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
  const t = COMPLAINT_TOPICS.find((x) => x.key === topic);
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
