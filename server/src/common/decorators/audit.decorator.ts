import { SetMetadata } from '@nestjs/common';

export const AUDIT_KEY = 'audit';
export interface AuditMeta {
  action: string;       // e.g., "application.decide"
  resourceType: string; // e.g., "application"
  resourceIdParam?: string; // route param name to extract resource id from (default "id")
}
export const Audit = (meta: AuditMeta) => SetMetadata(AUDIT_KEY, meta);
