export type ComplaintCategory =
  | 'Delivery & Fulfillment'
  | 'Billing & Refunds'
  | 'Product Quality'
  | 'Account & Access';

export type ComplaintStatus = 'Open' | 'In progress' | 'Escalated' | 'Resolved';

export type UrgencyLevel = 'Standard' | 'High' | 'Urgent';

export type PortalPage = 'tracker' | 'submit' | 'admin';

export type PortalRole = 'user' | 'staff';

export interface TimelineEntry {
  author: string;
  role: string;
  time: string;
  text: string;
}

export interface AttachmentMeta {
  name: string;
  sizeKb: number;
}

export interface Complaint {
  id: string;
  subject: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  team: string;
  reference: string;
  sla: string;
  updatedAt: string;
  unread: boolean;
  reporter: string;
  description: string;
  attachments?: AttachmentMeta[];
  timeline: TimelineEntry[];
}
