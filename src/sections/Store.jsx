const products = [
  { number: "01", type: "SAMPLE COLLECTION", name: "Dark Matter", detail: "Percussion / Textures / One-shots", status: "IN DEVELOPMENT", bars: [18,42,26,70,34,86,45,28,62,38,78,24,52,90,32,58,22,72,40,64,30,84,46,26] },
  { number: "02", type: "SYNTH PRESETS", name: "Organic Motion", detail: "Bass / Modulation / Atmospheres", status: "IN DEVELOPMENT", bars: [70,35,54,22,82,42,66,30,92,48,26,74,38,58,20,86,44,68,32,78,24,56,40,88] },
  { number: "03", type: "PRODUCTION TOOLS", name: "Rhythm Studies", detail: "Grooves / MIDI / Sequences", status: "IN DEVELOPMENT", bars: [24,60,34,76,28,52,88,40,66,22,72,46,92,32,58,26,80,38,64,20,74,44,86,30] },
];

function ProductArtwork({ product }) {
  return (
    <div className="store-artwork">
      <span className="store-artwork__index">{product.number} / SOUND OBJECT</span>
      <div className="store-artwork__orb" aria-hidden="true" />
      <div className="store-waveform" aria-hidden="true">
        {product.bars.map((height, index) => <i key={index} style={{ height: height + "%" }} />)}
      </div>
      <span className="store-artwork__type">{product.type}</span>
    </div>
  );
}

export default function Store() {
  return (
    <section className="store-section section-wrap" id="store">
      <div className="store-intro">
        <div>
          <p className="eyebrow">03 / SOUND PRODUCTS</p>
          <h2>Tools for your<br /><span>next frequency.</span></h2>
        </div>
        <p className="store-description">A growing collection of sounds, instruments and creative tools. Designed in the lab, made for the studio.</p>
      </div>
      <div className="store-grid">
        {products.map((product) => (
          <article className="store-card" key={product.number}>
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
