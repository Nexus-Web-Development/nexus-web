import { useSyncExternalStore } from "react";

// Phones and tablets: small screens, and touch screens held sideways.
const query = window.matchMedia(
  "(max-width: 900px), (hover: none) and (pointer: coarse)",
);
const listen = (changed) => {
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** True on phones and tablets, which get still images and smaller files. */
export const usePhone = () => useSyncExternalStore(listen, () => query.matches);
