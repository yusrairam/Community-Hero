import { Issue, CommunityMember, Badge, AIInsights } from "./types";

export const INITIAL_ISSUES: Issue[] = [
  {
    id: "issue-1",
    title: "Large deep pothole on Ramghat Road",
    description: "A hazardous 2-foot deep pothole has formed right in front of the District Collectorate office on Ramghat Road. Several motorcyclists have lost balance and had near-miss accidents. It's especially dangerous at night due to poor lighting around this section.",
    category: "Roads & Potholes",
    status: "Open",
    severity: "High",
    upvotes: 47,
    reporterName: "Rajesh Kumar",
    location: "Ramghat Road, Near Collectorate",
    createdAt: "2026-06-21T09:30:00Z",
    isCommunityVerified: true,
    priorityScore: 4,
    department: "PWD",
    estimatedDays: 7,
    summary: "Critical road pothole causing traffic slowdown and safety hazard near Aligarh Collectorate on Ramghat Road.",
    recommendation: "Avoid center lane; barricade erected by local shopkeepers as temporary warning.",
    timeline: [
      { status: "Open", timestamp: "2026-06-21T09:30:00Z", note: "Issue logged by citizen with photo validation." }
    ],
    mapCoords: { x: 28, y: 35 }
  },
  {
    id: "issue-2",
    title: "Major water pipe burst near Marris Road Colony",
    description: "The main distribution line near Marris Road has burst. Water is gushing out under high pressure, flooding the road and causing severe water logging. Thousands of gallons are being wasted, and drinking water supply has stopped for nearby residents.",
    category: "Water & Drainage",
    status: "In Progress",
    severity: "Critical",
    upvotes: 89,
    reporterName: "Anita Sharma",
    location: "Marris Road, Near AMU South Gate",
    createdAt: "2026-06-24T06:15:00Z",
    isCommunityVerified: true,
    priorityScore: 5,
    department: "Jal Nigam",
    estimatedDays: 1,
    summary: "Severe water distribution pipe rupture causing localized flooding and supply outage near Marris Road.",
    recommendation: "Turn off regional water pumping valves; citizens advised to use stored water conservatively.",
    timeline: [
      { status: "Open", timestamp: "2026-06-24T06:15:00Z", note: "Issue logged by resident and upvoted heavily." },
      { status: "In Progress", timestamp: "2026-06-24T08:00:00Z", note: "Jal Nigam maintenance crew arrived on site; supply line turned off." }
    ],
    mapCoords: { x: 72, y: 42 }
  },
  {
    id: "issue-3",
    title: "Street lights completely out on Jamalpur Crossing stretch",
    description: "The entire stretch from Jamalpur Crossing to Upper Fort Road (about 500 meters) has no functional streetlights. It is pitch dark after 7 PM, making it extremely unsafe for pedestrians and creating a high-risk zone for snatching incidents.",
    category: "Street Lighting",
    status: "Open",
    severity: "High",
    upvotes: 55,
    reporterName: "Vikram Singh",
    location: "Jamalpur Crossing to Upper Fort Road",
    createdAt: "2026-06-22T20:10:00Z",
    isCommunityVerified: true,
    priorityScore: 4,
    department: "UESL",
    estimatedDays: 3,
    summary: "Complete street light network failure on the Jamalpur–Upper Fort Road stretch creating a dangerous dark corridor.",
    recommendation: "Avoid late-night walking alone; use high-beam vehicle lights for safety.",
    timeline: [
      { status: "Open", timestamp: "2026-06-22T20:10:00Z", note: "Reported by local traders association near Jamalpur." }
    ],
    mapCoords: { x: 45, y: 68 }
  },
  {
    id: "issue-4",
    title: "Commercial garbage not collected for 2 weeks at Sarai Nawab",
    description: "The main trash bin near Sarai Nawab Bazaar is overflowing. Commercial waste from vegetable shops and restaurants is piling up on the main road. The area smells terrible and has become a breeding ground for flies and stray dogs.",
    category: "Waste Management",
    status: "Resolved",
    severity: "Medium",
    upvotes: 38,
    reporterName: "Meera Nair",
    location: "Sarai Nawab Bazaar, Aligarh",
    createdAt: "2026-06-15T11:00:00Z",
    isCommunityVerified: true,
    priorityScore: 3,
    department: "Nagar Palika",
    estimatedDays: 4,
    summary: "Commercial waste pileup due to neglected municipal garbage clearance routines at Sarai Nawab market.",
    recommendation: "Request merchants to package waste in heavy garbage bags; double municipal pick-up frequency.",
    timeline: [
      { status: "Open", timestamp: "2026-06-15T11:00:00Z", note: "Issue reported by local residents." },
      { status: "In Progress", timestamp: "2026-06-16T14:30:00Z", note: "Nagar Palika supervisor inspected and scheduled heavy clearance truck." },
      { status: "Resolved", timestamp: "2026-06-18T10:00:00Z", note: "Waste fully cleared. Bleaching powder spread around the spot." }
    ],
    mapCoords: { x: 80, y: 18 }
  },
  {
    id: "issue-5",
    title: "Open drainage overflow at Civil Court Road Junction",
    description: "The storm water drain at Civil Court Road Junction is choked with plastic and waste. Sewage water is overflowing onto the walking track and road, emitting foul odor and posing a severe health risk to court visitors and nearby residents.",
    category: "Water & Drainage",
    status: "Open",
    severity: "High",
    upvotes: 22,
    reporterName: "Sanjay Dutta",
    location: "Civil Court Road Junction, Aligarh",
    createdAt: "2026-06-23T14:00:00Z",
    isCommunityVerified: true,
    priorityScore: 4,
    department: "Jal Nigam",
    estimatedDays: 5,
    summary: "Choked storm water drain causing black sewage backup at Civil Court Road Junction, Aligarh.",
    recommendation: "Do not step into overflowing water; municipal desilting machinery required urgently.",
    timeline: [
      { status: "Open", timestamp: "2026-06-23T14:00:00Z", note: "Logged by legal clerks at Aligarh Civil Court." }
    ],
    mapCoords: { x: 18, y: 62 }
  },
  {
    id: "issue-6",
    title: "Damaged road near AMU Gate No. 1",
    description: "The asphalt layer has completely eroded over a 50m stretch near AMU Gate No. 1 on Sir Syed Road. The road is full of loose stones, gravel, and deep cracks, leading to dusty conditions and frequent vehicle tire punctures for students and commuters.",
    category: "Roads & Potholes",
    status: "In Progress",
    severity: "Medium",
    upvotes: 31,
    reporterName: "Pooja Roy",
    location: "Sir Syed Road, Near AMU Gate No. 1",
    createdAt: "2026-06-19T08:45:00Z",
    isCommunityVerified: true,
    priorityScore: 3,
    department: "PWD",
    estimatedDays: 10,
    summary: "Damaged road surface with gravel erosion causing dusty and skid-prone transit near AMU Gate No. 1.",
    recommendation: "Reduce speeds to 20 km/h; caution on loose stones near university gate.",
    timeline: [
      { status: "Open", timestamp: "2026-06-19T08:45:00Z", note: "Logged by AMU student representative." },
      { status: "In Progress", timestamp: "2026-06-22T09:00:00Z", note: "PWD engineers have marked the section and completed soil tests." }
    ],
    mapCoords: { x: 58, y: 82 }
  }
];

