import { ProgramPage, programMetadata } from '@/components/ProgramPage';
const SLUG = 'ramadan-in-india';
export const generateMetadata = () => programMetadata(SLUG, 'Ramadan in India: feed a family', 'Give Zakat al-Fitr, Fitrana and Ramadan food relief to families across India.');
export default function Page() { return <ProgramPage slug={SLUG} heading="Ramadan in India: feed a family" />; }
