import { prisma } from "@/lib/db";
import type { AuditAction, Prisma } from "@/generated/prisma/client";

type AuditInput = {
  actorId?: string | null;
  action: AuditAction;
  targetType?: string | null;
  targetId?: string | null;
  metadata?: Prisma.InputJsonValue | null;
  ipHash?: string | null;
};

// Every sensitive write leaves a row. It costs one INSERT and answers the
// "who changed this?" question in the discussion.
export async function writeAuditLog(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        targetType: input.targetType ?? null,
        targetId: input.targetId ?? null,
        metadata: input.metadata ?? undefined,
        ipHash: input.ipHash ?? null,
      },
    });
  } catch (error) {
    // An audit failure must never break the user's request.
    console.error("audit log failed", error);
  }
}
