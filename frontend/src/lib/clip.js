/** Clips play silently as moving posters, so they stay short and small. */
export const CLIP_SECONDS = 15;
const LONG_SIDE = 960;
const SMALL_ENOUGH = 2 * 1024 * 1024;
const FORMATS = [
  "video/mp4;codecs=avc1.4D401F",
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm",
];

/**
 * Turn a phone video into a silent 960 px clip by playing it onto a canvas and
 * recording that. This takes as long as the clip lasts.
 */
export async function prepareClip(file, onProgress) {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  try {
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve;
      video.onerror = () => reject(new Error("Unreadable clip"));
      video.src = url;
    });
    if (!video.videoWidth) throw new Error("Unreadable clip");
    if (
      ["video/mp4", "video/webm"].includes(file.type) &&
      file.size <= SMALL_ENOUGH &&
      video.duration <= CLIP_SECONDS
    )
      return file;

    const type = FORMATS.find((name) =>
      window.MediaRecorder?.isTypeSupported(name),
    );
    if (!type) throw new Error("Cannot convert here");
    const scale = Math.min(
      1,
      LONG_SIDE / Math.max(video.videoWidth, video.videoHeight),
    );
    const canvas = document.createElement("canvas");
    // Video encoders need even sides.
    canvas.width = Math.round((video.videoWidth * scale) / 2) * 2;
    canvas.height = Math.round((video.videoHeight * scale) / 2) * 2;
    const pen = canvas.getContext("2d");
    const draw = () => pen.drawImage(video, 0, 0, canvas.width, canvas.height);
    draw();
    const recorder = new MediaRecorder(canvas.captureStream(30), {
      mimeType: type,
      videoBitsPerSecond: 1_600_000,
    });
    const chunks = [];
    recorder.ondataavailable = ({ data }) => data.size && chunks.push(data);
    const length = Math.min(CLIP_SECONDS, video.duration || CLIP_SECONDS);
    await new Promise((resolve, reject) => {
      // A timer, not an animation frame, keeps going if the tab is hidden.
      const timer = setInterval(() => {
        draw();
        onProgress?.(Math.min(1, video.currentTime / length));
        if (video.ended || video.currentTime >= length) recorder.stop();
      }, 1000 / 30);
      const end = (settle) => (value) => {
        clearInterval(timer);
        video.pause();
        settle(value);
      };
      recorder.onstop = end(resolve);
      recorder.onerror = end(reject);
      recorder.start();
      video.play().catch(end(reject));
    });
    return new Blob(chunks, { type: type.split(";")[0] });
  } finally {
    URL.revokeObjectURL(url);
  }
}
