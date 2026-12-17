import { editingEnabled, pageUrl } from "./api.js";
import amongUsImg from "../pages/home/assets/events/among-us.webp";
import sherlockImg from "../pages/home/assets/events/sherlock.webp";
import upsideDownImg from "../pages/home/assets/events/upside-down-banner.webp";
export const fallbackContent = {
  home: {
    title: "Nexus · Satellite & Space-Tech Club",
    description:
      "Nexus is the satellite and space-tech chapter of Manipal University Jaipur: a student crew exploring how things reach orbit, how they talk to the ground and what they see from up there.",
    items: [
      "TechIdeate ’26 × Nexus · Among Us: Coded Chaos & Sherlock Holmes: A Tech Mystery",
      "Into the Upside Down · our Stranger Things treasure hunt in AB1",
      "Meet our team heads · one team, one vision",
      "Follow @nexus_muj for event drops and recaps",
    ],
  },
  about: {
    title: "About Nexus",
    description:
      "Learn about our club, community, and work in space technology.",
    items: [],
  },
  projects: {
    title: "Projects & Missions",
    description:
      "Explore the CubeSats, sounding rockets, autonomous rovers, and ground systems engineered by student sub-teams at MUJ.",
    items: [
      {
        id: "nx-01",
        code: "NX-01 · CUBESAT",
        category: "cubesat",
        title: "Project Horizon 1U",
        subtitle: "520 km SSO · 14 Members",
        summary:
          "MUJ’s flagship 1U CubeSat technology demonstrator validating radiation-tolerant onboard telemetry, UHF/VHF beacon downlinks, and spring-hinged solar deployment.",
        status: "Active",
        meta: "2025–27 · 14 Leads",
        link: "https://github.com/Nexus-Web-Development",
        linkLabel: "View Repository",
        featured: true,
        specs: [
          { label: "Form Factor", value: "1U (10×10×11.3 cm)" },
          { label: "Mass Budget", value: "1.28 kg" },
          { label: "Downlink", value: "437.4 MHz UHF" },
          { label: "Orbit Target", value: "520 km SSO" },
          { label: "Cohort", value: "2025–27" },
          { label: "Sub-Team", value: "14 Members" },
        ],
      },
      {
        id: "nx-02",
        code: "NX-02 · PROPULSION",
        category: "propulsion",
        title: "Garuda-I Sounding Rocket",
        subtitle: "Solid Motor · 3.2 km Target Apogee",
        summary:
          "Composite fiberglass airframe with dual-deployment drogue/main recovery and custom LoRa flight telemetry.",
        status: "Active",
        meta: "2025–26 · 12 Leads",
        specs: [
          { label: "Target Apogee", value: "3.2 km AGL" },
          { label: "Airframe", value: "Fiberglass Composite" },
          { label: "Recovery", value: "Dual-Deploy Drogue/Main" },
          { label: "Avionics", value: "Dual-IMU + Baro" },
          { label: "Cohort", value: "2025–26" },
          { label: "Sub-Team", value: "12 Members" },
        ],
      },
      {
        id: "nx-03",
        code: "NX-03 · GROUND",
        category: "ground",
        title: "Jaipur Ground Station",
        subtitle: "UHF/VHF Yagi · Automated Rotor",
        summary:
          "Campus rooftop azimuth-elevation tracking station decoding live NOAA weather imagery and amateur passes.",
        status: "Active",
        meta: "2025–26 · 8 Leads",
        specs: [
          { label: "Bands", value: "145 MHz / 435 MHz" },
          { label: "Tracking", value: "Az-El Automated Rotor" },
          { label: "SDR Frontend", value: "RTL-SDR & HackRF" },
          { label: "Uptime", value: "24/7 Campus Roof" },
          { label: "Cohort", value: "2025–26" },
          { label: "Sub-Team", value: "8 Members" },
        ],
      },
      {
        id: "nx-04",
        code: "NX-04 · ROVERS",
        category: "rovers",
        title: "Maru Rover Chassis",
        subtitle: "6-Wheel Rocker-Bogie · ROS 2",
        summary:
          "Autonomous desert-terrain planetary rover featuring carbon-fiber suspension and stereo visual SLAM.",
        status: "In Testing",
        meta: "2026–27 · 15 Leads",
        specs: [
          { label: "Suspension", value: "6-Wheel Rocker-Bogie" },
          { label: "Autonomy", value: "ROS 2 + Stereo SLAM" },
          { label: "Chassis", value: "Carbon Fiber Tube" },
          { label: "Drive", value: "6× Brushless Hub" },
          { label: "Cohort", value: "2026–27" },
          { label: "Sub-Team", value: "15 Members" },
        ],
      },
      {
        id: "nx-05",
        code: "NX-05 · SOFTWARE",
        category: "software",
        title: "Astrolabe Flight OS",
        subtitle: "Open-Source Telemetry Suite",
        summary:
          "Real-time mission control web console and RF packet decoder supporting all Nexus launch campaigns.",
        status: "Active",
        meta: "2026–27 · 6 Leads",
        specs: [
          { label: "Stack", value: "React + FastAPI" },
          { label: "Protocols", value: "AX.25 / LoRa / MAVLink" },
          { label: "Latency", value: "< 120 ms Local" },
          { label: "License", value: "MIT Open Source" },
          { label: "Cohort", value: "2026–27" },
          { label: "Sub-Team", value: "6 Members" },
        ],
      },
      {
        id: "nx-06",
        code: "NX-06 · CUBESAT",
        category: "cubesat",
        title: "Vayu CanSat Mk.II",
        subtitle: "Atmospheric Descent Probe",
        summary:
          "725 g soda-can payload logging barometric pressure, IMU orientation, and CO₂ concentration during descent.",
        status: "Completed",
        meta: "2024–25 · 7 Leads",
        specs: [
          { label: "Mass", value: "725 g" },
          { label: "Drop Altitude", value: "1.0 km" },
          { label: "Sensors", value: "BME280 + SCD40 + IMU" },
          { label: "Outcome", value: "Flight Qualified" },
          { label: "Cohort", value: "2024–25" },
          { label: "Sub-Team", value: "7 Members" },
        ],
      },
      {
        id: "nx-07",
        code: "NX-07 · CUBESAT",
        category: "cubesat",
        title: "Surya Solar Array Testbed",
        subtitle: "Deployable Power Subsystem",
        summary:
          "Spring-loaded triple-junction photovoltaic wing bench-tested for 1U and 3U CubeSat power budgets.",
        status: "In Testing",
        meta: "2026–27 · 5 Leads",
        specs: [
          { label: "Cells", value: "Triple-Junction GaAs" },
          { label: "Peak Output", value: "7.4 W" },
          { label: "Release", value: "Nichrome Burn-Wire" },
          { label: "Stage", value: "Thermal-Vac Prep" },
          { label: "Cohort", value: "2026–27" },
          { label: "Sub-Team", value: "5 Members" },
        ],
      },
    ],
  },
  events: {
    title: "Events",
    description:
      "Campus competitions, technical mysteries, and sessions hosted by Nexus at Manipal University Jaipur. All schedules follow Jaipur time (IST, UTC+05:30).",
    items: [
      {
        id: "techideate-sherlock-2026",
        kicker: "TechIdeate ’26 × Nexus",
        title: "Sherlock Holmes: A Tech Mystery",
        startsAt: "2026-10-10T12:00:00+05:30",
        endsAt: "2026-10-10T18:00:00+05:30",
        displayDate: "10 Oct 2026 · 12:00 PM IST",
        venue: "AB1 lobby, MUJ",
        prizePool: "₹15,000 prize pool",
        summary:
          "Clues, codes and secrets. Teams followed a trail of technical puzzles to close the case in the AB1 lobby.",
        image: sherlockImg,
        imageAlt: "Sherlock Holmes: A Tech Mystery event poster",
      },
      {
        id: "techideate-among-us-2026",
        kicker: "TechIdeate ’26 × Nexus",
        title: "Among Us: Coded Chaos",
        startsAt: "2026-10-09T12:00:00+05:30",
        endsAt: "2026-10-09T18:00:00+05:30",
        displayDate: "9 Oct 2026 · 12:00 PM – 6:00 PM IST",
        venue: "AB1 lobby, MUJ",
        prizePool: "₹15,000 prize pool",
        summary:
          "Deceive, discuss, decipher, survive. A full afternoon of social deduction with code at its core.",
        image: amongUsImg,
        imageAlt: "Among Us: Coded Chaos event poster",
      },
      {
        id: "into-the-upside-down-2026",
        kicker: "Nexus Original Event",
        title: "Into the Upside Down",
        startsAt: "2026-08-08T10:00:00+05:30",
        endsAt: "2026-08-08T17:00:00+05:30",
        displayDate: "8 Aug 2026 · 10:00 AM IST",
        venue: "AB1 ground floor, MUJ",
        teamSize: "1–4 members",
        prizePool: "₹10,000 prize pool",
        summary:
          "Teams of one to four raced through AB1 cracking codes and hidden clues to escape before the gate closed.",
        image: upsideDownImg,
        imageAlt: "Into the Upside Down event banner",
      },
    ],
  },
  team: {
    title: "Team",
    description: "Meet the people building and supporting the Nexus community.",
    items: [],
  },
  contact: {
    title: "Contact",
    description: "Get in touch with the Nexus Space-Tech Club.",
    items: [],
  },
};

export async function getPageContent(page) {
  const fallback = fallbackContent[page];
  if (!fallback) throw new Error(`Unknown page: ${page}`);
  if (!editingEnabled) return fallback;

  try {
    const response = await fetch(pageUrl(page), { cache: "no-store" });
    if (!response.ok) return null;

    const content = await response.json();
    return {
      title: content.title ?? fallback.title,
      description: content.description ?? fallback.description,
      images: content.images ?? [],
      items: Array.isArray(content.items) ? content.items : fallback.items,
    };
  } catch {
    return null;
  }
}
