import { ProgramPage, programMetadata } from '@/components/ProgramPage';
const SLUG = 'orphan-sponsorship-india';
export const generateMetadata = () => programMetadata(SLUG, 'Orphan sponsorship in India', 'Sponsor an orphan in India with a monthly gift and receive updates.');
export default function Page() { return <ProgramPage slug={SLUG} heading="Orphan sponsorship in India" />; }
