import { useEffect, useRef, useState } from "react";
import { canDraw3d } from "../../../lib/graphics.js";
import { LAND_BITS, LAND_H, LAND_W } from "../lib/landmask.js";
import { MUJ } from "../data.js";
import cloudLarge from "../assets/earth/globe-cloud-3k.webp";
import cloudSmall from "../assets/earth/globe-cloud-1k.webp";
import dayLarge from "../assets/earth/globe-day-4k.webp";
import daySmall from "../assets/earth/globe-day-2k.webp";
import nightLarge from "../assets/earth/globe-night-4k.webp";
import nightSmall from "../assets/earth/globe-night-2k.webp";
import still from "../assets/earth/globe-still.webp";

const API = "https://api.wheretheiss.at/v1/satellites/25544";
const EARTH_KM = 6371;
const D2R = Math.PI / 180;

const landBits = Uint8Array.from(atob(LAND_BITS), (c) => c.charCodeAt(0));
const isLandCell = (x, y) => {
  const i = y * LAND_W + x;
  return (landBits[i >> 3] >> (i & 7)) & 1;
};
function overLand(lat, lon) {
  const x = Math.min(
    LAND_W - 1,
    Math.max(0, Math.floor(((lon + 180) / 360) * LAND_W)),
  );
  const y = Math.min(
    LAND_H - 1,
    Math.max(0, Math.floor(((90 - lat) / 180) * LAND_H)),
  );
  return Boolean(isLandCell(x, y));
}

function ecef(lat, lon, alt = 0) {
  const r = EARTH_KM + alt;
  return [
    r * Math.cos(lat * D2R) * Math.cos(lon * D2R),
    r * Math.cos(lat * D2R) * Math.sin(lon * D2R),
    r * Math.sin(lat * D2R),
  ];
}

