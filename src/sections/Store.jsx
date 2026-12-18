import FluidText from "../components/FluidText.jsx";

const products = [
  { number: "01", type: "SAMPLE COLLECTION", name: "Dark Matter", detail: "Percussion / Textures / One-shots", status: "IN DEVELOPMENT" },
  { number: "02", type: "SYNTH PRESETS", name: "Organic Motion", detail: "Bass / Modulation / Atmospheres", status: "IN DEVELOPMENT" },
  { number: "03", type: "PRODUCTION TOOLS", name: "Rhythm Studies", detail: "Grooves / MIDI / Sequences", status: "IN DEVELOPMENT" },
];

function ProductArtwork({ product }) {
  const handlePointerMove = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    // Smaller rotation keeps the response subtle and controlled.
    event.currentTarget.style.setProperty("--pointer-x", (x * 5.5).toFixed(2) + "deg");
    event.currentTarget.style.setProperty("--pointer-y", (y * -5.5).toFixed(2) + "deg");
  };

  const resetPointer = (event) => {
    event.currentTarget.style.setProperty("--pointer-x", "0deg");
    event.currentTarget.style.setProperty("--pointer-y", "0deg");
  };

  return (
    <div
      className={`store-artwork store-artwork--${product.number}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
    >
      <span className="store-artwork__index">{product.number} / 03</span>

      <div className={`store-artwork__scene store-artwork__scene--${product.number}`} aria-hidden="true">
        {product.number === "01" && (
          <div className="matter-object">
            <span className="matter-object__halo" />
            <span className="matter-object__ring matter-object__ring--one" />
            <span className="matter-object__ring matter-object__ring--two" />
            <span className="matter-object__core" />
            <span className="matter-object__highlight" />
          </div>
        )}

        {product.number === "02" && (
          <div className="motion-object">
            <span className="motion-ribbon motion-ribbon--one" />
            <span className="motion-ribbon motion-ribbon--two" />
            <span className="motion-ribbon motion-ribbon--three" />
            <span className="motion-object__core" />
          </div>
        )}

        {product.number === "03" && (
          <div className="rhythm-object">
            <span className="rhythm-disc rhythm-disc--one" />
            <span className="rhythm-disc rhythm-disc--two" />
            <span className="rhythm-disc rhythm-disc--three" />
            <span className="rhythm-object__axis" />
            <span className="rhythm-object__core" />
          </div>
        )}
      </div>

      <span className="store-artwork__type">{product.type}</span>
      <span className="store-artwork__coordinate">TSL / OBJECT STUDY</span>
    </div>
  );
}

export default function Store() {
  return (
    <section className="store-section section-wrap" id="store">
      <div className="store-intro">
        <div>
          <p className="eyebrow">03 / SOUND PRODUCTS</p>
          <h2>Tools for your<br /><span><FluidText>next frequency.</FluidText></span></h2>
        </div>
        <p className="store-description">A growing collection of sounds, instruments and creative tools. Designed in the lab, made for the studio.</p>
      </div>
      <div className="store-grid">
        {products.map((product) => (
          <article className={`store-card store-card--${product.number}`} key={product.number}>
            <ProductArtwork product={product} />
            <div className="store-card__meta">
              <div>
                <span className="store-card__type">{product.type}</span>
                <h3>{product.name}</h3>
                <p>{product.detail}</p>
              </div>
              <span className="store-card__arrow" aria-hidden="true">↗</span>
            </div>
            <div className="store-card__bottom">
              <span>{product.status}</span>
              <span>SOON</span>
            </div>
          </article>
        ))}
      </div>
      <div className="store-footnote"><span>DESIGNED FOR SOUND EXPLORERS</span><span>COLLECTION 001 — 003</span></div>
    </section>
  );
}
