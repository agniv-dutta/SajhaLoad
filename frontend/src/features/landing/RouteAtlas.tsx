import React from 'react';

/**
 * Original SVG/CSS route atlas: several village pickup points joining a
 * shared journey to a mandi.
 *
 * This is an ILLUSTRATION of the product concept - it is not live data and
 * contains no real locations or people. The route draws once and markers
 * appear in sequence; the global prefers-reduced-motion rule in global.css
 * disables the animation automatically.
 */
export const RouteAtlas: React.FC = () => {
  return (
    <div className="landing-atlas" role="img"
      aria-label="Illustrative route map: three village pickup points share one vehicle journey to a mandi delivery point.">
      <span className="landing-atlas-flag">ILLUSTRATIVE</span>
      <svg viewBox="0 0 520 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        {/* Ledger grid */}
        <defs>
          <pattern id="atlas-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#433350" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="520" height="400" fill="#30243B" />
        <rect width="520" height="400" fill="url(#atlas-grid)" />

        {/* Dotted field boundaries for a map-like feel */}
        <path d="M 40 330 Q 160 300 300 336 T 500 320" fill="none" stroke="#4B3B5B" strokeWidth="1.5" strokeDasharray="2 7" />

        {/* Shared route: three pickups converge, then run to the mandi */}
        <path
          className="atlas-route"
          d="M 86 96 C 160 130, 190 170, 236 196 C 290 226, 300 250, 352 268"
          fill="none"
          stroke="#F3BE43"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="620"
        />
        <path
          className="atlas-route"
          d="M 96 250 C 150 240, 190 224, 236 208"
          fill="none"
          stroke="#F3BE43"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="620"
          style={{ animationDelay: '0.35s' }}
        />
        <path
          className="atlas-route"
          d="M 130 330 C 170 300, 200 260, 238 220"
          fill="none"
          stroke="#F3BE43"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="620"
          style={{ animationDelay: '0.55s' }}
        />
        <path
          className="atlas-route"
          d="M 352 268 C 392 282, 410 300, 434 330"
          fill="none"
          stroke="#A9C9D2"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="620"
          style={{ animationDelay: '1.4s' }}
        />

        {/* Village pickup markers (numbered stop markers) */}
        <g className="atlas-marker atlas-marker--1">
          <circle cx="86" cy="96" r="13" fill="#F3BE43" stroke="#1E1626" strokeWidth="2" />
          <text x="86" y="101" textAnchor="middle" fontSize="13" fontWeight="700" fill="#30243B" fontFamily="IBM Plex Mono, monospace">1</text>
          <text x="106" y="92" fontSize="12" fill="#FFFCF5" fontFamily="Instrument Sans, sans-serif">Village pickup</text>
          <text x="106" y="107" fontSize="10" fill="#A9C9D2" fontFamily="IBM Plex Mono, monospace">400 kg · onions</text>
        </g>

        <g className="atlas-marker atlas-marker--2">
          <circle cx="96" cy="250" r="13" fill="#F3BE43" stroke="#1E1626" strokeWidth="2" />
          <text x="96" y="255" textAnchor="middle" fontSize="13" fontWeight="700" fill="#30243B" fontFamily="IBM Plex Mono, monospace">2</text>
          <text x="116" y="246" fontSize="12" fill="#FFFCF5" fontFamily="Instrument Sans, sans-serif">Village pickup</text>
          <text x="116" y="261" fontSize="10" fill="#A9C9D2" fontFamily="IBM Plex Mono, monospace">350 kg · tomatoes</text>
        </g>

        <g className="atlas-marker atlas-marker--3">
          <circle cx="130" cy="330" r="13" fill="#F3BE43" stroke="#1E1626" strokeWidth="2" />
          <text x="130" y="335" textAnchor="middle" fontSize="13" fontWeight="700" fill="#30243B" fontFamily="IBM Plex Mono, monospace">3</text>
          <text x="150" y="326" fontSize="12" fill="#FFFCF5" fontFamily="Instrument Sans, sans-serif">Farm pool</text>
          <text x="150" y="341" fontSize="10" fill="#A9C9D2" fontFamily="IBM Plex Mono, monospace">250 kg · grains</text>
        </g>

        {/* Convergence label */}
        <g className="atlas-marker atlas-marker--3">
          <rect x="214" y="146" width="118" height="24" rx="3" fill="#655274" stroke="#A9C9D2" strokeWidth="1" />
          <text x="273" y="162" textAnchor="middle" fontSize="11" fill="#FFFCF5" fontFamily="IBM Plex Mono, monospace">Shared pickup</text>
        </g>

        {/* Vehicle capacity capsule along the shared route */}
        <g className="atlas-marker atlas-marker--mandi">
          <rect x="300" y="216" width="132" height="26" rx="13" fill="#FFFCF5" stroke="#30243B" strokeWidth="1.5" />
          <text x="366" y="233" textAnchor="middle" fontSize="11" fontWeight="600" fill="#30243B" fontFamily="IBM Plex Mono, monospace">Vehicle capacity</text>
          <text x="366" y="256" textAnchor="middle" fontSize="10" fill="#A9C9D2" fontFamily="IBM Plex Mono, monospace">1000 / 1500 kg used</text>
        </g>

        {/* Mandi delivery destination */}
        <g className="atlas-marker atlas-marker--mandi">
          <rect x="408" y="330" width="72" height="44" rx="4" fill="#356B4D" stroke="#FFFCF5" strokeWidth="2" />
          <path d="M 408 344 L 444 320 L 480 344" fill="none" stroke="#FFFCF5" strokeWidth="2.5" strokeLinecap="round" />
          <text x="444" y="364" textAnchor="middle" fontSize="11" fill="#FFFCF5" fontFamily="IBM Plex Mono, monospace">Mandi</text>
          <text x="444" y="392" textAnchor="middle" fontSize="11" fill="#F3BE43" fontFamily="Instrument Sans, sans-serif" fontWeight="600">Mandi delivery</text>
        </g>

        {/* Corner annotation */}
        <text x="16" y="386" fontSize="10" fill="#746B78" fontFamily="IBM Plex Mono, monospace">
          CORRIDOR SKETCH · NOT TO SCALE
        </text>
      </svg>
    </div>
  );
};
