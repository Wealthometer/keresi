import type { Metadata } from 'next';
import Site from '@/components/Site';
import { decodeCard } from '@/lib/card';
import { loadCard } from '@/lib/store';

type Props = { params: Promise<{ id: string }> };
const read = async (id: string) => loadCard(id).catch(() => null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = await read((await params).id);
  const card = code ? decodeCard(code) : null;
  const title = card?.from ? `${card.from} wrapped something for you` : 'Someone wrapped something for you';
  return { title, description: 'Tap to open it.', openGraph: { title, description: 'Tap to open it.' }, robots: { index: false } };
}
export default async function CardPage({ params }: Props) {
  return <Site code={(await read((await params).id)) ?? undefined} lost />;
}
