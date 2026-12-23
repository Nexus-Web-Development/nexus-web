import { useEffect, useRef, useState } from "react";
import "./contact.css";
import { channelIcons } from "./channelIcons.js";
import JumpLink from "../../components/JumpLink.jsx";
import PageHero, { SectionHead } from "../../components/PageHero.jsx";
import { usePageContent } from "../../lib/usePageContent.js";
import signSmall from "./assets/sign-1440.webp";
import sign from "./assets/sign-2560.webp";
import signTall from "./assets/sign-tall.webp";
import { links } from "../home/data.js";

const EMAIL = "nexus@muj.manipal.edu";

const contacts = [
  { name: "Aaroh Sinha", role: "President", phone: "+91 78980 40053" },
  { name: "Vedant Sharma", role: "Vice President", phone: "+91 86270 83330" },
];

const channels = [
  ["instagram", "Instagram", "@nexus_muj", links.instagram],
  ["linkedin", "LinkedIn", "Nexus, Manipal Jaipur", links.linkedin],
  ["discord", "Discord", "Join the server", links.discord],
  ["mail", "University email", EMAIL, "mailto:" + EMAIL],
  [
    "gmail",
    "Club Gmail",
    "manipalnexus@gmail.com",
    "mailto:manipalnexus@gmail.com",
  ],
];

const faqs = [
  [
    "What is Nexus?",
    "Nexus is the satellite and space-tech chapter of Manipal University Jaipur. It is a student club in the Department of Computer Science & Engineering, established in December 2020.",
  ],
  [
    "What kinds of events does Nexus organise?",
    "Original events such as treasure hunts and tech mysteries, plus talks and workshops. The Events page lists what is coming up and what has already happened.",
  ],
  [
    "Can non-engineering students join?",
    "Yes. The club needs writers, designers and organisers as much as it needs coders and builders. Send us a message and say what you enjoy doing.",
  ],
  [
    "Is there a membership fee?",
    "Yes, membership is ₹250. Message us before you pay anything so a team member can confirm the current process.",
  ],
  [
    "How can I contribute?",
    "Pick a committee on the Team page or an area on the Projects page, then write to us with the form above. You can also reach us on any channel listed here.",
  ],
];

function MessageForm() {
  const [draft, setDraft] = useState(null);
  const [copied, setCopied] = useState("");
  const status = useRef(null);
  useEffect(() => {
    if (draft) status.current.focus();
  }, [draft]);

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name) => data.get(name).trim();
    if (!value("message")) {
      const messageField = event.currentTarget.elements.namedItem("message");
      messageField.setCustomValidity("Enter a message");
      messageField.reportValidity();
      return;
    }
    const subject = "Nexus website message from " + value("name");
    const body = [
      "Name: " + value("name"),
      "Email: " + value("email"),
      ...(value("domain") ? ["Interested in: " + value("domain")] : []),
      "",
      value("message"),
    ].join("\n");
    setCopied("");
    setDraft({ subject, body });
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft.subject + "\n\n" + draft.body);
      setCopied("Message copied. Paste it into an email to " + EMAIL + ".");
    } catch {
      setCopied("Copying was blocked. Write to " + EMAIL + " instead.");
    }
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <label>
        Full name
        <input
          name="name"
          autoComplete="name"
          placeholder="Your name"
          maxLength={120}
          pattern=".*\S.*"
          title="Enter your name"
          required
        />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          maxLength={200}
          required
        />
      </label>
      <label className="contact-wide">
        <span>
          What interests you <small>(optional)</small>
        </span>
        <input
          name="domain"
          placeholder="Web development, events, satellites…"
          autoComplete="off"
          maxLength={200}
        />
      </label>
      <label className="contact-wide">
        Message
        <textarea
          name="message"
          rows={6}
          placeholder="What would you like to talk about?"
          maxLength={1500}
          onInput={(event) => event.currentTarget.setCustomValidity("")}
          required
        />
      </label>
      <div className="contact-send contact-wide">
        <button className="nx-btn" type="submit">
          Write the email <span aria-hidden="true">→</span>
        </button>
        <p>
          This opens your email app with the message filled in. Nothing is sent
          until you press send there.
        </p>
      </div>
      {draft && (
        <div
          className="contact-status contact-wide"
          role="status"
          tabIndex={-1}
          ref={status}
        >
          <p>
            {copied ||
              "Your email app should be open. If nothing happened, copy the message and send it yourself."}
          </p>
          <button
            className="nx-btn nx-btn-ghost nx-btn-small"
            type="button"
            onClick={copy}
          >
            Copy message
          </button>
        </div>
      )}
    </form>
  );
}

