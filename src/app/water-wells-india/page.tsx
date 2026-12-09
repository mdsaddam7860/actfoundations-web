import { ProgramPage, programMetadata } from '@/components/ProgramPage';
const SLUG = 'water-wells-india';
export const generateMetadata = () => programMetadata(SLUG, 'Water wells and hand pumps in India', 'Fund a hand pump or borewell as Sadaqah Jariyah for a community in India.');
export default function Page() { return <ProgramPage slug={SLUG} heading="Water wells and hand pumps in India" />; }
