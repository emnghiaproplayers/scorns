import { Reveal } from '@/components/motion/reveal';

export function SectionHeading({ id, title, lead }: { id: string; title: string; lead: string }) {
  return (
    <Reveal className="flex flex-col items-center gap-2 text-center">
      <h2 id={id} className="text-3xl sm:text-4xl">
        {title}
      </h2>
      <span className="h-1 w-16 rounded-full bg-ring" aria-hidden="true" />
      <p className="max-w-xl text-muted-foreground">{lead}</p>
    </Reveal>
  );
}
