import { Checker } from "@/components/Checker";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl">
      <header className="p-4">
        <h1 className="text-3xl font-bold">FormReady</h1>
        <p className="mt-1 text-slate-700">
          Check your files against exam and job form upload rules. Files stay on your device and are never uploaded.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          The rules below are samples. Edit them to match the official notice for your form.
        </p>
      </header>
      <Checker />
    </main>
  );
}
