import { getAllTopics } from "@/controllers/topicController";
import TopicCard from "@/views/components/TopicCard";

export default function HomePage() {
  const topics = getAllTopics();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#1e3a5f] mb-2">Math Topics</h1>
        <p className="text-slate-500">
          Pick a topic and work through lessons with interactive visualizations.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {topics.map((topic) => (
          <TopicCard key={topic.slug} topic={topic} />
        ))}
      </div>
    </div>
  );
}
