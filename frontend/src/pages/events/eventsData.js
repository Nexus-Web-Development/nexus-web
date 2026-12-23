/* NEXUS MUJ EVENTS: this is the only file you edit to add or change events.

   ADD: copy one whole { ... } block, paste it, put a comma between blocks,
   then change the details.
   code        must be unique, like EVT-08
   isoDate     start time: "YYYY-MM-DDTHH:MM:00+05:30" (24-hour clock)
   registerUrl form link for upcoming events, "" if none
   posterTheme designathon, cubesat, sdr, telemetry, amongus, sherlock, upsidedown
   poster      image path such as "assets/my-poster.jpg", or "" for the drawn one

   Upcoming/past, the shown date and the calendar update by themselves. */

export default [
  {
    code: "EVT-01",
    title: "Design-A-Thon '27",
    shortName: "Design-A-Thon",
    isoDate: "2027-01-24T09:00:00+05:30",
    durationHours: 24,
    venue: "AB1 · Auditorium",
    coords: "26.8435° N, 75.5654° E",
    prizePool: "₹1,00,000",
    teamSize: "2–4 Members",
    format: "24H Flagship Hackathon · Unstop",
    poster: "",
    posterTheme: "designathon",
    modelType: "geodesic",
    eligibility: "Open to All UG / PG Students",
    contact: "designathon@nexusmuj.in",
    summary:
      "24-hour flagship product & systems hackathon powered by Unstop. Architect mission-critical UI, interactive prototypes, and space-tech tools from zero to demo.",
    objectives: [
      "Ship a working high-fidelity prototype or deployed web/hardware MVP within 24 hours.",
      "Pass two mentor telemetry checkpoints covering UX craft, technical depth, and feasibility.",
      "Deliver a crisp 4-minute live mission pitch in front of industry judges.",
    ],
    timeline: [
      {
        phase: "T+00:00 · 09:00 IST",
        title: "Check-In & Problem Brief Release",
        desc: "Squad verification, Unstop roster lock, and live track reveal in AB1 Auditorium.",
      },
      {
        phase: "T+06:00 · 15:00 IST",
        title: "Mentor Checkpoint Alpha",
        desc: "Architecture review, wireframe critique, and scope validation with alumni & tech leads.",
      },
      {
        phase: "T+16:00 · 01:00 IST",
        title: "Midnight Build Sprint",
        desc: "Overnight integration push, edge-case testing, and pitch deck freeze.",
      },
      {
        phase: "T+24:00 · 09:00 IST",
        title: "Final Demo & Prize Ceremony",
        desc: "Top 10 squads present live prototypes; ₹1,00,000 prize pool awarded.",
      },
    ],
    rules: [
      "All code, Figma files, and CAD assets must be created during the 24-hour launch window.",
      "Open-source libraries and APIs are allowed with proper attribution in the README.",
      "At least one team member must be present at each mentor checkpoint.",
    ],
    notes:
      "Powered by Unstop · High-speed Wi-Fi, extension bays, and midnight coffee rations provided on-site.",
    registerUrl: "https://unstop.com",
  },
  {
    code: "EVT-02",
    title: "CubeSat Payload Lab",
    shortName: "CubeSat Lab",
    isoDate: "2027-02-07T16:00:00+05:30",
    durationHours: 4,
    venue: "Lab 204 · Academic Block",
    coords: "26.8431° N, 75.5649° E",
    prizePool: "Bench Kits + Certs",
    teamSize: "Individual / Pairs",
    format: "Hardware Build Night",
    poster: "",
    posterTheme: "cubesat",
    modelType: "cubesat",
    eligibility: "1st–4th Year Engineering",
    contact: "payloads@nexusmuj.in",
    summary:
      "Hands-on 1U CubeSat avionics build night covering 9-axis IMU calibration, solar power budgets, and LoRa telemetry packet verification.",
    objectives: [
      "Assemble and wire a 1U breadboard payload bus with microcontroller and IMU sensor.",
      "Calibrate attitude drift and stream live quaternion orientation over serial telemetry.",
      "Transmit a verified LoRa beacon packet to the lab receiver station.",
    ],
    timeline: [
      {
        phase: "T+00:00 · 16:00 IST",
        title: "Subsystem Architecture Brief",
        desc: "1U CubeSat mechanical & electrical constraints walkthrough.",
      },
      {
        phase: "T+00:45 · 16:45 IST",
        title: "Sensor & Power Bus Wiring",
        desc: "Hands-on bench assembly with STM32 / ESP32 kits.",
      },
      {
        phase: "T+02:30 · 18:30 IST",
        title: "Live Beacon Verification",
        desc: "End-to-end packet transmit test and telemetry dashboard sign-off.",
      },
    ],
    rules: [
      "Lab bench kits are shared in pairs; bring a laptop with USB-C / Micro-USB data cable.",
      "Pre-install Arduino IDE or PlatformIO before arriving at Lab 204.",
      "ESD precautions must be followed when handling LoRa transceivers.",
    ],
    notes:
      "Limited to 40 bench seats. Register early to reserve an RF transceiver module for your pair.",
    registerUrl: "https://forms.google.com",
  },
  {
    code: "EVT-03",
    title: "SDR & Ground Station Night",
    shortName: "SDR Ground Night",
    isoDate: "2027-02-21T18:00:00+05:30",
    durationHours: 3,
    venue: "Old Mess Terrace",
    coords: "26.8427° N, 75.5661° E",
    prizePool: "Live Downlink Log",
    teamSize: "Open to All",
    format: "Live RF Tracking",
    poster: "",
    posterTheme: "sdr",
    modelType: "radar",
    eligibility: "Open to All MUJ Students",
    contact: "groundstation@nexusmuj.in",
    summary:
      "Align V-dipole antennas under the open sky, tune RTL-SDR waterfalls, and decode live APT weather imagery straight from passing NOAA satellites.",
    objectives: [
      "Predict overhead pass azimuth & elevation windows using live TLE orbital elements.",
      "Track Doppler frequency shift on the 137 MHz VHF band during a 12-minute pass.",
      "Decode and export a live false-color satellite weather image of Western India.",
    ],
    timeline: [
      {
        phase: "T+00:00 · 18:00 IST",
        title: "V-Dipole Antenna Rigging",
        desc: "120-degree element alignment and LNA gain setup on Old Mess Terrace.",
      },
      {
        phase: "T+00:50 · 18:50 IST",
        title: "NOAA-18 Acquisition of Signal",
        desc: "Live 137.9125 MHz recording as the spacecraft crests the northern horizon.",
      },
      {
        phase: "T+01:45 · 19:45 IST",
        title: "Image Decode & Skywatch",
        desc: "Real-time SatDump rendering followed by open telescope viewing.",
      },
    ],
    rules: [
      "Install SatDump or SDR# on your laptop if you want to capture directly.",
      "Keep phone flashlights off near the terrace observation zone to preserve night vision.",
      "Event shifts to AB1 roof in case of heavy cloud cover.",
    ],
    notes:
      "Target elevation > 42° over Jaipur. Warm layers recommended for evening terrace winds.",
    registerUrl: "https://forms.google.com",
  },
  {
    code: "EVT-04",
    title: "Orbital Telemetry Sprint",
    shortName: "Telemetry Sprint",
    isoDate: "2027-03-14T17:30:00+05:30",
    durationHours: 4,
    venue: "AB2 · Seminar Hall",
    coords: "26.8438° N, 75.5657° E",
    prizePool: "₹25,000",
    teamSize: "2–3 Members",
    format: "Mission Control Sprint",
    poster: "",
    posterTheme: "telemetry",
    modelType: "geodesic",
    eligibility: "All MUJ Branches",
    contact: "telemetry@nexusmuj.in",
    summary:
      "Decode raw spacecraft telemetry streams, plot live sinusoidal ground-track anomalies, and defend mission recovery maneuvers under a strict countdown.",
    objectives: [
      "Parse binary telemetry packets to pinpoint thermal and attitude anomalies.",
      "Plot live satellite ground tracks and compute next ground-station contact window.",
      "Present a 3-minute Flight Director recovery brief with zero data discrepancies.",
    ],
    timeline: [
      {
        phase: "T+00:00 · 17:30 IST",
        title: "Telemetry Feed Activation",
        desc: "Simulated spacecraft anomaly dataset drops for all squads.",
      },
      {
        phase: "T+02:00 · 19:30 IST",
        title: "Anomaly Diagnosis Lock",
        desc: "Submit automated Python/JS plotting dashboard and root-cause report.",
      },
      {
        phase: "T+03:00 · 20:30 IST",
        title: "Flight Director Review",
        desc: "Rapid-fire Q&A with judges; winners announced on live leaderboard.",
      },
    ],
    rules: [
      "Python, JavaScript, or MATLAB are permitted for telemetry parsing and visualization.",
      "External pre-built anomaly solvers are prohibited; raw scripts will be inspected.",
      "Accuracy and clarity of the recovery recommendation carry 60% of the score.",
    ],
    notes:
      "Prep checklist: Python 3.11+ with matplotlib/Skyfield or Node.js ready before check-in.",
    registerUrl: "https://forms.google.com",
  },
  {
    code: "EVT-05",
    title: "Among Us: Coded Chaos",
    shortName: "Among Us",
    isoDate: "2026-10-18T17:00:00+05:30",
    durationHours: 3,
    venue: "AB1 · Tech Arena",
    coords: "26.8434° N, 75.5652° E",
    prizePool: "₹15,000",
    teamSize: "3–4 Members",
    format: "Social Deduction + Code",
    poster: "",
    posterTheme: "amongus",
    modelType: "prism",
    eligibility: "140+ Participants · Completed",
    contact: "archive@nexusmuj.in",
    summary:
      "High-stakes coding & sabotage arena inside a simulated spacecraft — crewmates race to patch failing ship tasks while secret impostors inject silent bugs into the codebase.",
    objectives: [
      "Complete 8 timed subsystem debugging tasks before ship oxygen depletes.",
      "Audit suspicious git commits and vote out hidden impostors during Emergency Meetings.",
      "Survive sabotage blackouts and ship a clean build to claim the ₹15,000 bounty.",
    ],
    timeline: [
      {
        phase: "ROUND 01 · 17:00 IST",
        title: "Airlock Briefing & Role Assignment",
        desc: "Secret Crewmate and Impostor cards distributed across 38 squads.",
      },
      {
        phase: "ROUND 02 · 17:45 IST",
        title: "Reactor Code Sabotage",
        desc: "Live collaborative coding with sudden emergency meetings every 15 minutes.",
      },
      {
        phase: "FINALE · 19:15 IST",
        title: "Final Ejection & Leaderboard",
        desc: "Top surviving crewmates and undetected impostors awarded ₹15,000 pool.",
      },
    ],
    rules: [
      "Impostors could only sabotage code via subtle logic edits — deleting entire files was banned.",
      "Zero talking allowed during coding phases; accusations only during Emergency Meetings.",
      "Every bug fix was auto-verified by our live test-runner harness.",
    ],
    notes:
      "Archive log: 140+ participants across 38 squads. Winning patches, sabotage highlights, and leaderboard archived in NEXUS Drive.",
    registerUrl: "",
  },
  {
    code: "EVT-06",
    title: "Sherlock Holmes: A Tech Mystery",
    shortName: "Sherlock Tech",
    isoDate: "2026-09-26T16:30:00+05:30",
    durationHours: 3,
    venue: "AB2 · Room 112",
    coords: "26.8438° N, 75.5657° E",
    prizePool: "₹15,000",
    teamSize: "2–3 Members",
    format: "CTF & Digital Forensics",
    poster: "",
    posterTheme: "sherlock",
    modelType: "prism",
    eligibility: "115+ Detectives · Completed",
    contact: "archive@nexusmuj.in",
    summary:
      "Decrypt corrupted satellite telemetry logs, inspect EXIF metadata trails, and crack 6 layered cryptographic mysteries before the investigation clock runs out.",
    objectives: [
      "Extract hidden steganography clues embedded inside intercepted mission transmissions.",
      "Reconstruct the suspect's digital footprint across server logs and cipher puzzles.",
      "Submit the final Master Key hash before competing detective squads.",
    ],
    timeline: [
      {
        phase: "CASE 01 · 16:30 IST",
        title: "The Corrupted Black Box",
        desc: "Base64, XOR, and packet-capture forensics unlocked the first dossier.",
      },
      {
        phase: "CASE 02 · 17:30 IST",
        title: "Baker Street OSINT Trail",
        desc: "Cross-referencing coordinates, image EXIF metadata, and spoofed headers.",
      },
      {
        phase: "CASE 03 · 18:45 IST",
        title: "Final Deduction Lock",
        desc: "Top squad cracked all 6 stages in 2h 14m to claim ₹15,000.",
      },
    ],
    rules: [
      "Hint tokens deducted 10 minutes of time penalty if unlocked early.",
      "Brute-forcing the submission portal triggered an automatic 5-minute lockout.",
      "Write-ups of the final cipher chain were required for prize verification.",
    ],
    notes:
      "Archive log: All 6 cipher stages solved in 2h 14m by top squad. Official solution walkthrough PDF shared in community Drive.",
    registerUrl: "",
  },
  {
    code: "EVT-07",
    title: "Into the Upside Down",
    shortName: "Upside Down",
    isoDate: "2026-08-22T18:00:00+05:30",
    durationHours: 3,
    venue: "MUJ Courtyard",
    coords: "26.8433° N, 75.5651° E",
    prizePool: "₹10,000",
    teamSize: "2–4 Members",
    format: "Nighttime Tech Quest",
    poster: "",
    posterTheme: "upsidedown",
    modelType: "rift",
    eligibility: "110+ Explorers · Completed",
    contact: "archive@nexusmuj.in",
    summary:
      "After-dark campus quest blending hidden RF beacons, inverted coordinate ciphers, and parallel-dimension logic gates across the MUJ Courtyard.",
    objectives: [
      "Locate 5 hidden beacon checkpoints across campus using inverted compass telemetry.",
      "Decode flickering Morse-signal transmissions to unlock the Gate Terminal.",
      "Close the dimensional rift fastest to secure the ₹10,000 bounty.",
    ],
    timeline: [
      {
        phase: "GATE 01 · 18:00 IST",
        title: "Signal Breach Opening",
        desc: "Teams received encrypted starter coordinates and UV decoder cards.",
      },
      {
        phase: "GATE 02 · 19:00 IST",
        title: "Courtyard Beacon Hunt",
        desc: "Live QR + audio-frequency puzzles scattered across campus zones.",
      },
      {
        phase: "GATE 03 · 20:15 IST",
        title: "Rift Closure Finale",
        desc: "Final multi-team relay puzzle at the main stage; prizes awarded.",
      },
    ],
    rules: [
      "Running inside academic corridors was prohibited; all beacons stayed in open zones.",
      "Sharing decoded checkpoint keys between squads resulted in instant disqualification.",
      "Every checkpoint required a timestamped squad check-in scan.",
    ],
    notes:
      "Archive log: 110+ freshmen & sophomores participated during the fall orientation cycle.",
    registerUrl: "",
  },
];
