import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="bg-navy-900 border-b border-slate-200 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl font-bold text-[#1e3a5f]">Vy Math</span>
          <span className="text-sm text-slate-500 font-medium">
            Middle School
          </span>
        </Link>
        <Link
          href="/"
          className="text-sm text-[#1e3a5f] hover:text-orange-500 transition-colors font-medium"
        >
          All Topics
        </Link>
      </div>
    </nav>
  );
}
