import React from 'react';
import Header from "./components/Header.jsx";
import Hero from "./sections/Hero.jsx";
import SelectedWork from "./sections/SelectedWork.jsx";
import About from "./sections/About.jsx";
import Footer from "./components/Footer.jsx";

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <SelectedWork />
        <About />
      </main>
      <Footer />
    </>
  );
}