function slantRange(a, b) {
  const p = ecef(a.lat, a.lon, a.alt || 0);
  const q = ecef(b.lat, b.lon, b.alt || 0);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/** How high the station stands above the campus horizon, in degrees. */
function elevation(iss, range) {
  if (!range) return 90;
  const r = EARTH_KM + iss.alt;
  const value = Math.max(
    -1,
    Math.min(
      1,
      (r * r - EARTH_KM * EARTH_KM - range * range) / (2 * EARTH_KM * range),
    ),
  );
  return Math.asin(value) / D2R;
}

const fmt = (n, d = 2) =>
  n.toLocaleString("en-IN", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

export default function GroundStation() {
  const wrapRef = useRef(null);
  const hostRef = useRef(null);
  const issRef = useRef(null);
  const mujRef = useRef(null);
  const globe = useRef(null);
  const data = useRef({ iss: null, track: null });
  const [iss, setIss] = useState(null);
  const [status, setStatus] = useState("acquiring");
  const [scene, setScene] = useState("waiting");
  const [focus, setFocus] = useState("station");

  // Telemetry polling, only while the section is on screen.
  useEffect(() => {
    const wrap = wrapRef.current;
    let visible = false;
    let timer = 0;
    let trackAt = 0;
    let alive = true;
    const ctrl = new AbortController();

    async function poll() {
      clearTimeout(timer);
      if (!alive || !visible || document.hidden) return;
      try {
        const now = Math.floor(Date.now() / 1000);
        if (now - trackAt > 120) {
          const stamps = Array.from(
            { length: 10 },
            (_, i) => now - 2400 + i * 600,
          );
          const r = await fetch(
            `${API}/positions?timestamps=${stamps.join(",")}&units=kilometers`,
            { signal: ctrl.signal },
          );
          if (r.ok) {
            data.current.track = {
              start: stamps[0],
              end: stamps.at(-1),
              points: (await r.json()).map((p) => [p.latitude, p.longitude]),
            };
            trackAt = now;
          }
        }
        const r = await fetch(`${API}?units=kilometers`, {
          signal: ctrl.signal,
        });
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        const next = {
          lat: j.latitude,
          lon: j.longitude,
          alt: j.altitude,
          vel: j.velocity,
          vis: j.visibility,
          ts: j.timestamp,
        };
        data.current.iss = next;
        globe.current?.update(data.current);
        if (alive) {
          setIss(next);
          setStatus("live");
        }
      } catch (e) {
        if (e.name === "AbortError") return;
        if (alive) setStatus("lost");
      }
      timer = setTimeout(poll, 5000);
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) poll();
      else clearTimeout(timer);
    });
    io.observe(wrap);
    const onVis = () => !document.hidden && visible && poll();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      ctrl.abort();
      clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // The globe loads only when the section is near.
  useEffect(() => {
    const stop = new AbortController();
    const fail = () => {
      if (stop.signal.aborted) return;
      globe.current = null;
      setScene("failed");
    };
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        if (navigator.connection?.saveData || !canDraw3d()) {
          fail();
          return;
        }
        try {
          const { createGlobe } = await import("../lib/globe.js");
          if (stop.signal.aborted) return;
          const made = await createGlobe({
            host: hostRef.current,
            labels: { station: issRef.current, home: mujRef.current },
            home: MUJ,
            maps:
              innerWidth < 900
                ? [daySmall, nightSmall, cloudSmall]
                : [dayLarge, nightLarge, cloudLarge],
            onLost: fail,
            signal: stop.signal,
          });
          if (stop.signal.aborted || !made) return;
          globe.current = made;
          made.update(data.current);
          setScene("ready");
        } catch {
          fail();
        }
      },
      { rootMargin: "700px" },
    );
    near.observe(hostRef.current);
    return () => {
      near.disconnect();
      stop.abort();
      globe.current = null;
    };
  }, []);

  function look(place) {
    setFocus(place);
    globe.current?.focus(place);
  }

  const range = iss ? slantRange(MUJ, iss) : null;
  const height = iss ? elevation(iss, range) : null;
  const statusText = {
    acquiring: "Acquiring signal",
    live: "Live · updates every 5 s",
    lost: iss ? "Signal lost · showing last fix" : "Signal lost · retrying",
  }[status];

  return (
    <div className="nx-gs" ref={wrapRef}>
      <div className="nx-gs-view">
        <div
          className="nx-gs-globe"
          data-status={scene}
          ref={hostRef}
          role="img"
          aria-label="Globe showing the International Space Station and Manipal University Jaipur"
        >
          <img className="nx-gs-still" src={still} alt="" loading="lazy" />
          <span className="nx-gs-tag nx-mono" ref={issRef}>
            ISS
          </span>
          <span className="nx-gs-tag nx-mono is-home" ref={mujRef}>
            {MUJ.label}
          </span>
        </div>
        {scene === "ready" && (
          <div className="nx-gs-tools nx-mono">
            <button
              type="button"
              aria-pressed={focus === "station"}
              onClick={() => look("station")}
            >
              Follow ISS
            </button>
            <button
              type="button"
              aria-pressed={focus === "home"}
              onClick={() => look("home")}
            >
              Our campus
            </button>
            <span aria-hidden="true">Drag to rotate</span>
          </div>
        )}
      </div>
      <div className="nx-gs-panel">
        <p className={"nx-gs-status nx-mono is-" + status}>
          <span className="nx-gs-led" aria-hidden="true" />
          {statusText}
        </p>
        <h3 className="nx-gs-title">
          {iss ? (
            <>
              The ISS is <em>{fmt(range, 0)} km</em> from MUJ right now, over{" "}
              {overLand(iss.lat, iss.lon) ? "land" : "open ocean"}.
            </>
          ) : (
            <>Locking on to the International Space Station…</>
          )}
        </h3>
        <dl className="nx-gs-grid">
          <div>
            <dt>Latitude</dt>
            <dd>
              {iss
                ? `${fmt(Math.abs(iss.lat))}° ${iss.lat >= 0 ? "N" : "S"}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Longitude</dt>
            <dd>
              {iss
                ? `${fmt(Math.abs(iss.lon))}° ${iss.lon >= 0 ? "E" : "W"}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Altitude</dt>
            <dd>{iss ? `${fmt(iss.alt, 1)} km` : "—"}</dd>
          </div>
          <div>
            <dt>Velocity</dt>
            <dd>{iss ? `${fmt(iss.vel, 0)} km/h` : "—"}</dd>
          </div>
          <div>
            <dt>Sunlight</dt>
            <dd>
              {iss
                ? iss.vis === "eclipsed"
                  ? "In Earth’s shadow"
                  : "Daylight"
                : "—"}
            </dd>
          </div>
          <div>
            <dt>From our campus</dt>
            <dd>
              {iss
                ? height > 0
                  ? `${fmt(height, 0)}° above horizon`
                  : "Below horizon"
                : "—"}
            </dd>
          </div>
        </dl>
        <p className="nx-gs-note">
          Position data from the public{" "}
          <a href="https://wheretheiss.at/" target="_blank" rel="noreferrer">
            Where the ISS at?
          </a>{" "}
          API. The line shows the last 40 minutes of its path and the dashes the
          next 50. The ring marks where it is above the horizon. Daylight is
          real; the station is drawn larger than life and the clouds are from 14
          December 2025. Imagery: NASA.
        </p>
      </div>
    </div>
  );
}
