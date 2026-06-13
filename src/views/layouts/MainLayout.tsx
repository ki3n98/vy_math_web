import Navbar from "@/views/components/Navbar";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-10">
        {children}
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-400">
        Vy Math — one topic at a time
      </footer>
    </div>
  );
}
