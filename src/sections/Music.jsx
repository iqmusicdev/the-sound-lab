import { lazy, Suspense } from "react";
import TrackPlayer from "../components/TrackPlayer.jsx";

const RingsCanvas = lazy(() => import("../components/SculptureCanvas.jsx").then((module) => ({ default: module.RingsCanvas })));

export default function Music() {
  return (
    <section id="music" className="music-section">
      <div className="music-heading">
        <p className="music-kicker"></p>
        <p className="music-index">A SPACE FOR SOUND</p>
      </div>

      <div className="music-content">
        <div className="music-visual-column">
          <div className="music-intro">
          <p className="music-eyebrow">LISTENING ROOM / UNRELEASED</p>
          <h2>Sound in <span>Motion.</span></h2>
          <p className="music-description">
            Unreleased sketches and tracks from the studio.
            Press play and let the rings listen.
          </p>
          </div>
          <div className="music-rings-stage" aria-label="Animated frequency rings">
            <Suspense fallback={<div className="music-rings-loading" /> }><RingsCanvas /></Suspense>
          </div>
        </div>

        <TrackPlayer />
      </div>

      <div className="music-footer">
        <span>UNRELEASED PREVIEWS</span>
        <span>LISTEN WITH HEADPHONES</span>
      </div>
    </section>
  );
}
