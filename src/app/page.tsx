import Image from "next/image";
import { IdeaForm } from "@/components/idea-form";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-4 pb-12 sm:px-8 sm:pt-6">
      <header className="relative border-b border-stone pb-2.5 text-forest">
        <div className="absolute flex min-h-11 items-center gap-1.5 font-serif text-[1.0625rem] font-semibold tracking-tight sm:gap-2 sm:text-xl">
          <Image src="/icon.svg" width={32} height={32} alt="" className="size-6 sm:size-8" />
          İdeya dəftəri
        </div>
        <details className="group">
          <summary className="text-action ml-auto w-fit">
            Necə işləyir?
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 16 16"
              className="group-open:rotate-180"
            >
              <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </summary>
          <p className="py-2 text-[0.9375rem] leading-relaxed text-muted">
            Hər ideyanı oxuyuruq. İdeyanızı seçsək, sizinlə əlaqə saxlayırıq. Tətbiq hazır olanda
            onu sosial şəbəkələrdə paylaşırıq.
          </p>
        </details>
      </header>

      <div className="grid grid-cols-[65%_35%] items-center pt-4 pb-5 sm:grid-cols-[60%_40%] sm:py-5">
        <h1 className="font-serif text-[7.45vw] leading-[1.07] font-semibold tracking-[-0.042em] sm:text-[min(6.45vw,3.125rem)]">
          Öyrətməyi nə <br />
          <span className="relative inline-block text-forest">
            asanlaşdırardı?
            <svg
              aria-hidden="true"
              viewBox="0 0 300 14"
              preserveAspectRatio="none"
              className="absolute -bottom-2.5 left-[1%] h-3 w-[96%]"
            >
              <path d="M3 10 Q127 -2 296 6 Q200 4 102 10 L14 13Z" fill="#edb451" />
              <path d="M27 11Q148 2 289 8" stroke="#edb451" fill="none" strokeWidth="2" />
            </svg>
          </span>
        </h1>
        <Image
          src="/notebook.svg"
          width={280}
          height={218}
          alt=""
          loading="eager"
          className="w-full sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:max-w-64 sm:justify-self-end"
        />
        <p className="col-span-2 mt-3 text-[0.9375rem] leading-relaxed text-balance text-muted sm:col-span-1 sm:mt-4 sm:text-base">
          Dərsdə və ya evdə qarşılaşdığınız bir çətinliyi yazın. Ən faydalı ideyaları seçib pulsuz
          tətbiqə çeviririk.
        </p>
      </div>

      <IdeaForm />
    </main>
  );
}
