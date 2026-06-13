import type { Topic } from "@/models/topic";

const similarAngles: Topic = {
  slug: "similar-angles",
  title: "Similar Angles & Similar Figures",
  gradeLevel: "Grade 7",
  summary:
    "Discover how two shapes can be the same shape but different sizes — and why their angles always match perfectly.",
  lessons: [
    {
      id: "what-are-similar-figures",
      title: "What Are Similar Figures?",
      explanation: `Two figures are **similar** when they have the same shape but can be different sizes.

Think of a photograph and its thumbnail — same image, one just scaled down. The key properties of similar figures are:

- **Corresponding angles are equal.** Every angle in one figure matches an angle in the other.
- **Corresponding sides are proportional.** The ratio of matching side lengths is the same (called the **scale factor**).

For example, if triangle ABC is similar to triangle DEF, then:
∠A = ∠D,  ∠B = ∠E,  ∠C = ∠F

And: AB/DE = BC/EF = AC/DF`,
      hasVisualization: false,
    },
    {
      id: "angle-angle-similarity",
      title: "Angle-Angle (AA) Similarity",
      explanation: `The **Angle-Angle (AA) Criterion** is a shortcut: if two angles of one triangle equal two angles of another triangle, the triangles **must** be similar.

Why only two angles? Because the three angles of any triangle always add up to 180°. If two pairs match, the third pair automatically matches too.

**Example:**
Triangle 1 has angles 50°, 70°, 60°.
Triangle 2 has angles 50°, 70°, and … 60° (must be, since 180 − 50 − 70 = 60).

These triangles are similar by AA!`,
      hasVisualization: false,
    },
    {
      id: "scale-factor-visualization",
      title: "See It: Scale Factor in Action",
      explanation: `Two similar triangles sit on the canvas below. Drag either triangle to reposition it. Use the slider to resize triangle 2.

No matter how you scale or reposition them, the colored angle arcs always match — proving that similar figures keep identical angles regardless of size.`,
      hasVisualization: true,
    },
  ],
};

export default similarAngles;