export const INITIAL_MEMBER: CommunityMember = {
  id: "user-current",
  name: "Aarav Patel",
  xp: 380,
  level: 3,
  title: "Investigator",
  avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=120",
  badges: ["First Report", "10 Verified"],
  isCurrentUser: true,
};

export const LEADERBOARD: CommunityMember[] = [
  {
    id: "leader-1",
    name: "Sunita Deshmukh",
    xp: 1250,
    level: 7,
    title: "Community Hero",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=120",
    badges: ["First Report", "Top Reporter", "Community Guardian", "7-Day Streak"]
  },
  {
    id: "leader-2",
    name: "Arjun Verma",
    xp: 920,
    level: 5,
    title: "Vanguard",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120",
    badges: ["First Report", "Issue Slayer", "10 Verified"]
  },
  {
    id: "leader-3",
    name: "Karan Mehta",
    xp: 640,
    level: 4,
    title: "Supervisor",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=120",
    badges: ["First Report", "7-Day Streak"]
  },
  {
    id: "user-current-leaderboard",
    name: "Aarav Patel (You)",
    xp: 380,
    level: 3,
    title: "Investigator",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=120",
    badges: ["First Report", "10 Verified"],
    isCurrentUser: true
  },
  {
    id: "leader-5",
    name: "Priyanka Sen",
    xp: 210,
    level: 2,
    title: "Watcher",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120",
    badges: ["First Report"]
  }
];

