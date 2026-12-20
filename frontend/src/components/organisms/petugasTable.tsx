import { KeyRound, Pencil, Trash2 } from 'lucide-react';
import IconButton from '@/components/atoms/iconButton';
import PasswordStatusBadge from '@/components/atoms/passwordStatusBadge';
import { formatPhone } from '@/lib/date';
import type { PublicUser } from '@/types/user';

interface PetugasTableProps {
    items: PublicUser[];
    // Nomor urut pertama pada halaman ini minus satu.
    offset: number;
    loading: boolean;
    onEdit: (user: PublicUser) => void;
    onResetPassword: (user: PublicUser) => void;
    onDelete: (user: PublicUser) => void;
}

const headCell =
    'px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600';
const cell = 'px-3 py-2.5 text-sm text-slate-800 whitespace-nowrap';

export default function PetugasTable({
    items,
    offset,
    loading,
    onEdit,
    onResetPassword,
    onDelete,
}: PetugasTableProps) {
    return (
        <div className="overflow-x-auto rounded-lg border border-slate-200" aria-busy={loading}>
            <table className="min-w-full divide-y divide-slate-200">
                <caption className="sr-only">Daftar petugas</caption>
                <thead className="bg-slate-100">
                    <tr>
                        {['No', 'Nama Petugas', 'Username', 'Phone', 'Kategori', 'Status Password', 'Aksi'].map(
                            (title) => (
                                <th key={title} scope="col" className={headCell}>
                                    {title}
                                </th>
                            ),
                        )}
                    </tr>
                </thead>
                <tbody
                    className={loading ? 'divide-y divide-slate-100 opacity-60' : 'divide-y divide-slate-100'}
                >
                    {items.length === 0 && (
                        <tr>
                            <td colSpan={7} className="px-3 py-10 text-center text-sm text-slate-500">
                                {loading ? 'Memuat petugas...' : 'Belum ada petugas.'}
                            </td>
                        </tr>
                    )}
                    {items.map((user, index) => (
                        <tr key={user.id} className="hover:bg-slate-50">
                            <td className={cell}>{offset + index + 1}</td>
                            <td className={cell}>
                                {user.name}
                                {!user.isActive && (
                                    <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                                        Nonaktif
                                    </span>
                                )}
                            </td>
                            <td className={cell}>{user.username}</td>
                            <td className={cell}>{formatPhone(user.phone)}</td>
                            <td className={cell}>{user.category?.name ?? '-'}</td>
                            <td className={cell}>
                                <PasswordStatusBadge mustChange={user.mustChangePassword} />
                            </td>
                            <td className={cell}>
                                <div className="flex items-center gap-1">
                                    <IconButton
                                        label={`Reset password ${user.name}`}
                                        onClick={() => onResetPassword(user)}
                                    >
                                        <KeyRound className="size-4" aria-hidden="true" />
                                    </IconButton>
                                    <IconButton label={`Edit ${user.name}`} onClick={() => onEdit(user)}>
                                        <Pencil className="size-4" aria-hidden="true" />
                                    </IconButton>
                                    <IconButton
                                        label={`Hapus ${user.name}`}
                                        tone="danger"
                                        onClick={() => onDelete(user)}
                                    >
                                        <Trash2 className="size-4" aria-hidden="true" />
                                    </IconButton>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}