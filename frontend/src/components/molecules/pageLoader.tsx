import Spinner from '@/components/atoms/spinner';

export default function PageLoader({ message = 'Memuat...' }: { message?: string }) {
    return (
        <div
            className="flex min-h-screen items-center justify-center gap-2 text-slate-600"
            role="status"
        >
            <Spinner className="size-5" />
            <span className="text-sm">{message}</span>
        </div>
    );
}