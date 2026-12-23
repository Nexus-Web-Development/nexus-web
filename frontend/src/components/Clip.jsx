import { useEffect, useRef } from "react";
import { usePhone } from "../lib/phone.js";

/**
 * A silent looping clip. It loads and plays only while it is on screen, and
 * stays on its poster for reduced motion, data saver or `play={false}`.
 */
function Video({ src, poster, play = true, className }) {
  const video = useRef(null);
  useEffect(() => {
    const node = video.current;
    // React does not always write the attribute, and browsers block autoplay
    // of a clip that could make a sound.
    node.muted = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () => {
      if (play && visible && !calm.matches && !navigator.connection?.saveData)
        node.play().catch(() => {}); // Refused or interrupted: poster stays.
      else node.pause();
    };
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    watch.observe(node);
    calm.addEventListener("change", update);
    return () => {
      watch.disconnect();
      calm.removeEventListener("change", update);
      node.pause();
    };
  }, [play, src]);
  return (
    <video
      ref={video}
      className={className}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}

/**
 * A clip on computers and its poster on phones, so phones never download the
 * video. `onPhone` plays it there too, for a clip the visitor chose.
 */
export default function Clip({ onPhone = false, ...clip }) {
  const phone = usePhone();
  if (phone && !onPhone && clip.poster)
    return <img className={clip.className} src={clip.poster} alt="" />;
  return <Video {...clip} />;
}
