import { Prisma } from '@prisma/client';

export const assignmentSelect = {
  id: true,
  status: true,
  izinReason: true,
  replacement: { select: { id: true, name: true } },
  autoPlotted: true,
  schedule: { select: { id: true, date: true, startTime: true, endTime: true } },
  user: { select: { id: true, name: true, phone: true, username: true } },
  attendance: { select: { checkedInAt: true } },
} satisfies Prisma.ScheduleAssignmentSelect;

export type AssignmentRecord = Prisma.ScheduleAssignmentGetPayload<{
  select: typeof assignmentSelect;
}>;