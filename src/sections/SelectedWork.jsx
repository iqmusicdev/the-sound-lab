import React from 'react';

// El resto del código que ya existe...
const projects = [
  {
    number: "01",
    category: "AUDIO",
    title: "Music production",
    description: "Electronic music, sound design and studio experiments.",
    visual: "visual-audio",
  },
  {
    number: "02",
    category: "DIGITAL",
    title: "Digital experiences",
    description: "Selected web projects and interactive interfaces.",
    visual: "visual-digital",
  },
  {
    number: "03",
    category: "EXPERIMENTS",
    title: "Visual laboratory",
    description: "Generative forms, motion studies and creative coding.",
    visual: "visual-lab",
  },
];

export default function SelectedWork() {
  return (
    <section className="work-section section-wrap" id="projects">
      <div className="section-heading">
        <div>
          <p className="eyebrow">A SELECTION OF MY PRACTICE</p>
          <h2>Selected work<span className="accent">.</span></h2>
        </div>
        <span className="section-count">[ 001 — 003 ]</span>
      </div>

      <div className="project-grid">
        {projects.map((project) => (
          <article className="project-card" key={project.number}>
            <div className={`project-visual ${project.visual}`}>
              <span className="visual-mark">{project.number}</span>
              <span className="visual-symbol" aria-hidden="true">
                {project.number === "01" ? "∿" : project.number === "02" ? "◈" : "◎"}
              </span>
              <span className="visual-open">↗</span>
            </div>
            <div className="project-info">
              <div>
                <p className="eyebrow">{project.category}</p>
                <h3>{project.title}</h3>
                <p className="project-description">{project.description}</p>
              </div>
              <span className="project-arrow">↗</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}