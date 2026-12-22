const initials = (name) =>
  name
    .split(/\s+/)
    .filter((_, i, words) => i === 0 || i === words.length - 1)
    .map((word) => [...word][0])
    .join("")
    .toUpperCase();

/** A member's photo, or their initials while there is none. */
export default function Portrait({ person }) {
  // A stock photo is not the person, so do not describe it as them.
  if (person.image)
    return (
      <img
        src={person.image}
        alt={person.placeholder ? "" : person.title}
        loading="lazy"
      />
    );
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
