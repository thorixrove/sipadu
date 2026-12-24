import { Prisma } from '@prisma/client';

// Data jadwal untuk tampilan petugas (termasuk nama rekan jaga).
export const myAssignmentSelect = {
    id: true,
    status: true,
    presenceConfirmedAt: true,
    izinReason: true,
    replacement: { select: { name: true } },
    autoPlotted: true,
    deadlineAt: true,
    schedule: {
        select: {
            date: true,
            startTime: true,
            endTime: true,
            assignments: { select: { userId: true, status: true, user: { select: { name: true } } } },
        },
    },
    attendance: { select: { checkedInAt: true } },
} satisfies Prisma.ScheduleAssignmentSelect;

export type MyAssignmentRecord = Prisma.ScheduleAssignmentGetPayload<{
    select: typeof myAssignmentSelect;
}>;