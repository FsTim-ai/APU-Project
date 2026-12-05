import { CategoryGrid, Collections, CreatorCta, Featured, Hero, HowItWorks, SearchPanel } from "@/components/home/Sections";

export default function Home() {
  return (
    <div className="space-y-16 sm:space-y-20">
      <div>
        <Hero />
        <SearchPanel />
      </div>
      <CategoryGrid />
      <Featured />
      <HowItWorks />
      <Collections />
      <CreatorCta />
    </div>
  );
}
