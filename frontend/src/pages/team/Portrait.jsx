function Photo({ person }) {
  function track({ currentTarget, clientX, clientY }) {
    const rect = currentTarget.getBoundingClientRect();
    currentTarget.style.setProperty("--spot-x", clientX - rect.left + "px");
    currentTarget.style.setProperty("--spot-y", clientY - rect.top + "px");
  }

  return (
    <span className="nx-portrait" onPointerEnter={track} onPointerMove={track}>
      <img
        src={person.image}
        alt={person.placeholder ? "" : person.title}
        loading="lazy"
      />
      <img
        className="nx-portrait-color"
        src={person.image}
        alt=""
        loading="lazy"
      />
    </span>
  );
}

const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .filter((_, i, words) => i === 0 || i === words.length - 1)
    .map((word) => [...word][0])
    .join("")
    .toUpperCase();

/** A member's photo, or their initials while there is none. */
export default function Portrait({ person }) {
  // A stock photo is not the person, so do not describe it as them.
  if (person.image) return <Photo key={person.image} person={person} />;
  return (
    <span className="nx-monogram" aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none">
        <ellipse cx="50" cy="50" rx="46" ry="17" />
        <circle cx="50" cy="50" r="30" />
      </svg>
      {initials(person.title)}
    </span>
  );
}
