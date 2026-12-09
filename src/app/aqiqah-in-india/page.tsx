import { ProgramPage, programMetadata } from '@/components/ProgramPage';
const SLUG = 'aqiqah-in-india';
export const generateMetadata = () => programMetadata(SLUG, 'Aqiqah in India: book your sacrifice', 'Book an Aqiqah sacrifice in India with Dua names and proof of distribution.');
export default function Page() { return <ProgramPage slug={SLUG} heading="Aqiqah in India: book your sacrifice" />; }
