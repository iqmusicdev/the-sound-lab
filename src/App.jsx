import Header from "./components/Header.jsx";
import Hero from "./sections/Hero.jsx";
import Music from "./sections/Music.jsx";
import Store from "./sections/Store.jsx";
import Lab from "./sections/Lab.jsx";
import About from "./sections/About.jsx";
import Footer from "./components/Footer.jsx";
import LabArrival from "./components/LabArrival.jsx";
import { useReveal } from "./lib/reveal.js";

export default function App() {
  useReveal();

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Lab />
        <Store />
        <Music />
        <About />
      </main>
      <Footer />
      <LabArrival />
    </>
  );
}