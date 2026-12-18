import FluidWordmark from "./FluidWordmark.jsx";

const links = [
  ["Music", "#music"],
  ["Store", "#store"],
  ["Lab", "#lab"],
  ["About", "#about"],
];

export default function Header() {
  return (
    <header className="site-header">
      <a className="brand" href="#home" aria-label="The Sound Lab home">
        <span className="brand-name"><FluidWordmark /></span>
        <span className="brand-owner">by ANDRÉS RESTREPO</span>
      </a>
      <nav className="main-nav" aria-label="Main navigation">
        {links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
      </nav>
      <span className="header-index">INDEPENDENT CREATIVE SPACE&nbsp; / &nbsp;001</span>
    </header>
  );
}
