import { CONTRACTS_MAJOR } from "@portfolio/contracts";
import { Reveal } from "@/components/motion/reveal";
import { Container, PageTitle, Section } from "@/components/site/section";

/** Placeholder until Phase 5 renders the home page from the theme registry. */
export default function Home() {
  return (
    <Container>
      <Section id="about" className="flex min-h-[60dvh] flex-col justify-center gap-4">
        <Reveal>
          <PageTitle>Md. Sabbir Hossain</PageTitle>
        </Reveal>
        <Reveal index={1}>
          <p className="text-lg text-primary">Full-stack Developer</p>
        </Reveal>
        <Reveal index={2}>
          <p className="text-sm text-muted-foreground">
            sabbirhossain.dev v2 is under construction (contracts {CONTRACTS_MAJOR}.x).
          </p>
        </Reveal>
      </Section>
    </Container>
  );
}
