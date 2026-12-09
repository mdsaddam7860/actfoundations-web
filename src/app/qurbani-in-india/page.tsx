import { ProgramPage, programMetadata } from '@/components/ProgramPage';
const SLUG = 'qurbani-in-india';
export const generateMetadata = () => programMetadata(SLUG, 'Qurbani in India: book your share', 'Book Qurbani (Udhiyah) shares in India with named Dua and photo or video proof.');
export default function Page() { return <ProgramPage slug={SLUG} heading="Qurbani in India: book your share" />; }
