import { IdeaForm } from "@/components/idea-form";

const steps = [
  { title: "İdeyanı yazın", text: "Qarşılaşdığınız çətinliyi öz sözlərinizlə izah edin." },
  { title: "Ən faydalılarını seçirik", text: "Daha çox insanın işinə yarayacaq ideyalara üstünlük veririk." },
  { title: "Hazırlayıb paylaşırıq", text: "Seçilən tətbiqi pulsuz hazırlayıb sosial şəbəkələrdə təqdim edirik." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-5 pt-8 pb-16 sm:px-8 lg:grid lg:grid-cols-[5fr_6fr] lg:gap-16 lg:pt-16 lg:pb-24">
      <header className="lg:sticky lg:top-16 lg:self-start">
        <p className="font-medium text-forest">Birlikdə yaradaq</p>
        <h1 className="mt-3 font-serif text-[2.125rem] leading-[1.15] font-semibold tracking-tight text-balance sm:text-5xl sm:leading-[1.1]">
          Öyrətməyi asanlaşdıracaq tətbiq hansı olardı?
        </h1>
        <p className="mt-5 max-w-prose text-[1.0625rem] leading-relaxed text-muted">
          Müəllim, valideyn və ya təhsil işçisisinizsə, uşaqlara nəyisə öyrədərkən sizi ən çox
          yoran çətinliyi bizə yazın. Bütün ideyaları oxuyuruq; hamısını hazırlaya bilməsək də, ən
          faydalılarını seçib pulsuz tətbiqə çeviririk.
        </p>

        <ol className="mt-8 border-t border-stone">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-4 border-b border-stone py-3.5">
              <span aria-hidden="true" className="w-5 shrink-0 font-serif text-xl leading-6 text-forest">
                {index + 1}.
              </span>
              <div>
                <p className="font-medium">{step.title}</p>
                <p className="mt-0.5 text-[0.9375rem] leading-snug text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </header>

      <div className="mt-10 lg:mt-0">
        <IdeaForm />
      </div>
    </main>
  );
}
