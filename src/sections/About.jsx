import React from 'react';

// El resto del código que ya existe...
export default function About() {
  return (
    <section className="about-section section-wrap" id="about">
      <p className="eyebrow">A LITTLE ABOUT THE PRACTICE</p>
      <div className="about-content">
        <h2>Curiosity is the<br />starting point<span className="accent">.</span></h2>
        <div className="about-copy">
          <p>
            I'm Andrés Restrepo — a music producer and creative developer
            interested in the relationship between sound, technology and design.
          </p>
          <p>
            THE SOUND LAB is my personal space to explore ideas, build digital
            experiences and experiment with sound.
          </p>
          <a className="text-link" href="mailto:hello@thesoundlab.example">GET IN TOUCH <span>↗</span></a>
        </div>
      </div>
    </section>
  );
}