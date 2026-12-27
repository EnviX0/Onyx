import Link from "next/link";
import { EmptyLegForm } from "@/components/empty-leg-form";
import { FlightRouteMap } from "@/components/flight-route-map";
import { SpinningGlobe } from "@/components/spinning-globe";
import styles from "./page.module.css";

const smallerCategories = ["Turboprop", "Light jet", "Midsize jet", "Super-midsize jet"];

const sourcedAircraft = ["Phenom", "Citation", "Challenger", "Falcon", "Gulfstream", "Global"];

const featuredCategories = [
  { name: "Heavy jet", image: "/images/private-jet-approach.jpg", alt: "Private jet on final approach" },
  { name: "Ultra-long-range", image: "/images/private-jet-ulr.jpg", alt: "Ultra-long-range private jet on the tarmac at sunset" },
];

const process = [
  ["Share your itinerary", "Routes, timing, passenger count, and the details that matter."],
  ["We source options", "Selected operators and brokers prepare options for review."],
  ["Compare privately", "Review approved aircraft and pricing through a secure link."],
];

const faq = [
  ["Does a quote guarantee the aircraft?", "No. Pricing and aircraft availability remain subject to final operator confirmation."],
  ["Does Onyx book automatically?", "No. In this MVP, a representative confirms availability, contracts, and payment manually."],
  ["Can I request multiple stops?", "Yes. Select a multi-city trip and add up to eight flight legs."],
  ["Will operators receive my personal details?", "Providers receive only the trip information needed to prepare an option."],
];

export default function Home() {
  return (
    <>
      <section className={styles.hero}>
        <div>
          <p className="eyebrow">PRIVATE CHARTER</p>
          <h1>Private jet quotes, reimagined.</h1>
          <p className="lede">Tell us where you need to be. We source and review suitable charter options so you can compare with confidence.</p>
          <Link className="button" href="/request-quote">Request a Quote</Link>
        </div>
        <SpinningGlobe />
      </section>

      <section className={styles.sourced} aria-labelledby="sourced-aircraft">
        <p id="sourced-aircraft" className="eyebrow">AIRCRAFT WE CAN SOURCE</p>
        <ul>
          {sourcedAircraft.map((name) => <li key={name}>{name}</li>)}
        </ul>
      </section>

      <section className="section">
        <div className="column-list">
          <div><h3>Human-reviewed options</h3></div>
          <div><h3>Secure, private comparison</h3></div>
          <div><h3>No automatic booking</h3></div>
        </div>
      </section>

      <section className="section">
        <div className="section-intro">
          <p className="eyebrow">SAMPLE MISSIONS</p>
          <h2>Every route, mapped.</h2>
          <p className="lede">A sample of the missions Onyx coordinates most often. Switch routes to see how distance and timing shape the aircraft we recommend.</p>
        </div>
        <FlightRouteMap />
      </section>

      <section id="how-it-works" className="section">
        <div className="section-intro">
          <p className="eyebrow">HOW IT WORKS</p>
          <h2>Deliberate at every step.</h2>
          <p className="lede">Every request gets a single point of contact, from the first message to the final comparison.</p>
        </div>
        <div className="row-list two-column">
          {process.map(([title, text]) => <article key={title}><h3>{title}</h3><p>{text}</p></article>)}
        </div>
        <p className={styles.broker}><strong>Onyx is a charter broker, not an aircraft operator.</strong> Every flight we arrange is flown by an independent, licensed operator that has full operational control of the flight.</p>
      </section>

      <section className="editorial">
        <img src="/images/private-jet-takeoff.jpg" alt="Private jet taking off through warm sunset light" />
        <div>
          <p className="eyebrow">THE RIGHT AIRCRAFT</p>
          <h2>Quietly exacting.</h2>
          <p className="lede">We don&rsquo;t sell seats. Every shortlisted option is considered against the realities of your journey, from cabin comfort and luggage to timing and airport access.</p>
        </div>
      </section>

      <section className="section">
        <div className="section-intro">
          <p className="eyebrow">AIRCRAFT</p>
          <h2>Right-sized for the mission.</h2>
          <p className="lede">Range, cabin, baggage, runway access, and passenger comfort all shape the right choice.</p>
        </div>
        <div className={styles.featured}>
          {featuredCategories.map((category) => (
            <figure key={category.name}>
              <img src={category.image} alt={category.alt} />
              <figcaption>{category.name}</figcaption>
            </figure>
          ))}
        </div>
        <ul className={styles.categories}>
          {smallerCategories.map((name) => <li key={name}>{name}</li>)}
        </ul>
        <Link className="text-link" href="/aircraft">Explore categories &rarr;</Link>
      </section>

      <section className="editorial editorial-reverse">
        <img src="/images/private-aviation-ramp.jpg" alt="Private aviation ramp at dusk" />
        <div>
          <p className="eyebrow">BUSINESS TRAVEL</p>
          <h2>Complex schedules deserve a calm process.</h2>
          <p className="lede">Multi-city itineraries, team travel, and time-sensitive missions handled with one point of contact.</p>
          <Link className="text-link" href="/request-quote">Plan business travel &rarr;</Link>
        </div>
      </section>

      <section className={`section ${styles.emptyLeg}`}>
        <div>
          <p className="eyebrow">EMPTY LEGS</p>
          <h2>Flexible by design?</h2>
          <p className="lede">Tell us the routes and dates you can flex. This is an expression of interest, not guaranteed inventory.</p>
        </div>
        <EmptyLegForm />
      </section>

      <section className="section">
        <div className="section-intro">
          <p className="eyebrow">QUESTIONS</p>
          <h2>Before you request.</h2>
        </div>
        <div className={styles.faqList}>
          {faq.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="cta">
        <h2>Start with the itinerary.</h2>
        <Link className="button" href="/request-quote">Request a Quote</Link>
      </section>
    </>
  );
}
