import { notFound } from "next/navigation";
import { getTopicBySlug, getAllTopics } from "@/controllers/topicController";
import SimilarAnglesLayout from "@/views/components/visualizations/SimilarAnglesLayout";
import Link from "next/link";

export async function generateStaticParams() {
  return getAllTopics().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const topic = getTopicBySlug(slug);
  return {
    title: topic ? `${topic.title} — Vy Math` : "Topic Not Found",
  };
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const topic = getTopicBySlug(slug);

  if (!topic) notFound();

  if (slug === "similar-angles") {
    return <SimilarAnglesLayout />;
  }

  const textLessons = topic.lessons.filter((l) => !l.hasVisualization);
  const vizLesson = topic.lessons.find((l) => l.hasVisualization);

  return (
    <div>
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-orange-500 transition-colors mb-6"
      >
        ← All Topics
      </Link>

      {/* Text zone */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 mb-8 max-w-2xl">
        <span className="inline-block text-xs font-semibold uppercase tracking-wide text-orange-500 bg-orange-50 rounded-full px-3 py-1 mb-3">
          {topic.gradeLevel}
        </span>
        <h1 className="text-3xl font-bold text-[#1e3a5f] mb-2">{topic.title}</h1>
        <p className="text-slate-500 mb-8 text-sm">{topic.summary}</p>

        <div className="space-y-8">
          {textLessons.map((lesson, idx) => (
            <section key={lesson.id}>
              <h2 className="text-base font-semibold text-[#1e3a5f] mb-2">
                <span className="text-orange-400 mr-2">{idx + 1}.</span>
                {lesson.title}
              </h2>
              <div className="text-sm leading-7 text-slate-600 whitespace-pre-line">
                {lesson.explanation}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* Canvas zone */}
      {vizLesson && (
        <div>
          <h2 className="text-base font-semibold text-[#1e3a5f] mb-1">
            <span className="text-orange-400 mr-2">{textLessons.length + 1}.</span>
            {vizLesson.title}
          </h2>
          <p className="text-sm text-slate-500 mb-4 leading-relaxed">
            {vizLesson.explanation}
          </p>
        </div>
      )}
    </div>
  );
}
