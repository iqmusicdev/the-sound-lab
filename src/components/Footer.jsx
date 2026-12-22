import { CONTACT_HREF } from "../lib/site.js";

export default function Footer() {
  return (
    <footer className="site-footer section-wrap" id="contact">
      <a className="footer-brand" href="#home">THE SOUND LAB<span className="accent">.</span></a>
      <span>ANDRÉS RESTREPO © 2026</span>
      <a href={CONTACT_HREF}>LET'S CONNECT ↗</a>
    </footer>
  );
}