import React from 'react';

// El resto del código que ya existe...
const links = [
  ["Music", "#music"],
  ["Projects", "#projects"],
  ["About", "#about"],
  ["Contact", "#contact"],
];

export default function Header() {
  return (
    <header className="site-header">
      <a className="brand" href="#home" aria-label="The Sound Lab home">
        <span className="brand-name">THE SOUND LAB<span className="accent">.</span></span>
        <span className="brand-owner">ANDRÉS RESTREPO</span>
      </a>

      <nav className="main-nav" aria-label="Main navigation">
        {links.map(([label, href]) => (
          <a key={label} href={href}>{label}</a>
        ))}
      </nav>

      <span className="header-index">INDEPENDENT CREATIVE SPACE&nbsp; / &nbsp;001</span>
    </header>
  );
}