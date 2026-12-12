import { SetMetadata } from '@nestjs/common';

export const ROLES = ['admin', 'editor', 'publisher', 'author', 'hr', 'marketing', 'seo'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  'inbox.read',
  'inbox.write',
  'jobs.manage',
  'applications.manage',
  'posts.write',
  'posts.review',
  'posts.publish',
  'events.manage',
  'partners.manage',
  'redirects.manage',
  'campaigns.manage',
  'users.manage',
  'audit.read',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** What each role may do. Checked on the server for every request; the menu only mirrors it. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: PERMISSIONS,
  editor: ['inbox.read', 'posts.write', 'posts.review', 'events.manage', 'partners.manage'],
  publisher: ['posts.write', 'posts.review', 'posts.publish', 'events.manage'],
  author: ['posts.write'],
  hr: ['jobs.manage', 'applications.manage'],
  marketing: ['inbox.read', 'inbox.write', 'campaigns.manage', 'events.manage'],
  seo: ['redirects.manage', 'posts.review'],
};

export const can = (role: Role, permission: Permission) =>
  ROLE_PERMISSIONS[role].includes(permission);

export const PERMISSION_KEY = 'permission';
/** Any one of the listed permissions lets the request through. */
export const Require = (...permissions: Permission[]) => SetMetadata(PERMISSION_KEY, permissions);
