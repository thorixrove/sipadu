import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Modal from './modal';

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    loading: boolean;
    error: string | null;
    onConfirm: () => void;
    onClose: () => void;
}

export default function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel,
    loading,
    error,
    onConfirm,
    onClose,
}: ConfirmDialogProps) {
    return (
        <Modal open={open} title={title} onClose={onClose}>
            <div className="space-y-4">
                {error && <Alert>{error}</Alert>}
                <p className="text-sm text-slate-700">{message}</p>
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Batal
                    </Button>
                    <Button variant="danger" onClick={onConfirm} loading={loading}>
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}