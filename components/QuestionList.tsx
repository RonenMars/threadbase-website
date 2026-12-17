import { SectionHeading } from "@/components/SectionHeading";

export interface Question {
  question: string;
  answer: string;
}

export function QuestionList({
  heading,
  items,
}: {
  heading: string;
  items: Question[];
}): React.JSX.Element {
  return (
    <section>
      <SectionHeading>{heading}</SectionHeading>
      <dl className="mt-6 space-y-6">
        {items.map((item) => (
          <div key={item.question}>
            <dt className="font-semibold text-primary">{item.question}</dt>
            <dd className="mt-2 leading-7 text-secondary">{item.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