/** The Nexus sign, rendered from the logo's own shapes. */
function Sign() {
  return (
    <picture className="contact-sign" aria-hidden="true">
      <source media="(max-width: 900px)" srcSet={signTall} />
      <img
        src={sign}
        srcSet={`${signSmall} 1440w, ${sign} 2560w`}
        sizes="100vw"
        alt=""
        fetchpriority="high"
      />
    </picture>
  );
}

export default function ContactPage() {
  const { content } = usePageContent("contact");
  return (
    <>
      <PageHero
        page="contact"
        label="Open channel"
        title={content.title}
        description={content.description}
        readout={["Channel", "Open"]}
        backdrop={<Sign />}
      >
        <JumpLink className="nx-btn" to="message">
          Send a message <span aria-hidden="true">→</span>
        </JumpLink>
        <JumpLink className="nx-btn nx-btn-ghost" to="channels">
          All channels
        </JumpLink>
      </PageHero>

      <section
        className="nx-section contact-message"
        id="message"
        aria-labelledby="message-title"
      >
        <div className="nx-wrap contact-split">
          <div>
            <p className="nx-kicker nx-mono" data-reveal>
              <span>01</span> Your message
            </p>
            <h2 id="message-title" data-reveal>
              Get in touch<span className="nx-dot">.</span>
            </h2>
            <p className="nx-lede" data-reveal>
              Joining, collaborating, sponsoring or just curious: one message is
              enough to start.
            </p>
            <h3 className="nx-mono" data-reveal>
              Prefer to talk?
            </h3>
            <ul className="contact-people">
              {contacts.map(({ name, role, phone }) => (
                <li key={name} data-reveal>
                  <div>
                    <strong>{name}</strong>
                    <span>{role}</span>
                  </div>
                  <a href={"tel:" + phone.replaceAll(" ", "")}>{phone}</a>
                </li>
              ))}
            </ul>
          </div>
          <MessageForm />
        </div>
      </section>

      <section
        className="nx-section contact-channels"
        id="channels"
        aria-labelledby="channels-title"
      >
        <div className="nx-wrap">
          <SectionHead
            id="channels-title"
            index="02"
            label="Open channels"
            title="Find us elsewhere"
          />
          <ul>
            {channels.map(([icon, label, handle, href]) => (
              <li key={label} data-reveal>
                <a
                  className={"contact-" + icon}
                  href={href}
                  {...(href.startsWith("https:") && {
                    target: "_blank",
                    rel: "noreferrer",
                  })}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={channelIcons[icon]} />
                  </svg>
                  <strong>{label}</strong>
                  <span>{handle}</span>
                  <i aria-hidden="true">↗</i>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        className="nx-section contact-questions"
        aria-labelledby="faq-title"
      >
        <div className="nx-wrap contact-split">
          <div>
            <p className="nx-kicker nx-mono" data-reveal>
              <span>03</span> Quick answers
            </p>
            <h2 id="faq-title" data-reveal>
              Asked often<span className="nx-dot">.</span>
            </h2>
          </div>
          <div className="contact-faqs">
            {faqs.map(([question, answer]) => (
              <details className="contact-faq" key={question}>
                <summary>
                  {question}
                  <i aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
