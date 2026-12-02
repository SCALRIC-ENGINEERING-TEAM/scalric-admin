/** Roles that exist in scalric-api. The server decides what each role may do; this list only shapes the menu. */
export type Role = 'author' | 'editor' | 'publisher' | 'hr' | 'marketing' | 'seo' | 'admin';

export interface Feature {
  id: string;
  label: string;
  description: string;
  roles: Role[];
}

/** Every feature area of the admin. Each one lives in its own folder under `src/features/`. */
export const features: Feature[] = [
  {
    id: 'editors',
    label: 'Editors',
    description: 'Write and edit posts and pages, fix SEO fields',
    roles: ['author', 'editor', 'publisher', 'admin'],
  },
  {
    id: 'review-queue',
    label: 'Review queue',
    description: 'Approve, publish and schedule',
    roles: ['editor', 'publisher', 'admin'],
  },
  {
    id: 'jobs',
    label: 'Jobs',
    description: 'Create, close and reopen roles; view applications',
    roles: ['hr', 'admin'],
  },
  {
    id: 'leads',
    label: 'Leads',
    description: 'Demo, trial and contact requests with source and campaign',
    roles: ['marketing', 'admin'],
  },
  {
    id: 'redirects',
    label: 'Redirects',
    description: '301 and 410 redirects, bulk import',
    roles: ['seo', 'admin'],
  },
  {
    id: 'campaigns',
    label: 'Campaigns',
    description: 'Ad campaigns and landing pages',
    roles: ['marketing', 'admin'],
  },
  {
    id: 'users',
    label: 'Users',
    description: 'Users, roles and service-account keys',
    roles: ['admin'],
  },
];
