"use client";

import Link from "next/link";
import UnifiedTriangleViz from "./UnifiedTriangleViz";

export default function SimilarAnglesLayout() {
  return (
    <div className="fixed inset-0 z-50 bg-[#1a1a1a] flex flex-col">
      <div className="flex items-center gap-4 px-3 py-2 border-b border-[#2d2d2d] shrink-0">
        <Link
          href="/"
          className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#2a2a2a] border border-[#3d3d3d] text-xs text-[#aaa] hover:text-white hover:bg-[#333] transition-colors"
        >
          ← All Topics
        </Link>
        <span className="text-xs text-[#555]">Similar Triangles Explorer</span>
      </div>

      <UnifiedTriangleViz />
    </div>
  );
}
