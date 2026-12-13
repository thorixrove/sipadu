const dateTimeFormat = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jayapura',
});

// "8 Des 2026 07.00" menurut WIT.
export function formatDateTimeWit(iso: string): string {
    return dateTimeFormat.format(new Date(iso));
}