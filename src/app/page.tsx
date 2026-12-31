import { Checker } from "@/components/Checker";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <header className="pt-4 lg:pt-6">
        <p className="flex items-center gap-2 font-display text-xl font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={28} height={28} />
          FormReady
        </p>
        <div className="mt-4 grid gap-3 lg:grid-cols-[5fr_2fr] lg:items-end lg:gap-10">
          <div>
            <h1 className="font-display text-[2rem] leading-[1.1] font-semibold text-balance sm:text-5xl">
              Because a 2&nbsp;KB mistake shouldn’t cost you an exam.
            </h1>
            <p className="mt-2 text-ink-soft sm:text-lg">
              Check your photo, signature and documents against your form’s upload rules, and fix the images that fail.
            </p>
          </div>
          <p className="flex gap-3 rounded-xl border border-line bg-white p-3 text-sm sm:text-base">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
            <span>
              <strong>Your files never leave your device.</strong> Only the notice text you paste is sent to AI.
            </span>
          </p>
        </div>
      </header>

      <main>
        <Checker />
      </main>

      <footer className="mt-12 border-t border-line py-8 text-sm text-ink-soft">
        <p className="font-display text-base font-bold text-ink">FormReady</p>
        <p className="mt-1 max-w-2xl">
          Always compare with the official notice before you submit. FormReady is not connected with any exam board or
          employer. No account, no database: your files are checked in your browser.
        </p>
      </footer>
    </div>
  );
}
