export type MissionTone = "green" | "amber" | "red";

export type MissionMeta = {
  slug: string;
  number: string;
  title: string;
  discipline: string;
  shortDiscipline: string;
  blurb: string;
  brief: string;
  href: string;
  tone: MissionTone;
  terminal: string;
};

export const MISSIONS: MissionMeta[] = [
  {
    slug: "breach-trail",
    number: "01",
    title: "BREACH TRAIL",
    discipline: "DIGITAL FORENSICS",
    shortDiscipline: "FORENSICS",
    blurb:
      "Audit the bastion-01 authentication log and isolate the source of the intrusion.",
    brief:
      "Inspect raw SSH telemetry, separate scanner noise from a targeted compromise, and identify the attacker address, the account taken over, and the first successful access line.",
    href: "/cyber-escape/mission/breach-trail",
    tone: "green",
    terminal: "CRT-01",
  },
  {
    slug: "intercepted-note",
    number: "02",
    title: "THE INTERCEPTED NOTE",
    discipline: "CRYPTOGRAPHY",
    shortDiscipline: "CIPHER",
    blurb:
      "Analyze the captured transmission, determine the method, and recover the passphrase.",
    brief:
      "A file left in the compromised account's cache is wrapped twice. Decode the outer layer, identify the keyed cipher, and recover the directive for Command.",
    href: "/cyber-escape/mission/intercepted-note",
    tone: "amber",
    terminal: "CRT-02",
  },
  {
    slug: "stop-the-countdown",
    number: "03",
    title: "STOP THE COUNTDOWN",
    discipline: "INCIDENT RESPONSE",
    shortDiscipline: "IR",
    blurb:
      "Enter the NEXA-OS terminal, dismantle Z3R0's attack, and stop the self-destruct.",
    brief:
      "A live terminal is counting down inside an obsolete machine. Identify the intrusion, kill the payload, remove persistence, and recover the personal disarm code before twelve minutes expire.",
    href: "/cyber-escape/mission/stop-the-countdown",
    tone: "red",
    terminal: "NEXA-03",
  },
];

export function missionBySlug(slug: string): MissionMeta {
  const mission = MISSIONS.find((item) => item.slug === slug);
  if (!mission) {
    throw new Error(`Unknown mission: ${slug}`);
  }
  return mission;
}
