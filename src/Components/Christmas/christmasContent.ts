export type RoleGroup =
  | "web"
  | "mobile"
  | "developer"
  | "designer"
  | "qa"
  | "devops"
  | "lead"
  | "hr"
  | "general";

export interface ChristmasContent {
  group: RoleGroup;
  audience: string;
  message: string;
  delivery: [string, string, string];
  gift: string;
}

interface GroupContent {
  audience: string;
  message: string;
  delivery: [string, string, string];
  gifts: [string, string, string];
}

const CONTENT: Record<RoleGroup, GroupContent> = {
  developer: {
    audience: "software developers",
    message:
      "May your code compile on the first run, your merges stay clean and your Christmas be free of production alerts.",
    delivery: [
      "A bug-free holiday week",
      "Pull requests approved on the first review",
      "Coffee that never runs out",
    ],
    gifts: [
      "A Friday with zero production alerts",
      "A merge with zero conflicts",
      "A whole sprint without a hotfix",
    ],
  },
  web: {
    audience: "web developers",
    message:
      "May every page load in a blink, every layout hold on every screen and every client say yes on the first look.",
    delivery: [
      "Page speed score: 100",
      "Zero last-minute client changes",
      "A responsive layout that just works",
    ],
    gifts: [
      "A client who approves the first design",
      "A Lighthouse score of 100 on every page",
      "A browser that finally behaves like the others",
    ],
  },
  mobile: {
    audience: "mobile app developers",
    message:
      "May every tap feel perfect, every build pass review the first time and every crash stay in 2026.",
    delivery: [
      "Crash-free sessions: 100%",
      "Store approval on the first submit",
      "5-star ratings all season",
    ],
    gifts: [
      "An app update that gets approved instantly",
      "A build that runs on every device",
      'Zero "works on my phone" bugs',
    ],
  },
  designer: {
    audience: "UI/UX designers",
    message:
      "May every pixel align, every user journey feel effortless and every feedback round be a short one.",
    delivery: [
      "Developers build it exactly as designed",
      "Prototypes approved in one go",
      "Users who love every screen",
    ],
    gifts: [
      "A feedback round with zero changes",
      "A handoff with every pixel respected",
      "A client who loves the first mockup",
    ],
  },
  qa: {
    audience: "QA engineers",
    message:
      "May every test pass on the first run, every bug be reproducible and every release go out without a rollback.",
    delivery: [
      "A green pipeline all week",
      "Bugs that come with clear steps",
      "Zero last-minute regressions",
    ],
    gifts: [
      "A release with zero reopened bugs",
      "A test suite that never flakes",
      'A sprint where every ticket is "works as expected"',
    ],
  },
  devops: {
    audience: "DevOps engineers",
    message:
      "May every deployment go smoothly, every server stay healthy and your pager stay quiet all through the holidays.",
    delivery: [
      "99.99% uptime this season",
      "Deployments that just work",
      "A pager that stays silent",
    ],
    gifts: [
      "A holiday week with zero incidents",
      "A deployment with zero rollbacks",
      "A cloud bill that goes down",
    ],
  },
  lead: {
    audience: "team leads",
    message:
      "May your sprints finish on time, your team stay strong and your holiday be completely stress-free.",
    delivery: [
      "Every sprint goal delivered",
      "A team that grows together",
      "Zero weekend deployments",
    ],
    gifts: [
      "A sprint review with zero surprises",
      "A team that ships on time, every time",
      'A holiday with no "quick sync" invites',
    ],
  },
  hr: {
    audience: "HR teams",
    message:
      "May you find the right talent, keep every team happy and see the whole company celebrate together.",
    delivery: [
      "Every open role filled with the right person",
      "Engagement at an all-time high",
      "Smooth onboarding for every joiner",
    ],
    gifts: [
      "A year-end with zero pending approvals",
      "A team that celebrates together",
      "An inbox with zero leave-policy questions",
    ],
  },
  general: {
    audience: "our wonderful team",
    message:
      "Thank you for everything you did this year. May your Christmas be warm, your days be bright and your 2027 be even better.",
    delivery: [
      "A well-earned break",
      "Time with the people you love",
      "A new year full of good things",
    ],
    gifts: [
      "A relaxed holiday with zero work calls",
      "A year ahead full of happy surprises",
      "A cup of cocoa and a very long nap",
    ],
  },
};

/** Order matters: first match wins. */
const MATCHERS: Array<[RoleGroup, RegExp]> = [
  ["general", /\bbusiness develop\w*/i],
  ["hr", /\b(hr|human resources?|recruit\w*|talent|people ops?)\b/i],
  ["designer", /\b(ui|ux|design\w*|graphic|creative|visual)\b/i],
  [
    "lead",
    /\b(lead|manager|head|director|vp|chief|cto|ceo|coo|architect|scrum master)\b/i,
  ],
  ["mobile", /\b(mobile|android|ios|flutter|react native|app developer)\b/i],
  ["qa", /\b(qa|quality|test\w*|sdet)\b/i],
  [
    "devops",
    /\b(devops|cloud|infra\w*|sre|sysadmin|system admin\w*|network)\b/i,
  ],
  ["web", /\b(web|front.?end|wordpress|html|css)\b/i],
  [
    "developer",
    /\b(develop\w*|engineer\w*|programmer|software|back.?end|full.?stack|coder|intern)\b/i,
  ],
];

export function getRoleGroup(role: string): RoleGroup {
  const r = role || "";
  for (const [group, re] of MATCHERS) if (re.test(r)) return group;
  return "general";
}

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

/** Same person always gets the same gift. */
export function getChristmasContent(
  name: string,
  role: string,
  overrides?: { gift?: string; message?: string },
): ChristmasContent {
  const group = getRoleGroup(role);
  const c = CONTENT[group];
  const gift =
    overrides?.gift?.trim() ||
    c.gifts[hash(`${name}|${role}`) % c.gifts.length];
  return {
    group,
    audience: c.audience,
    message: overrides?.message?.trim() || c.message,
    delivery: c.delivery,
    gift,
  };
}