export const BADGES: Badge[] = [
  {
    id: "badge-first",
    name: "First Report",
    description: "Logged your first community issue",
    icon: "Megaphone",
    unlocked: true,
    color: "emerald",
    category: "Civic",
    xpBonus: 50,
    claimed: true,
  },
  {
    id: "badge-streak",
    name: "7-Day Streak",
    description: "Active community reporting/verifying 7 days in a row",
    icon: "Flame",
    unlocked: false,
    color: "amber",
    category: "Social",
    xpBonus: 100,
    claimed: false,
  },
  {
    id: "badge-top",
    name: "Top Reporter",
    description: "Reported 5+ valid civic issues that went in progress",
    icon: "Award",
    unlocked: false,
    color: "rose",
    category: "Elite",
    xpBonus: 150,
    claimed: false,
  },
  {
    id: "badge-verified",
    name: "10 Verified",
    description: "Helped verify/upvote 10+ reports from other citizens",
    icon: "ShieldCheck",
    unlocked: true,
    color: "indigo",
    category: "Social",
    xpBonus: 60,
    claimed: false,
  },
  {
    id: "badge-slayer",
    name: "Issue Slayer",
    description: "Witnessed and logged resolution verification for 3+ issues",
    icon: "CheckCircle",
    unlocked: false,
    color: "violet",
    category: "Civic",
    xpBonus: 120,
    claimed: false,
  },
  {
    id: "badge-eco",
    name: "Eco Warrior",
    description: "Logged or verified 2+ Waste Management reports to keep Aligarh clean",
    icon: "Sparkles",
    unlocked: false,
    color: "teal",
    category: "Environmental",
    xpBonus: 80,
    claimed: false,
  },
  {
    id: "badge-guardian",
    name: "Community Guardian",
    description: "Earned more than 1000 XP in service of your neighborhood",
    icon: "Shield",
    unlocked: false,
    color: "blue",
    category: "Elite",
    xpBonus: 200,
    claimed: false,
  },
  {
    id: "badge-analyst",
    name: "Civic Analyst",
    description: "Inquired about safety or requested 3+ deep AI automated insights",
    icon: "Compass",
    unlocked: false,
    color: "fuchsia",
    category: "Elite",
    xpBonus: 100,
    claimed: false,
  }
];

export const DEFAULT_INSIGHTS: AIInsights = {
  prediction: {
    title: "Monsoon Waterlogging Alert — Marris Road",
    content: "With 3 active drainage and water issues reported near Marris Road and Civil Court Junction, there is an 80% risk of major flooding on Aligarh's arterial routes if pre-monsoon clearing is not expedited within 5 days.",
    metric: "80% Flood Risk"
  },
  alert: {
    title: "Jamalpur Dark Corridor — Safety Risk",
    content: "Jamalpur Crossing to Upper Fort Road has become an active safety bottleneck due to complete street light network failure. Heavy community upvoting (55 upvotes) indicates deep civic anxiety and high vulnerability after dark.",
    metric: "Critical Corridor"
  },
  win: {
    title: "Sarai Nawab Bazaar Cleared!",
    content: "Aligarh Nagar Palika successfully resolved the overflowing garbage dumpster issue at Sarai Nawab within 72 hours of citizen logs, restoring sanitary conditions and demonstrating direct administrative responsiveness.",
    metric: "72h Resolution Win"
  }
};