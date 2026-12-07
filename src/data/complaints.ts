import type { Complaint, ComplaintCategory, ComplaintStatus, UrgencyLevel } from '../types/complaint';

export const STORAGE_KEY = 'resolvedesk_complaints_v1';

export const CATEGORIES: { value: ComplaintCategory; subtitle: string }[] = [
  {
    value: 'Delivery & Fulfillment',
    subtitle: 'Damaged parcels, missing items, courier delays',
  },
  {
    value: 'Billing & Refunds',
    subtitle: 'Duplicate charges, invoice errors, refund status',
  },
  {
    value: 'Product Quality',
    subtitle: 'Defective hardware, missing parts, warranty',
  },
  {
    value: 'Account & Access',
    subtitle: 'Login lockouts, 2FA recovery, permissions',
  },
];

export const TEAM_MAP: Record<ComplaintCategory, string> = {
  'Delivery & Fulfillment': 'Fulfillment Ops',
  'Billing & Refunds': 'Billing Specialists',
  'Product Quality': 'Hardware Support',
  'Account & Access': 'Identity & Security',
};

export const TEAMS = [
  'Fulfillment Ops',
  'Billing Specialists',
  'Hardware Support',
  'Identity & Security',
  'Courier Relations',
  'Customer Care',
];

export const SLA_MAP: Record<UrgencyLevel, { label: string; date: string; optionLabel: string }> = {
  Standard: { label: '48 hours', date: 'Dec 9, 2026', optionLabel: 'Standard (48h target)' },
  High: { label: '12 hours', date: 'Dec 8, 2026', optionLabel: 'High — Financial or service block (12h target)' },
  Urgent: { label: '4 hours', date: 'Dec 7, 2026', optionLabel: 'Urgent — Escalated review (4h target)' },
};

export function statusPillClasses(status: ComplaintStatus): string {
  switch (status) {
    case 'Resolved':
      return 'bg-light-secondary-container text-light-on-secondary-container';
    case 'Escalated':
      return 'bg-light-error-container text-light-on-error-container';
    case 'In progress':
      return 'bg-light-warning-container text-light-on-warning-container';
    case 'Open':
    default:
      return 'bg-light-surface-variant text-light-on-surface-variant';
  }
}

export const DEFAULT_COMPLAINTS: Complaint[] = [
  {
    id: 'RD-2048',
    subject: 'Damaged glass carafe in order #88412',
    category: 'Delivery & Fulfillment',
    status: 'In progress',
    team: 'Fulfillment Ops',
    reference: 'ORD-88412',
    sla: 'Dec 8, 2026',
    updatedAt: 'Dec 7, 2026 · 14:20',
    unread: true,
    reporter: 'Maya Lin',
    description:
      'The outer shipping box arrived crushed on one corner and the inner carafe was cracked upon unboxing. Photos were attached at intake.',
    timeline: [
      {
        author: 'Maya Lin (You)',
        role: 'Requester',
        time: 'Dec 6, 2026 · 09:15',
        text: 'Submitted complaint with packaging photos.',
      },
      {
        author: 'Devon Patel',
        role: 'Fulfillment Ops',
        time: 'Dec 7, 2026 · 14:20',
        text: 'Verified damage photos and queued a replacement unit from our regional warehouse.',
      },
    ],
  },
  {
    id: 'RD-2045',
    subject: 'Duplicate subscription charge on November statement',
    category: 'Billing & Refunds',
    status: 'Escalated',
    team: 'Billing Specialists',
    reference: 'INV-44901',
    sla: 'Dec 7, 2026',
    updatedAt: 'Dec 7, 2026 · 11:05',
    unread: true,
    reporter: 'Maya Lin',
    description:
      'My corporate card was billed twice ($48.00 each) within ten minutes on November 29. Only one active plan is listed under my account.',
    timeline: [
      {
        author: 'Maya Lin (You)',
        role: 'Requester',
        time: 'Dec 4, 2026 · 16:40',
        text: 'Flagged duplicate charge INV-44901.',
      },
      {
        author: 'Hannah Brooks',
        role: 'Support Lead',
        time: 'Dec 7, 2026 · 11:05',
        text: 'Escalated to payment processor reconciliation for immediate refund release.',
      },
    ],
  },
  {
    id: 'RD-2041',
    subject: 'Two-factor recovery code not arriving by SMS',
    category: 'Account & Access',
    status: 'Open',
    team: 'Identity & Security',
    reference: 'ACC-19034',
    sla: 'Dec 9, 2026',
    updatedAt: 'Dec 7, 2026 · 08:50',
    unread: false,
    reporter: 'Maya Lin',
    description:
      'Switched mobile carriers yesterday and SMS verification codes are timing out before delivery.',
    timeline: [
      {
        author: 'Maya Lin (You)',
        role: 'Requester',
        time: 'Dec 7, 2026 · 08:50',
        text: 'Requested backup authenticator reset.',
      },
    ],
  },
  {
    id: 'RD-2039',
    subject: 'Missing mounting bracket in hardware kit',
    category: 'Product Quality',
    status: 'In progress',
    team: 'Hardware Support',
    reference: 'ORD-87105',
    sla: 'Dec 10, 2026',
    updatedAt: 'Dec 6, 2026 · 17:12',
    unread: false,
    reporter: 'Jordan Reyes',
    description:
      'Package included four screws but was missing the wall-mount bracket required for installation.',
    timeline: [
      {
        author: 'Jordan Reyes',
        role: 'Requester',
        time: 'Dec 5, 2026 · 13:10',
        text: 'Reported missing bracket from sealed box.',
      },
      {
        author: 'Samira Haddad',
        role: 'Hardware Support',
        time: 'Dec 6, 2026 · 17:12',
        text: 'Express-shipped spare bracket; tracking number #1Z999AA101.',
      },
    ],
  },
  {
    id: 'RD-2032',
    subject: 'Late-night delivery left outside main gate',
    category: 'Delivery & Fulfillment',
    status: 'Resolved',
    team: 'Courier Relations',
    reference: 'ORD-85920',
    sla: 'Dec 4, 2026',
    updatedAt: 'Dec 4, 2026 · 15:30',
    unread: false,
    reporter: 'Maya Lin',
    description:
      'Courier left signature-required parcel outside the street gate instead of contacting the front desk.',
    timeline: [
      {
        author: 'Maya Lin (You)',
        role: 'Requester',
        time: 'Dec 2, 2026 · 10:00',
        text: 'Reported delivery instruction miss.',
      },
      {
        author: 'Devon Patel',
        role: 'Courier Relations',
        time: 'Dec 4, 2026 · 15:30',
        text: 'Confirmed parcel recovered intact and issued $15 delivery credit.',
      },
    ],
  },
  {
    id: 'RD-2027',
    subject: 'Invoice tax ID missing on October receipt',
    category: 'Billing & Refunds',
    status: 'Resolved',
    team: 'Billing Specialists',
    reference: 'INV-42188',
    sla: 'Dec 1, 2026',
    updatedAt: 'Dec 1, 2026 · 09:45',
    unread: false,
    reporter: 'Maya Lin',
    description:
      'Need updated PDF receipt with our company VAT number for Q4 expense filing.',
    timeline: [
      {
        author: 'Maya Lin (You)',
        role: 'Requester',
        time: 'Nov 30, 2026 · 14:15',
        text: 'Requested corrected VAT invoice.',
      },
      {
        author: 'Hannah Brooks',
        role: 'Billing Specialists',
        time: 'Dec 1, 2026 · 09:45',
        text: 'Reissued invoice INV-42188 with updated tax ID.',
      },
    ],
  },
];
