import { Checker } from "@/components/Checker";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 pt-4 sm:px-6 lg:pt-8 xl:px-12">
      <Checker />

      <footer className="mt-12 border-t-3 border-ink py-8 text-center text-sm text-ink-soft">
        <p className="font-bold text-ink">Built for HackMas 2026</p>
        <p className="mx-auto mt-2 max-w-2xl">
          Always compare with the official notice before you submit. FormReady is not connected with any exam board or
          employer. No account, no database.
        </p>
      </footer>
    </div>
  );
}
