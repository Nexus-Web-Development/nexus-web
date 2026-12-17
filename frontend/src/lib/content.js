import { editingEnabled, pageUrl } from "./api.js";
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
    description: "Find workshops, talks, and upcoming club events.",
    items: [],
  },
  team: {
    title: "Team",
    description: "Meet the people building and supporting the Nexus community.",
    items: [],
  },
  contact: {
    title: "Contact Us",
    description:
      "Reach the Nexus Space-Tech Club at Manipal University Jaipur through our verified community channels.",
    items: [
      {
        id: "discord",
        label: "Community",
        title: "Discord",
        handle: "Nexus MUJ Server",
        description:
          "Best channel for project proposals, team onboarding, and build questions.",
        url: "https://discord.gg/wuuAewDnq8",
        actionLabel: "Join Discord",
      },
      {
        id: "instagram",
        label: "Announcements",
        title: "Instagram",
        handle: "@nexus_muj",
        description:
          "Event drops, workshop dates, recaps, and campus desk updates.",
        url: "https://www.instagram.com/nexus_muj/",
        actionLabel: "Open Instagram",
      },
      {
        id: "linkedin",
        label: "Partnerships",
        title: "LinkedIn",
        handle: "Nexus Manipal Jaipur",
        description:
          "Sponsorships, industry talks, and club alumni connections.",
        url: "https://www.linkedin.com/company/nexus-manipal-jaipur/home/",
        actionLabel: "View LinkedIn",
      },
      {
        id: "github",
        label: "Open Source",
        title: "GitHub",
        handle: "Nexus-Web-Development",
        description:
          "Explore club repositories, contributor issues, and software builds.",
        url: "https://github.com/Nexus-Web-Development",
        actionLabel: "Browse GitHub",
      },
    ],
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
