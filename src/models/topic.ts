export interface Lesson {
  id: string;
  title: string;
  explanation: string;
  hasVisualization: boolean;
}

export interface Topic {
  slug: string;
  title: string;
  gradeLevel: string;
  summary: string;
  lessons: Lesson[];
}
