import CategoryFormPage from '@/components/pages/categoryFormPage';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <CategoryFormPage id={id} />;
}