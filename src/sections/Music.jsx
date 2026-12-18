import { lazy, Suspense } from "react";
import FluidText from "../components/FluidText.jsx";

const RingsCanvas = lazy(() => import("../components/SculptureCanvas.jsx").then((module) => ({ default: module.RingsCanvas })));

const SPOTIFY_ARTIST_URL = "https://open.spotify.com/artist/0YVquC9RaJLYFNmlJFzkTV";
const SPOTIFY_EMBED_URL = "https://open.spotify.com/embed/artist/0YVquC9RaJLYFNmlJFzkTV?utm_source=generator&theme=0";

export default function Music() {
  return (
    <section id="music" className="music-section">
      <div className="music-heading">
        <p className="music-kicker">THE SOUND LAB / 001</p>
        <p className="music-index">A SPACE FOR SOUND</p>
      </div>

      <div className="music-content">
        <div className="music-visual-column">
          <div className="music-intro">
          <p className="music-eyebrow">LISTENING ROOM / SPOTIFY</p>
          <h2>Sound in <span><FluidText>Motion.</FluidText></span></h2>
          <p className="music-description">
            A selection of sounds, rhythms and ideas in Music Production, Listen here or continue
            the experience on Spotify.
          </p>
          </div>
          <div className="music-rings-stage" aria-label="Animated frequency rings">
            <Suspense fallback={<div className="music-rings-loading" /> }><RingsCanvas /></Suspense>
          </div>
        </div>

        <div className="spotify-player">
          <div className="spotify-player__topline">
            <span>NOW PLAYING</span>
            <span>01 / ARTIST RADIO</span>
          </div>
          <iframe
            title="AYYBO on Spotify — temporary listening preview"
            src={SPOTIFY_EMBED_URL}
            width="100%"
            height="352"
            style={{ border: 0 }}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
          <div className="spotify-player__bottom">
            <span>PREVIEW ARTIST · AYYBO</span>
            <a href={SPOTIFY_ARTIST_URL} target="_blank" rel="noreferrer">
              OPEN IN SPOTIFY <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>

      <div className="music-footer">
        <span>EXTERNAL PLAYER / SPOTIFY</span>
        <span>LISTEN WITH HEADPHONES</span>
      </div>
    </section>
  );
}
