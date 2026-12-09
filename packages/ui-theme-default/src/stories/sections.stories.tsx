import { homePageFixture, projectCardFixtures } from "@portfolio/contracts/fixtures";
import type { Story } from "@ladle/react";
import { HomeLayout } from "../layout/home-layout";
import { defaultTheme } from "../index";

/** Every home section rendered from its fixture VM (contracts 1.x). */
export const HomePage: Story = () => {
  const blocks = homePageFixture.sections;
  const render = (b: (typeof blocks)[number]) => {
    const C = defaultTheme.sections[b.key] as React.ComponentType<{
      vm: unknown;
      title: string | null;
    }>;
    return <C key={b.key} vm={b.vm} title={b.title} />;
  };
  return (
    <HomeLayout
      lead={blocks.filter((b) => b.key === "hero").map(render)}
      toc={[
        { id: "experience", label: "Experience" },
        { id: "projects", label: "Projects" },
      ]}
    >
      {blocks.filter((b) => b.key !== "hero").map(render)}
    </HomeLayout>
  );
};

const Featured = defaultTheme.sections["featured-projects"];
export const FeaturedProjects: Story = () => <Featured vm={projectCardFixtures} title={null} />;
