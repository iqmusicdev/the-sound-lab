import React from 'react';

// El resto del código que ya existe...
import { useState } from "react";

export default function Hero() {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  function handlePointerMove(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    setPointer({ x, y });
  }

  return (
    <section className="hero section-wrap" id="home">
      <div className="hero-copy">
        <p className="eyebrow"><span className="status-dot" /> MUSIC PRODUCER & CREATIVE DEVELOPER</p>
        <h1>Exploring the<br />space between<br /><span>sound & design.</span></h1>
        <p className="hero-description">
          An independent creative space by Andrés Restrepo.
          Exploring sound, digital experiences and visual experimentation.
        </p>
        <a className="text-link" href="#projects">EXPLORE SELECTED WORK <span>↗</span></a>
      </div>

      <div
        className="sculpture-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setPointer({ x: 0, y: 0 })}
        aria-label="Interactive abstract sculpture placeholder"
      >
        <div
          className="sculpture"
          style={{
            "--rotate-y": `${pointer.x * 24}deg`,
            "--rotate-x": `${pointer.y * -18}deg`,
          }}
        >
          <div className="sculpture-core" />
          <div className="sculpture-ring ring-one" />
          <div className="sculpture-ring ring-two" />
          <div className="sculpture-ring ring-three" />
          <div className="sculpture-glow" />
        </div>
        <span className="stage-label">FORM STUDY Nº 001</span>
        <span className="stage-hint">MOVE YOUR CURSOR TO INTERACT</span>
      </div>

      <div className="hero-meta">
        <span>BASED IN BOGOTÁ, COLOMBIA</span>
        <span>SCROLL TO EXPLORE ↓</span>
        <span>DESIGN / SOUND / CODE</span>
      </div>
    </section>
  );
}