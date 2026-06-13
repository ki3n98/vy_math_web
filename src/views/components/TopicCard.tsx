import Link from "next/link";
import type { Topic } from "@/models/topic";

export default function TopicCard({ topic }: { topic: Topic }) {
  return (
    <Link
      href={`/topics/${topic.slug}`}
      className="group block bg-white rounded-2xl shadow-sm border border-slate-200 p-6 hover:shadow-md hover:border-orange-300 transition-all"
    >
      <span className="inline-block text-xs font-semibold uppercase tracking-wide text-orange-500 bg-orange-50 rounded-full px-3 py-1 mb-3">
        {topic.gradeLevel}
      </span>
      <h2 className="text-xl font-bold text-[#1e3a5f] group-hover:text-orange-600 transition-colors mb-2">
        {topic.title}
      </h2>
      <p className="text-slate-500 text-sm leading-relaxed">{topic.summary}</p>
      <div className="mt-4 text-xs text-slate-400">
        {topic.lessons.length} lesson{topic.lessons.length !== 1 ? "s" : ""}
      </div>
    </Link>
  );
}
