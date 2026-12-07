import { Faq } from "@/components/Faq";
import { FeaturesGrid } from "@/components/FeaturesGrid";
import { FinalCta } from "@/components/FinalCta";
import { FloatingDock } from "@/components/FloatingDock";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { HonestCons } from "@/components/HonestCons";
import { PhoneStrip } from "@/components/PhoneStrip";
import { RecentPosts } from "@/components/RecentPosts";
import { QuickStart } from "@/components/QuickStart";
import { SecuritySection } from "@/components/SecuritySection";
import { SocialProofLine } from "@/components/SocialProofLine";
import { visiblePosts } from "@/lib/blog";
import { blogPosts } from "@/lib/source";

export default function Home(): React.JSX.Element {
  // Plain fields only: the MDX body in a post cannot cross to a Client Component.
  const recentPosts = visiblePosts(blogPosts)
    .slice(0, 3)
    .map(({ slug, title, description, pubDate, seriesPart, heroImage }) => ({
      slug,
      title,
      description,
      pubDate,
      seriesPart,
      heroImage,
    }));

  return (
    <div className="app-shell min-h-screen">
      <main>
        <Hero />
        <FeaturesGrid />
        <PhoneStrip />
        <SecuritySection />
        <HonestCons />
        <QuickStart />
        <SocialProofLine />
        <RecentPosts posts={recentPosts} />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <FloatingDock />
    </div>
  );
}
