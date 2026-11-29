import React from 'react';
import { Link } from 'react-router-dom';
import { RouteAtlas } from './RouteAtlas';
import './landing.css';

/**
 * Public landing page at `/`.
 *
 * Explains SajhaLoad in the first viewport and moves visitors into real
 * product journeys. Primary CTA: "Try the live demo" -> coordinator
 * overview. No API calls are made here so the page stays readable when
 * the backend is offline. No invented metrics, testimonials, partners or
 * unsourced statistics.
 */
export const LandingPage: React.FC = () => {
  return (
    <div className="landing">
      {/* 1. Public navigation (separate from product app navigation) */}
      <header className="landing-nav">
        <Link to="/" className="landing-brand" aria-label="SajhaLoad home">
          <span className="landing-brand-mark" aria-hidden="true">सा</span>
          <span>
            SajhaLoad
            <span className="landing-brand-sub">Rural freight, moving together</span>
          </span>
        </Link>
        <nav className="landing-nav-links" aria-label="Landing page sections">
          <a className="landing-anchor" href="#how-it-works">How it works</a>
          <a className="landing-anchor" href="#who-it-serves">Who it serves</a>
          <a className="landing-anchor" href="#return-loads">Return loads</a>
          <Link className="landing-btn landing-btn--primary landing-btn--sm" to="/overview">
            Open demo
          </Link>
        </nav>
      </header>

      <main>
        {/* 2. Hero */}
        <section className="landing-hero">
          <div>
            <span className="landing-eyebrow">Rural freight, moving together</span>
            <h1 className="landing-headline">
              More produce moving.
              <br />
              <em>Fewer journeys wasted.</em>
            </h1>
            <p className="landing-support">
              Nearby farmers and small businesses often need to move smaller loads, while
              vehicles may have capacity going unused. SajhaLoad brings compatible shipment
              requests together, checks vehicle and route constraints, and proposes a shared
              journey with a clearer view of the cost.
            </p>
            <div className="landing-cta-row">
              <Link className="landing-btn landing-btn--primary" to="/overview">
                Try the live demo
              </Link>
              <Link className="landing-btn landing-btn--secondary" to="/shipments?action=new">
                I have a load
              </Link>
              <Link className="landing-btn landing-btn--secondary" to="/vehicles?action=new">
                I have a vehicle
              </Link>
            </div>
            <div className="landing-cta-row">
              <a className="landing-textlink" href="#how-it-works">See how it works ↓</a>
            </div>
            <p className="landing-trust">
              Explore with reproducible demo data. No real bookings or farmer transactions
              are created in the demo.
            </p>
          </div>
          <RouteAtlas />
        </section>

        {/* 3. Problem */}
        <section className="landing-section landing-section--tint" aria-labelledby="problem-heading">
          <div className="landing-section-inner">
            <p className="landing-kicker">The problem</p>
            <h2 className="landing-h2" id="problem-heading">
              A full truck is useful. A coordinated journey is better.
            </h2>
            <div className="landing-problem-grid">
              <article className="landing-problem-card">
                <h3>Scattered loads</h3>
                <p>
                  Small shipment requests can be difficult to coordinate individually.
                </p>
              </article>
              <article className="landing-problem-card">
                <h3>Unused capacity</h3>
                <p>
                  Vehicles may travel with room left or return without a compatible load.
                </p>
              </article>
              <article className="landing-problem-card">
                <h3>Unclear trip economics</h3>
                <p>
                  Participants need a transparent view of how a shared trip is planned and
                  costs are allocated.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 4. How it works */}
        <section className="landing-section" id="how-it-works" aria-labelledby="how-heading">
          <p className="landing-kicker">How it works</p>
          <h2 className="landing-h2" id="how-heading">
            From separate requests to one considered route.
          </h2>
          <div className="landing-steps">
            <article className="landing-step">
              <span className="landing-step-number" aria-hidden="true">1</span>
              <h3>Register a load</h3>
              <p>Add commodity, quantity, pickup, destination and time needs.</p>
            </article>
            <article className="landing-step">
              <span className="landing-step-number" aria-hidden="true">2</span>
              <h3>Bring compatible loads together</h3>
              <p>Check geography, handling, capacity and time windows.</p>
            </article>
            <article className="landing-step">
              <span className="landing-step-number" aria-hidden="true">3</span>
              <h3>Plan the journey</h3>
              <p>Calculate feasible vehicle assignments and ordered stops.</p>
            </article>
            <article className="landing-step">
              <span className="landing-step-number" aria-hidden="true">4</span>
              <h3>See the split</h3>
              <p>Inspect estimated trip cost and each shipment's allocation.</p>
            </article>
          </div>
          <p className="landing-note">
            <span aria-hidden="true">✎</span>
            The optimiser proposes a plan. A person reviews and approves it before a trip
            is confirmed.
          </p>
        </section>

        {/* 5. Who it serves — the intended user journey */}
        <section className="landing-section landing-section--tint" id="who-it-serves" aria-labelledby="roles-heading">
          <div className="landing-section-inner">
            <p className="landing-kicker">The intended user journey</p>
            <h2 className="landing-h2" id="roles-heading">Choose your path.</h2>
            <div className="landing-roles">
              <article className="landing-role landing-role--farmer">
                <span className="landing-role-tag">Farmer · small business</span>
                <h3>Farmer</h3>
                <p>
                  Put a shipment on the board and see whether it can travel as part of a
                  compatible shared trip.
                </p>
                <Link className="landing-btn landing-btn--sm" to="/shipments?action=new">
                  Add a load
                </Link>
              </article>
              <article className="landing-role landing-role--transporter">
                <span className="landing-role-tag">Transporter · fleet owner</span>
                <h3>Transporter</h3>
                <p>
                  Share your vehicle capacity and availability, review proposed trips and
                  explore compatible return loads.
                </p>
                <Link className="landing-btn landing-btn--sm" to="/vehicles?action=new">
                  List a vehicle
                </Link>
              </article>
              <article className="landing-role landing-role--coordinator">
                <span className="landing-role-tag">Coordinator · demo operator</span>
                <h3>Coordinator</h3>
                <p>
                  Compare allocation approaches, inspect unassigned requests and understand
                  the trade-offs behind a proposed plan.
                </p>
                <Link className="landing-btn landing-btn--sm" to="/overview">
                  Open demo
                </Link>
              </article>
            </div>
            <span className="landing-flow-down" aria-hidden="true">↓</span>
            <div className="landing-stack-band">
              <strong>FastAPI + OR-Tools + Groq</strong>
              <span>Real data · Optimisation · Proposed trips · Cost allocation</span>
            </div>
          </div>
        </section>

        {/* 6. Product proof */}
        <section className="landing-section" aria-labelledby="proof-heading">
          <p className="landing-kicker">Product proof</p>
          <h2 className="landing-h2" id="proof-heading">
            Not just a booking screen. A planning engine.
          </h2>
          <div className="landing-proof-grid">
            <article className="landing-proof">
              <h3>Constraint-aware matching</h3>
              <p>
                Vehicle capacity, handling requirements, availability and time windows are
                checked before loads are grouped.
              </p>
            </article>
            <article className="landing-proof">
              <h3>Route and load planning</h3>
              <p>
                OR-Tools-based optimisation, with the route-distance source identified so
                estimates are never presented as measured roads.
              </p>
            </article>
            <article className="landing-proof">
              <h3>Transparent comparison</h3>
              <p>
                Compare SajhaLoad with independent allocation and greedy nearest-vehicle
                baselines on the same scenario, and inspect the actual metrics.
              </p>
            </article>
          </div>
        </section>

        {/* 7. Return loads */}
        <section className="landing-section" id="return-loads" aria-labelledby="return-heading">
          <div className="landing-return">
            <div>
              <h2 className="landing-h2" id="return-heading">
                The return journey deserves a second look.
              </h2>
              <p>
                After a delivery, SajhaLoad can look for a compatible shipment near the
                vehicle's destination and assess whether it fits the return direction,
                remaining capacity and time constraints.
              </p>
              <Link className="landing-btn" to="/return-loads">
                Explore return loads
              </Link>
            </div>
            <p className="landing-return-note">
              Candidates are suggestions, not confirmed bookings. Every return-load
              proposal is re-checked for feasibility and needs explicit approval.
            </p>
          </div>
        </section>

        {/* 8. Closing CTA */}
        <section className="landing-section landing-section--tint" aria-labelledby="closing-heading">
          <div className="landing-section-inner landing-closing">
            <h2 className="landing-h2" id="closing-heading">
              See what better coordination could look like.
            </h2>
            <p className="landing-lede" style={{ margin: '0 auto 24px' }}>
              Start with a reproducible demo scenario. Add sample loads, compare planning
              approaches and inspect the trips the system proposes.
            </p>
            <Link className="landing-btn landing-btn--primary" to="/overview">
              Try the live demo
            </Link>
          </div>
        </section>
      </main>

      {/* 9. Footer with prototype disclosure */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div>
            <strong>SajhaLoad</strong>
            <p>
              SajhaLoad is a prototype. Demo records and benchmark outputs are synthetic
              and do not represent actual farmer or transporter transactions.
            </p>
          </div>
          <div className="landing-footer-meta">
            SAJHALOAD · RURAL FREIGHT COORDINATION
            <br />
            RURAL FMCG &amp; LOGISTICS
          </div>
        </div>
      </footer>
    </div>
  );
};
