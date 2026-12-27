import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-20">
      <h1 className="font-serif text-3xl font-semibold">Bu səhifəni tapa bilmədik</h1>
      <p className="mt-3 leading-relaxed text-muted">
        Ünvan səhv yazılıb və ya səhifə artıq yoxdur.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center font-medium text-forest underline underline-offset-4 hover:text-forest-deep"
      >
        Ana səhifəyə qayıt
      </Link>
    </main>
  );
}
