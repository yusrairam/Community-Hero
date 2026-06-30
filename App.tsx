import React, { useState, useEffect, useRef } from "react";
import {
  Shield,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  Award,
  Flame,
  MapPin,
  PlusCircle,
  Search,
  Filter,
  ArrowUp,
  RefreshCw,
  User,
  Calendar,
  Camera,
  Check,
  Sparkles,
  TrendingUp,
  BarChart2,
  Clock,
  Settings,
  AlertCircle,
  Info,
  ChevronRight,
  Map as MapIcon,
  X,
  Plus,
  FileDown,
  FileText,
  Compass,
  Locate,
  LogIn,
  Sun,
  Moon,
  Menu
} from "lucide-react";
import { jsPDF } from "jspdf";
import { INITIAL_ISSUES, INITIAL_MEMBER, LEADERBOARD, BADGES, DEFAULT_INSIGHTS } from "./data";
import { Issue, IssueCategory, IssueStatus, IssueSeverity, CommunityMember, Badge, AIInsights, IssueAnalysis } from "./types";
import VoiceReporter from "./components/VoiceReporter";
import Login from "./components/Login";
import Signup from "./components/Signup";
import { authService, AppUser } from "./firebase";

// Helper to calculate Level and Title from XP dynamically
export function getMemberInfoForXP(xp: number): { level: number; title: string } {
  let level = 1;
  let nextLevelThreshold = level * 250;
  while (xp >= nextLevelThreshold && level < 10) {
    level += 1;
    nextLevelThreshold = level * 250;
  }
  
  const titles = [
    "Novice Observer", // 1
    "Active Watcher",  // 2
    "Investigator",    // 3
    "Community Supervisor", // 4
    "Vanguard",        // 5
    "Neighborhood Sentinel", // 6
    "Community Hero",   // 7
    "Civic Champion",   // 8
    "Elite Guardian",   // 9
    "Sovereign Protector" // 10
  ];
  const title = titles[level - 1] || "Senior Hero";
  return { level, title };
}

// Pool of simulated reports from other Aligarh citizens
const SIMULATED_POOL: Partial<Issue>[] = [
  {
    title: "Broken pavement tiles near Sir Syed Road",
    description: "Several footpath paving tiles are missing or cracked near the AMU Library entrance, making it hazardous for walking, especially for students at night.",
    category: "Roads & Potholes",
    severity: "Medium",
    reporterName: "Sunita Deshmukh",
    location: "Sir Syed Road, Near Maulana Azad Library",
    department: "PWD",
    estimatedDays: 6,
    summary: "Damaged footpath tiles posing minor hazard near AMU campus.",
    recommendation: "Avoid center footpath alignment; walk with caution.",
    mapCoords: { x: 62, y: 38 }
  },
  {
    title: "Stray animal hazard near Kwality Crossing",
    description: "Cattle congregation right in the middle of Kwality Crossing causing traffic blocks and accidents during rush hours.",
    category: "Other Infrastructure",
    severity: "High",
    reporterName: "Arjun Verma",
    location: "Kwality Crossing, Aligarh",
    department: "Nagar Palika",
    estimatedDays: 4,
    summary: "Active traffic risk due to animal presence at Kwality Crossing.",
    recommendation: "Reduce vehicle speed; keep high visual awareness.",
    mapCoords: { x: 50, y: 55 }
  },
  {
    title: "Sewer backup and water pooling near Exhibition Road",
    description: "Sewage is backing up from a blocked manhole near the exhibition entrance, creating a foul smell and making half of the lane muddy and unusable.",
    category: "Water & Drainage",
    severity: "Critical",
    reporterName: "Karan Mehta",
    location: "Exhibition Ground Entrance, Aligarh",
    department: "Jal Sansthan",
    estimatedDays: 2,
    summary: "Active sewage leak and odors blocking pedestrian entrance.",
    recommendation: "Walk along dry higher sidewalk; PWD machinery requested.",
    mapCoords: { x: 28, y: 70 }
  },
  {
    title: "Voltage fluctuations in Jamalpur Crossing area",
    description: "Extreme high and low voltage fluctuations reported daily between 8 PM and 10 PM. Multiple families reported damaged refrigerators.",
    category: "Other Infrastructure",
    severity: "High",
    reporterName: "Priyanka Sen",
    location: "Jamalpur Crossing, Aligarh",
    department: "UPPCL",
    estimatedDays: 3,
    summary: "Voltage instability affecting residential appliances near Jamalpur.",
    recommendation: "Shutdown heavy electronics during peak fluctuation hours.",
    mapCoords: { x: 74, y: 72 }
  }
];

export default function App() {
  // --- Persistent Storage State ---
  const [issues, setIssues] = useState<Issue[]>(() => {
    const saved = localStorage.getItem("community_hero_issues");
    return saved ? JSON.parse(saved) : INITIAL_ISSUES;
  });

  const [userProfile, setUserProfile] = useState<CommunityMember>(() => {
    const saved = localStorage.getItem("community_hero_member");
    return saved ? JSON.parse(saved) : INITIAL_MEMBER;
  });

  const [leaderboard, setLeaderboard] = useState<CommunityMember[]>(() => {
    const saved = localStorage.getItem("community_hero_leaderboard");
    return saved ? JSON.parse(saved) : LEADERBOARD;
  });

  const [mapZoom, setMapZoom] = useState<number>(1);
  const [userLocation, setUserLocation] = useState<{ x: number; y: number; isReal: boolean; lat?: number; lng?: number } | null>(() => {
    const saved = localStorage.getItem("community_hero_user_location");
    return saved ? JSON.parse(saved) : { x: 34, y: 45, isReal: false };
  });

  useEffect(() => {
    localStorage.setItem("community_hero_user_location", JSON.stringify(userLocation));
  }, [userLocation]);

  const [badges, setBadges] = useState<Badge[]>(() => {
    const saved = localStorage.getItem("community_hero_badges");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Badge[];
        const merged = [...parsed];
        BADGES.forEach((defBadge) => {
          if (!merged.some((b) => b.id === defBadge.id)) {
            merged.push(defBadge);
          }
        });
        return merged;
      } catch (e) {
        return BADGES;
      }
    }
    return BADGES;
  });

  const [aiInsights, setAiInsights] = useState<AIInsights>(() => {
    const saved = localStorage.getItem("community_hero_insights");
    return saved ? JSON.parse(saved) : DEFAULT_INSIGHTS;
  });

  const [customApiKey, setCustomApiKey] = useState<string>(() => {
    return localStorage.getItem("community_hero_api_key") || "";
  });

  // --- Accessibility Theme State ---
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    return (localStorage.getItem("community_hero_theme") as "dark" | "light") || "dark";
  });

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("community_hero_theme", newTheme);
  };

  useEffect(() => {
    if (theme === "light") {
      document.documentElement.classList.add("light-contrast");
    } else {
      document.documentElement.classList.remove("light-contrast");
    }
  }, [theme]);

  // --- App View State ---
  const [activeTab, setActiveTab] = useState<"dashboard" | "report" | "map" | "feed" | "leaderboard">("dashboard");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | null>(null);
  const [badgeFilter, setBadgeFilter] = useState<"all" | "unlocked" | "locked">("all");

  // --- Authentication States ---
  const [authView, setAuthView] = useState<"app" | "login" | "signup">("app");
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  useEffect(() => {
    const unsubscribe = authService.onAuthStatusChanged((user) => {
      setCurrentUser(user);
      if (user) {
        setUserProfile((prev) => ({
          ...prev,
          name: user.displayName,
          avatar: user.photoURL
        }));
        // If logged in, skip login/signup pages and redirect to Home
        if (authView === "login" || authView === "signup") {
          setAuthView("app");
          setActiveTab("dashboard");
        }
      }
    });
    return () => unsubscribe();
  }, [authView]);
  
  // --- Live Activity Log State ---
  const [activityLogs, setActivityLogs] = useState<{ id: string; user: string; action: string; xp: number; timestamp: string }[]>(() => {
    const saved = localStorage.getItem("community_hero_activity_logs");
    return saved ? JSON.parse(saved) : [
      { id: "log-1", user: "Sunita Deshmukh", action: "Reported 'Broken pavement tiles Sir Syed Road'", xp: 50, timestamp: new Date(Date.now() - 3600000).toISOString() },
      { id: "log-2", user: "Arjun Verma", action: "Upvoted 'Sewer backup Exhibition Road'", xp: 20, timestamp: new Date(Date.now() - 7200000).toISOString() },
      { id: "log-3", user: "Karan Mehta", action: "Verified resolution of garbage pileup Sarai Nawab", xp: 100, timestamp: new Date(Date.now() - 10800000).toISOString() }
    ];
  });

  const addActivityLog = (user: string, action: string, xp: number) => {
    setActivityLogs((prev) => {
      const newLog = {
        id: `log-${Date.now()}-${Math.random()}`,
        user,
        action,
        xp,
        timestamp: new Date().toISOString()
      };
      const updated = [newLog, ...prev].slice(0, 30); // Keep last 30 logs
      localStorage.setItem("community_hero_activity_logs", JSON.stringify(updated));
      return updated;
    });
  };
  
  // --- Resolution Form State ---
  const [isResolving, setIsResolving] = useState(false);
  const [resolutionPhoto, setResolutionPhoto] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  useEffect(() => {
    setIsResolving(false);
    setResolutionPhoto(null);
    setResolutionNote("");
  }, [selectedIssue]);
  
  // --- Form & Reporting State ---
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCategory, setFormCategory] = useState<IssueCategory>("Roads & Potholes");
  const [formLocation, setFormLocation] = useState("");
  const [formPhoto, setFormPhoto] = useState<string | null>(null);
  const [mapSelectionCoords, setMapSelectionCoords] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  
  // AI analysis stage: 'idle' | 'analyzing' | 'reviewed' | 'error'
  const [aiAnalysisState, setAiAnalysisState] = useState<"idle" | "analyzing" | "reviewed" | "error">("idle");
  const [aiAnalysisResult, setAiAnalysisResult] = useState<IssueAnalysis | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // --- Search & Filters State ---
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"newest" | "upvotes" | "priority">("newest");

  // --- Insight refresh state ---
  const [isRefreshingInsights, setIsRefreshingInsights] = useState(false);

  // --- Notification Toast State ---
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem("community_hero_issues", JSON.stringify(issues));
  }, [issues]);

  useEffect(() => {
    localStorage.setItem("community_hero_member", JSON.stringify(userProfile));
  }, [userProfile]);

  useEffect(() => {
    localStorage.setItem("community_hero_leaderboard", JSON.stringify(leaderboard));
  }, [leaderboard]);

  useEffect(() => {
    localStorage.setItem("community_hero_badges", JSON.stringify(badges));
  }, [badges]);

  useEffect(() => {
    localStorage.setItem("community_hero_insights", JSON.stringify(aiInsights));
  }, [aiInsights]);

  useEffect(() => {
    localStorage.setItem("community_hero_api_key", customApiKey);
  }, [customApiKey]);

  // Dynamic Badge Unlocking Engine
  useEffect(() => {
    let unlockedNew = false;
    const checkedBadges = badges.map((badge) => {
      // 1. Community Guardian: XP >= 1000
      if (badge.id === "badge-guardian" && !badge.unlocked && userProfile.xp >= 1000) {
        unlockedNew = true;
        return { ...badge, unlocked: true };
      }
      // 2. Top Reporter: User reported issues >= 3
      const userReports = issues.filter((i) => i.reporterName === userProfile.name).length;
      if (badge.id === "badge-top" && !badge.unlocked && userReports >= 3) {
        unlockedNew = true;
        return { ...badge, unlocked: true };
      }
      return badge;
    });

    if (unlockedNew) {
      setBadges(checkedBadges);
      setTimeout(() => {
        showToast(`🏆 New Achievements Unlocked! Check Badge Gallery.`, "success");
      }, 500);
    }
  }, [issues, userProfile.xp, userProfile.name]);

  // Toast auto-clear
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Show status indicator
  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setToast({ message, type });
  };

  // --- Geolocation Lock Feature ---
  const requestBrowserLocation = () => {
    if (!navigator.geolocation) {
      showToast("Browser does not support Geolocation", "warning");
      return;
    }
    
    showToast("Requesting browser GPS coordinates...", "info");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        // Aligarh bounding box check (approx: Lat 27.86 to 27.93, Lng 78.05 to 78.12)
        const inBox = latitude >= 27.86 && latitude <= 27.93 && longitude >= 78.05 && longitude <= 78.12;
        
        if (inBox) {
          const x = Math.round(((longitude - 78.05) / 0.07) * 100);
          const y = Math.round(((27.93 - latitude) / 0.07) * 100);
          setUserLocation({ x, y, isReal: true, lat: latitude, lng: longitude });
          showToast("📍 Live GPS Lock active! Position mapped to Aligarh.", "success");
        } else {
          showToast("📍 Geolocation active! Since you are outside Aligarh, we've locked your simulated avatar near the Marris Road critical issue.", "info");
          setUserLocation({ x: 34, y: 45, isReal: false, lat: latitude, lng: longitude });
        }
      },
      (error) => {
        console.warn("Geolocation permission error:", error);
        showToast("GPS error or permission denied. Reverting to simulated avatar.", "warning");
        setUserLocation({ x: 34, y: 45, isReal: false });
      },
      { enableHighAccuracy: true }
    );
  };

  // Auto-init browser location if available
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const inBox = latitude >= 27.86 && latitude <= 27.93 && longitude >= 78.05 && longitude <= 78.12;
          if (inBox) {
            const x = Math.round(((longitude - 78.05) / 0.07) * 100);
            const y = Math.round(((27.93 - latitude) / 0.07) * 100);
            setUserLocation({ x, y, isReal: true, lat: latitude, lng: longitude });
          } else {
            setUserLocation({ x: 34, y: 45, isReal: false, lat: latitude, lng: longitude });
          }
        },
        () => {
          // Keep default simulated position
        }
      );
    }
  }, []);

  // --- Active Leaderboard & Citizen Activity Simulation ---
  const triggerSimulatedCitizenActivity = () => {
    // Pick a random simulated issue from the pool that isn't already added
    const unusedSimulated = SIMULATED_POOL.filter(
      (sim) => !issues.some((issue) => issue.title === sim.title)
    );

    if (unusedSimulated.length === 0) {
      // If all are used, let's simulate a community upvote or resolve action
      const unresolved = issues.filter((i) => i.status !== "Resolved");
      if (unresolved.length > 0) {
        const randomIssue = unresolved[Math.floor(Math.random() * unresolved.length)];
        const isVerifiedAction = randomIssue.upvotes + 1 === 10;

        setIssues((prevIssues) =>
          prevIssues.map((issue) => {
            if (issue.id === randomIssue.id) {
              const nextVotes = issue.upvotes + 1;
              const meetsThreshold = nextVotes >= 10;
              const wasVerified = issue.isCommunityVerified;
              const updatedTimeline = [...issue.timeline];
              
              if (!wasVerified && meetsThreshold) {
                updatedTimeline.push({
                  status: issue.status,
                  timestamp: new Date().toISOString(),
                  note: `Community Verified: Issue reached high civic support of ${nextVotes} upvotes.`
                });
              }

              return {
                ...issue,
                upvotes: nextVotes,
                isCommunityVerified: meetsThreshold,
                timeline: updatedTimeline
              };
            }
            return issue;
          })
        );

        // Find leader or random reporter
        const reporters = ["Sunita Deshmukh", "Arjun Verma", "Karan Mehta", "Priyanka Sen"];
        const randomReporter = reporters[Math.floor(Math.random() * reporters.length)];
        const matchMember = leaderboard.find((m) => m.name === randomReporter);
        
        if (matchMember) {
          setLeaderboard((prev) =>
            prev.map((m) => {
              if (m.id === matchMember.id) {
                const nextXP = m.xp + 20;
                const { level, title } = getMemberInfoForXP(nextXP);
                return { ...m, xp: nextXP, level, title };
              }
              return m;
            })
          );
          showToast(
            `📢 [Aligarh Citizens] ${randomReporter} upvoted "${randomIssue.title.substring(0, 30)}..." (+20 XP)!`,
            "info"
          );
          addActivityLog(randomReporter, `Upvoted '${randomIssue.title.substring(0, 30)}...'`, 20);
        }
      }
      return;
    }

    const nextSim = unusedSimulated[Math.floor(Math.random() * unusedSimulated.length)];
    const newSimIssue: Issue = {
      id: `sim-issue-${Date.now()}`,
      title: nextSim.title!,
      description: nextSim.description!,
      category: nextSim.category as IssueCategory,
      status: "Open",
      severity: nextSim.severity as IssueSeverity,
      upvotes: Math.floor(Math.random() * 5) + 1,
      reporterName: nextSim.reporterName!,
      location: nextSim.location!,
      createdAt: new Date().toISOString(),
      isCommunityVerified: false,
      priorityScore: nextSim.severity === "Critical" ? 5 : nextSim.severity === "High" ? 4 : 3,
      department: nextSim.department!,
      estimatedDays: nextSim.estimatedDays!,
      summary: nextSim.summary!,
      recommendation: nextSim.recommendation!,
      timeline: [
        {
          status: "Open",
          timestamp: new Date().toISOString(),
          note: `Issue reported by active community guardian ${nextSim.reporterName}.`
        }
      ],
      mapCoords: nextSim.mapCoords as { x: number; y: number }
    };

    setIssues((prev) => [newSimIssue, ...prev]);

    // Find and award XP to the reporter on the leaderboard!
    setLeaderboard((prev) =>
      prev.map((member) => {
        if (member.name === nextSim.reporterName) {
          const nextXP = member.xp + 50;
          const { level, title } = getMemberInfoForXP(nextXP);
          return { ...member, xp: nextXP, level, title };
        }
        return member;
      })
    );

    showToast(
      `📢 [Aligarh Community] ${nextSim.reporterName} reported a new ${nextSim.category} concern: "${nextSim.title}" (+50 XP)!`,
      "info"
    );
    addActivityLog(nextSim.reporterName!, `Reported '${nextSim.title!.substring(0, 30)}...'`, 50);
  };

  // Background activity simulation every 45 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      triggerSimulatedCitizenActivity();
    }, 45000);
    return () => clearInterval(timer);
  }, [issues, leaderboard]);

  // --- Level & XP Management ---
  const addXP = (amount: number, reason: string) => {
    setUserProfile((prev) => {
      const nextXP = prev.xp + amount;
      // Simple Level logic: level 1: 0-100, level 2: 101-250, level 3: 251-500, level 4: 501-800, level 5: 801-1200, level 6: 1201-1700, etc.
      // Dynamic Thresholds: Level * 200 XP
      let level = prev.level;
      let nextLevelThreshold = level * 250;
      
      while (nextXP >= nextLevelThreshold && level < 10) {
        level += 1;
        nextLevelThreshold = level * 250;
      }

      // Title mapped to levels
      const titles = [
        "Novice Observer", // 1
        "Active Watcher",  // 2
        "Investigator",    // 3
        "Community Supervisor", // 4
        "Vanguard",        // 5
        "Neighborhood Sentinel", // 6
        "Community Hero",   // 7
        "Civic Champion",   // 8
        "Elite Guardian",   // 9
        "Sovereign Protector" // 10
      ];
      const title = titles[level - 1] || "Senior Hero";

      if (level > prev.level) {
        showToast(`🎉 Level Up! You are now Level ${level} - "${title}"!`, "success");
      } else {
        showToast(`+${amount} XP: ${reason}`, "info");
      }

      // Update leaderboard as well
      setLeaderboard((prevLeaderboard) => {
        return prevLeaderboard.map((member) => {
          if (member.id === "user-current-leaderboard" || member.isCurrentUser) {
            return { ...member, xp: nextXP, level, title };
          }
          return member;
        });
      });

      return {
        ...prev,
        xp: nextXP,
        level,
        title,
      };
    });
  };

  const handleClaimBadgeBonus = (badgeId: string) => {
    const badge = badges.find(b => b.id === badgeId);
    if (!badge) return;
    if (!badge.unlocked) {
      showToast("This badge is locked. Participate more to unlock it!", "warning");
      return;
    }
    if (badge.claimed) {
      showToast("You have already claimed this achievement reward!", "info");
      return;
    }

    const bonus = badge.xpBonus || 50;
    
    // Set badges state first
    setBadges((prev) => prev.map((b) => b.id === badgeId ? { ...b, claimed: true } : b));
    
    // Then add the XP
    addXP(bonus, `Claimed achievement reward for "${badge.name}"`);
  };

  // --- Photo Upload Handler ---
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast("Photo must be less than 2MB", "warning");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormPhoto(reader.result as string);
        showToast("Photo uploaded successfully!", "success");
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Proof of Resolution Photo Upload Handler ---
  const handleResolutionPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast("Photo must be less than 2MB", "warning");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setResolutionPhoto(reader.result as string);
        showToast("Proof photo uploaded successfully!", "success");
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Export Issue Details to PDF ---
  const exportToPDF = (issue: Issue) => {
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // Background accent
      doc.setFillColor(18, 20, 28);
      doc.rect(0, 0, 210, 42, "F");

      // Banner Text
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text("COMMUNITY INFRASTRUCTURE COMPLAINT REPORT", 15, 18);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(160, 160, 175);
      doc.text("MUNICIPAL AUTHORITY SUBMISSION PORTAL • COMMUNITY HERO", 15, 25);

      doc.setFontSize(8);
      doc.setTextColor(0, 212, 170); // Teal accent
      doc.setFont("helvetica", "bold");
      doc.text(`REPORT ID: #${issue.id.toUpperCase()}`, 15, 33);

      let y = 52;

      // Report Header info
      doc.setTextColor(18, 20, 28);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("I. BASIC COMPLAINT DETAILS", 15, y);
      y += 5;

      // Thin accent line
      doc.setDrawColor(108, 99, 255);
      doc.setLineWidth(0.4);
      doc.line(15, y, 195, y);
      y += 8;

      // Two-column layout for details
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      
      // Left Column Labels
      doc.setFont("helvetica", "bold");
      doc.text("Title / Subject:", 15, y);
      doc.text("Category:", 15, y + 6);
      doc.text("Current Status:", 15, y + 12);
      doc.text("Location of Issue:", 15, y + 18);

      // Left Column Values
      doc.setTextColor(18, 20, 28);
      doc.text(issue.title.length > 35 ? issue.title.substring(0, 32) + "..." : issue.title, 50, y);
      doc.text(issue.category, 50, y + 6);
      
      // Status text coloring
      if (issue.status === "Open") {
        doc.setTextColor(239, 68, 68); // Red
      } else if (issue.status === "In Progress") {
        doc.setTextColor(245, 158, 11); // Amber
      } else {
        doc.setTextColor(16, 185, 129); // Emerald
      }
      doc.text(issue.status.toUpperCase(), 50, y + 12);

      doc.setTextColor(18, 20, 28);
      doc.text(issue.location || "Bijnor, Uttar Pradesh", 50, y + 18);

      // Right Column Labels
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 116, 139);
      doc.text("Date Reported:", 115, y);
      doc.text("Reporter Name:", 115, y + 6);
      doc.text("Issue Severity:", 115, y + 12);
      doc.text("Priority Score:", 115, y + 18);

      // Right Column Values
      doc.setTextColor(18, 20, 28);
      const dateStr = issue.createdAt ? new Date(issue.createdAt).toLocaleDateString() : new Date().toLocaleDateString();
      doc.text(dateStr, 150, y);
      doc.text(issue.reporterName || "Anonymous Citizen", 150, y + 6);
      doc.text(issue.severity, 150, y + 12);
      doc.text(`${issue.priorityScore} / 5`, 150, y + 18);

      y += 28;

      // Complaint Description
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(18, 20, 28);
      doc.text("II. DESCRIPTION & EVIDENCE", 15, y);
      y += 5;

      doc.setDrawColor(108, 99, 255);
      doc.line(15, y, 195, y);
      y += 8;

      // Add description text (multiline wrap)
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const splitDescription = doc.splitTextToSize(issue.description, 175);
      doc.text(splitDescription, 15, y);
      
      y += (splitDescription.length * 4.8) + 6;

      // Add image evidence if present
      if (issue.photoUrl && (issue.photoUrl.startsWith("data:") || issue.photoUrl.startsWith("http"))) {
        try {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(100, 116, 139);
          doc.text("Citizen Photographic Evidence:", 15, y);
          y += 5;
          
          let format = "JPEG";
          if (issue.photoUrl.includes("png")) {
            format = "PNG";
          }
          // Insert image at max width 80mm and height 45mm
          doc.addImage(issue.photoUrl, format, 15, y, 80, 45);
          y += 52;
        } catch (imgErr) {
          console.error("PDF image generation error:", imgErr);
          doc.setFont("helvetica", "italic");
          doc.setFontSize(9);
          doc.setTextColor(150, 100, 100);
          doc.text("[Photographic evidence was attached to the original digital report]", 15, y);
          y += 8;
        }
      }

      // Check height before proceeding to next sections
      if (y > 215) {
        doc.addPage();
        y = 25;
      }

      // AI routing & Municipal Authority assignment
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(18, 20, 28);
      doc.text("III. MUNICIPAL ACTION PLAN & AI ROUTING", 15, y);
      y += 5;

      doc.setDrawColor(108, 99, 255);
      doc.line(15, y, 195, y);
      y += 8;

      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text("Target Department:", 15, y);
      doc.text("Est. Resolution Time:", 15, y + 6);
      doc.text("Risk Multiplier / Priority:", 15, y + 12);

      doc.setTextColor(18, 20, 28);
      doc.setFont("helvetica", "bold");
      doc.text(issue.department || "PWD", 55, y);
      doc.text(`${issue.estimatedDays || 5} Days`, 55, y + 6);
      
      let riskLabel = "Standard Grid Priority";
      if (issue.priorityScore >= 4) {
        riskLabel = "High / Urgent Priority (Accelerated Dispatch)";
      } else if (issue.priorityScore === 3) {
        riskLabel = "Medium Priority (Scheduled Maintenance)";
      }
      doc.text(riskLabel, 55, y + 12);

      y += 20;

      // Safety Recommendation block
      doc.setFillColor(248, 250, 252); // Soft gray background
      doc.rect(15, y, 180, 22, "F");
      doc.setDrawColor(226, 232, 240);
      doc.rect(15, y, 180, 22, "D");

      doc.setTextColor(108, 99, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text("AI CIVIC RECOMMENDATION & SAFETY TIP:", 18, y + 6);

      doc.setTextColor(51, 65, 85);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      const recText = issue.recommendation || "Maintain caution around the affected area. Municipal units have been briefed for immediate inspection.";
      const splitRec = doc.splitTextToSize(recText, 172);
      doc.text(splitRec, 18, y + 12);

      y += 30;

      // Timeline section
      if (issue.timeline && issue.timeline.length > 0) {
        if (y > 210) {
          doc.addPage();
          y = 25;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(18, 20, 28);
        doc.text("IV. WORKFLOW TIMELINE & RESOLUTION TRAIL", 15, y);
        y += 5;

        doc.setDrawColor(108, 99, 255);
        doc.line(15, y, 195, y);
        y += 8;

        issue.timeline.forEach((step, idx) => {
          if (y > 240) {
            doc.addPage();
            y = 25;
          }

          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(18, 20, 28);
          const stepDateStr = new Date(step.timestamp).toLocaleString();
          doc.text(`[${stepDateStr}] - ${step.status.toUpperCase()}`, 15, y);
          y += 5;

          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(71, 85, 105);
          const splitNote = doc.splitTextToSize(step.note, 175);
          doc.text(splitNote, 20, y);
          y += (splitNote.length * 4.5);

          // Render Resolution proof photo if available!
          if (step.proofPhotoUrl) {
            try {
              if (y > 240) {
                doc.addPage();
                y = 25;
              }
              doc.setFont("helvetica", "bold");
              doc.setFontSize(8.5);
              doc.setTextColor(0, 160, 130);
              doc.text("✓ PHOTOGRAPHIC PROOF ATTACHED:", 20, y);
              y += 4;
              
              let proofFormat = "JPEG";
              if (step.proofPhotoUrl.includes("png")) {
                proofFormat = "PNG";
              }
              doc.addImage(step.proofPhotoUrl, proofFormat, 20, y, 60, 34);
              y += 38;
            } catch (pErr) {
              console.error("Error adding proof photo to PDF:", pErr);
              doc.setFont("helvetica", "italic");
              doc.setFontSize(8.5);
              doc.text("[Photographic proof registered on original verification log]", 20, y);
              y += 6;
            }
          }
          y += 4;
        });
      }

      // Page Footer on all pages
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(`Generated on ${new Date().toLocaleString()} | Community Hero Civic Portal`, 15, 287);
        doc.text(`Page ${i} of ${pageCount}`, 195, 287, { align: "right" });
      }

      // Save PDF
      const sanitizedTitle = issue.title.toLowerCase().replace(/[^a-z0-9]/g, "_").substring(0, 20);
      const filename = `Municipal_Report_${sanitizedTitle || "issue"}_${issue.id}.pdf`;
      doc.save(filename);
      showToast("Official PDF report exported successfully!", "success");
    } catch (error) {
      console.error("PDF generation failed:", error);
      showToast("Failed to generate PDF. Check browser console.", "warning");
    }
  };

  // --- AI Analysis Core Logic ---
  const handleRunAIAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDescription.trim()) {
      showToast("Please enter a title and description first.", "warning");
      return;
    }

    setAiAnalysisState("analyzing");
    setAiError(null);

    try {
      const response = await fetch("/api/gemini/analyze-issue", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(customApiKey ? { "x-gemini-api-key": customApiKey } : {}),
        },
        body: JSON.stringify({
          title: formTitle,
          description: formDescription,
          location: formLocation,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error ${response.status}`);
      }

      const result: IssueAnalysis = await response.json();
      setAiAnalysisResult(result);
      setAiAnalysisState("reviewed");
      showToast("AI analysis complete! Review categorization below.", "success");
    } catch (err: any) {
      console.warn("Express backend analysis error, applying client-side smart fallback:", err);
      // Let's implement a stellar deterministic client-side analysis in case of key configuration issues
      const descriptionLower = formDescription.toLowerCase();
      const titleLower = formTitle.toLowerCase();
      
      let category: IssueCategory = "Other Infrastructure";
      let department: "PWD" | "Jal Nigam" | "UESL" | "Nagar Palika" = "Nagar Palika";
      let severity: IssueSeverity = "Medium";
      let priorityScore = 3;
      let estimatedDays = 5;

      // Category extraction matching
      if (descriptionLower.includes("pothole") || titleLower.includes("road") || descriptionLower.includes("pavement") || titleLower.includes("flyover")) {
        category = "Roads & Potholes";
        department = "PWD";
        estimatedDays = 7;
      } else if (descriptionLower.includes("water") || descriptionLower.includes("leak") || titleLower.includes("drain") || titleLower.includes("pipe")) {
        category = "Water & Drainage";
        department = "Jal Nigam";
        estimatedDays = 4;
      } else if (descriptionLower.includes("light") || titleLower.includes("bulb") || titleLower.includes("lamp") || descriptionLower.includes("dark")) {
        category = "Street Lighting";
        department = "UESL";
        estimatedDays = 2;
      } else if (descriptionLower.includes("garbage") || titleLower.includes("waste") || descriptionLower.includes("dumpster") || titleLower.includes("trash")) {
        category = "Waste Management";
        department = "Nagar Palika";
        estimatedDays = 3;
      }

      // Severity extraction matching
      if (descriptionLower.includes("critical") || descriptionLower.includes("accident") || descriptionLower.includes("immediate") || descriptionLower.includes("danger") || descriptionLower.includes("burst")) {
        severity = "Critical";
        priorityScore = 5;
        estimatedDays = Math.max(1, Math.round(estimatedDays / 3));
      } else if (descriptionLower.includes("high") || descriptionLower.includes("severe") || descriptionLower.includes("broken") || descriptionLower.includes("smell")) {
        severity = "High";
        priorityScore = 4;
        estimatedDays = Math.max(2, Math.round(estimatedDays * 0.75));
      } else if (descriptionLower.includes("low") || descriptionLower.includes("minor")) {
        severity = "Low";
        priorityScore = 1;
        estimatedDays = estimatedDays * 2;
      }

      const summary = `Reported ${category.toLowerCase()} issue regarding: "${formTitle.substring(0, 50)}...".`;
      const recommendation = category === "Roads & Potholes" 
        ? "Please reduce speed limit in the affected zone." 
        : category === "Water & Drainage" 
        ? "Conserve regional water and store backups." 
        : category === "Street Lighting"
        ? "Walk with a flashlight or in companion groups at night."
        : "Secure waste bags in heavy plastic containers until clearance.";

      const mockAnalysis: IssueAnalysis = {
        category,
        severity,
        priorityScore,
        department,
        estimatedDays,
        summary,
        recommendation,
      };

      // Set state
      setAiAnalysisResult(mockAnalysis);
      setAiAnalysisState("reviewed");
      showToast("AI analysis simulated via backup parser.", "info");
    }
  };

  // --- Submit Finalized Issue ---
  const handleFinalSubmit = () => {
    if (!aiAnalysisResult) return;

    const newIssue: Issue = {
      id: `issue-${Date.now()}`,
      title: formTitle,
      description: formDescription,
      location: formLocation || "Aligarh, UP",
      photoUrl: formPhoto || undefined,
      category: aiAnalysisResult.category,
      status: "Open",
      severity: aiAnalysisResult.severity,
      upvotes: 0,
      reporterName: userProfile.name,
      createdAt: new Date().toISOString(),
      isCommunityVerified: false,
      priorityScore: aiAnalysisResult.priorityScore,
      department: aiAnalysisResult.department,
      estimatedDays: aiAnalysisResult.estimatedDays,
      summary: aiAnalysisResult.summary,
      recommendation: aiAnalysisResult.recommendation,
      futureProblemPrediction: aiAnalysisResult.futureProblemPrediction || "",
      timeline: [
        {
          status: "Open",
          timestamp: new Date().toISOString(),
          note: "Issue successfully registered with verified AI metadata auditing."
        }
      ],
      mapCoords: { ...mapSelectionCoords }
    };

    setIssues((prev) => [newIssue, ...prev]);
    
    // XP reward +50 XP
    addXP(50, "Reporting a new community infrastructure issue");
    addActivityLog(userProfile.name, `Reported '${formTitle.substring(0, 30)}...'`, 50);

    // Unlock First Report badge if not already unlocked
    setBadges((prevBadges) => {
      return prevBadges.map((badge) => {
        if (badge.id === "badge-first" && !badge.unlocked) {
          showToast(`🏆 Badge Unlocked: "First Report"!`, "success");
          return { ...badge, unlocked: true };
        }
        return badge;
      });
    });

    // Reset Form
    setFormTitle("");
    setFormDescription("");
    setFormLocation("");
    setFormPhoto(null);
    setAiAnalysisState("idle");
    setAiAnalysisResult(null);

    // Switch tab to Feed to see the post
    setActiveTab("feed");
    showToast("Community issue successfully published!", "success");
  };

  // --- Upvote & Community Verification Logic ---
  const handleUpvote = (issueId: string) => {
    let upvoted = false;
    setIssues((prevIssues) => {
      return prevIssues.map((issue) => {
        if (issue.id === issueId) {
          const nextVotes = issue.upvotes + 1;
          const meetsThreshold = nextVotes >= 10;
          const wasVerified = issue.isCommunityVerified;
          
          if (!wasVerified && meetsThreshold) {
            upvoted = true;
          }

          const updatedTimeline = [...issue.timeline];
          if (!wasVerified && meetsThreshold) {
            updatedTimeline.push({
              status: issue.status,
              timestamp: new Date().toISOString(),
              note: `Community Verified: Issue reached high civic support of ${nextVotes} upvotes.`
            });
          }

          return {
            ...issue,
            upvotes: nextVotes,
            isCommunityVerified: meetsThreshold,
            // Increase priority score based on high voting
            priorityScore: Math.min(5, issue.priorityScore + (meetsThreshold && !wasVerified ? 1 : 0)),
            timeline: updatedTimeline
          };
        }
        return issue;
      });
    });

    // Upvote rewards +20 XP
    addXP(20, "Verifying a community report");

    const upvotedIssue = issues.find(i => i.id === issueId);
    if (upvotedIssue) {
      addActivityLog(userProfile.name, `Upvoted '${upvotedIssue.title.substring(0, 30)}...'`, 20);
    }
    if (upvotedIssue && upvotedIssue.category === "Waste Management") {
      setBadges((prev) => {
        return prev.map((badge) => {
          if (badge.id === "badge-eco" && !badge.unlocked) {
            setTimeout(() => showToast(`🏆 Badge Unlocked: "Eco Warrior"!`, "success"), 200);
            return { ...badge, unlocked: true };
          }
          return badge;
        });
      });
    }

    if (upvoted) {
      showToast("🔥 High-Support! Issue is now Community Verified!", "success");
      
      // Update badge progress if 10 Verified badge is not unlocked
      setBadges((prev) => {
        return prev.map((badge) => {
          if (badge.id === "badge-verified" && !badge.unlocked) {
            return { ...badge, unlocked: true };
          }
          return badge;
        });
      });
    }
  };

  // --- Developer/Admin Resolution Tool (For simulation/interactive review) ---
  const handleUpdateStatus = (issueId: string, nextStatus: IssueStatus, customNote?: string, proofPhotoUrl?: string) => {
    setIssues((prev) => {
      return prev.map((issue) => {
        if (issue.id === issueId) {
          const updatedTimeline = [...issue.timeline];
          updatedTimeline.push({
            status: nextStatus,
            timestamp: new Date().toISOString(),
            note: customNote || `Status updated to ${nextStatus}. Admin panel verification.`,
            proofPhotoUrl: proofPhotoUrl
          });

          // If resolved, reward user +100 XP
          if (nextStatus === "Resolved") {
            addXP(100, "Successfully observing resolution validation on your issue");
            addActivityLog(userProfile.name, `Resolved & verified '${issue.title.substring(0, 30)}...'`, 100);
            
            // Check for Issue Slayer Badge
            setBadges((prevBadges) => {
              return prevBadges.map((badge) => {
                if (badge.id === "badge-slayer" && !badge.unlocked) {
                  showToast(`🏆 Badge Unlocked: "Issue Slayer"!`, "success");
                  return { ...badge, unlocked: true };
                }
                return badge;
              });
            });
          }

          return {
            ...issue,
            status: nextStatus,
            timeline: updatedTimeline
          };
        }
        return issue;
      });
    });

    // Update selectedIssue if currently in focus modal
    if (selectedIssue && selectedIssue.id === issueId) {
      setSelectedIssue((prev) => {
        if (!prev) return null;
        const updatedTimeline = [...prev.timeline];
        updatedTimeline.push({
          status: nextStatus,
          timestamp: new Date().toISOString(),
          note: customNote || `Status updated to ${nextStatus}. Admin panel verification.`,
          proofPhotoUrl: proofPhotoUrl
        });
        return {
          ...prev,
          status: nextStatus,
          timeline: updatedTimeline
        };
      });
    }

    showToast(`Issue is now marked as "${nextStatus}"!`, "success");
  };

  // --- AI Predictive Insights Refresh ---
  const handleRefreshInsights = async () => {
    setIsRefreshingInsights(true);
    try {
      const response = await fetch("/api/gemini/predictive-insights", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(customApiKey ? { "x-gemini-api-key": customApiKey } : {}),
        },
        body: JSON.stringify({ issues }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const result: AIInsights = await response.json();
      setAiInsights(result);
      showToast("AI Predictive Insights updated successfully!", "success");
    } catch (error) {
      console.warn("Could not reach server-side predictive model, computing smart local predictive metrics:", error);
      
      // Calculate hotspots
      const openCount = issues.filter(i => i.status === "Open").length;
      const criticalCount = issues.filter(i => i.severity === "Critical").length;
      const resolvedCount = issues.filter(i => i.status === "Resolved").length;

      const dynamicPrediction = {
        title: "Localized Grid Outage Risk",
        content: `Based on active lighting concerns in Mandi Road and water mains failures, we predict a high probability of localized soil erosion affecting electrical conduit lines near Sector 4.`,
        metric: `${Math.min(90, 50 + (criticalCount * 10))}% Compound Hazard`
      };

      const dynamicAlert = {
        title: `${criticalCount > 0 ? "Extreme Outage Clusters" : "Active Infrastructure Bottlenecks"}`,
        content: `Our data indicates ${openCount} unaddressed open concerns. Urgent warning at intersection lines where heavy water leaking is degrading PWD road foundations.`,
        metric: `${criticalCount} Critical Threats`
      };

      const dynamicWin = {
        title: "Neighborhood Synergy Win",
        content: `With ${resolvedCount} issues fully resolved, community response speeds are averaging 3 days, outperforming the civic standard by 25%.`,
        metric: `+25% Speed Gain`
      };

      setAiInsights({
        prediction: dynamicPrediction,
        alert: dynamicAlert,
        win: dynamicWin
      });
      showToast("AI Predictive insights updated locally with current state data.", "info");
    } finally {
      setIsRefreshingInsights(false);
      // Unlock Civic Analyst badge if not already unlocked
      setBadges((prevBadges) => {
        let unlockedNew = false;
        const updated = prevBadges.map((badge) => {
          if (badge.id === "badge-analyst" && !badge.unlocked) {
            unlockedNew = true;
            return { ...badge, unlocked: true };
          }
          return badge;
        });
        if (unlockedNew) {
          // Wrap in setTimeout to avoid React concurrent render warning
          setTimeout(() => {
            showToast(`🏆 Badge Unlocked: "Civic Analyst"!`, "success");
          }, 100);
        }
        return updated;
      });
    }
  };

  // --- SVG Map Coordinates Assignment on Click ---
  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setMapSelectionCoords({ x, y });
    showToast(`Set issue coordinates: X ${x}%, Y ${y}%`, "info");
  };

  // --- Stats Calculations ---
  const totalCount = issues.length;
  const openCount = issues.filter((i) => i.status === "Open").length;
  const progressCount = issues.filter((i) => i.status === "In Progress").length;
  const resolvedCount = issues.filter((i) => i.status === "Resolved").length;
  const verifiedCount = issues.filter((i) => i.isCommunityVerified).length;

  const categoryCounts = {
    "Roads & Potholes": issues.filter((i) => i.category === "Roads & Potholes").length,
    "Water & Drainage": issues.filter((i) => i.category === "Water & Drainage").length,
    "Street Lighting": issues.filter((i) => i.category === "Street Lighting").length,
    "Waste Management": issues.filter((i) => i.category === "Waste Management").length,
    "Other Infrastructure": issues.filter((i) => i.category === "Other Infrastructure").length,
  };

  const categoryResolutionTimes = {
    "Roads & Potholes": "7 Days",
    "Water & Drainage": "4 Days",
    "Street Lighting": "2 Days",
    "Waste Management": "1 Day",
    "Other Infrastructure": "5 Days",
  };

  // --- Filtering & Sorting ---
  const filteredIssues = issues
    .filter((issue) => {
      const matchSearch =
        issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        issue.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = filterCategory === "All" || issue.category === filterCategory;
      const matchStatus = filterStatus === "All" || issue.status === filterStatus;
      return matchSearch && matchCategory && matchStatus;
    })
    .sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      } else if (sortBy === "upvotes") {
        return b.upvotes - a.upvotes;
      } else {
        return b.priorityScore - a.priorityScore;
      }
    });

  // Hotspots list (Sector calculation based on locations)
  const hotspots = [
    { name: "Marris Road Area", count: issues.filter((i) => i.location.toLowerCase().includes("marris")).length, severity: "Critical" },
    { name: "Civil Court / Ramghat", count: issues.filter((i) => i.location.toLowerCase().includes("court") || i.location.toLowerCase().includes("ramghat")).length, severity: "High" },
    { name: "Jamalpur / Fort Road", count: issues.filter((i) => i.location.toLowerCase().includes("jamalpur") || i.location.toLowerCase().includes("fort")).length, severity: "High" },
  ].sort((a, b) => b.count - a.count);

  if (authView === "login") {
    return (
      <Login 
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setAuthView("app");
          setActiveTab("dashboard");
        }}
        onNavigateToSignup={() => setAuthView("signup")}
        onBackToLanding={() => setAuthView("app")}
      />
    );
  }

  if (authView === "signup") {
    return (
      <Signup 
        onSignupSuccess={(user) => {
          setCurrentUser(user);
          setAuthView("app");
          setActiveTab("dashboard");
        }}
        onNavigateToLogin={() => setAuthView("login")}
        onBackToLanding={() => setAuthView("app")}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen bg-[#070913] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(108,99,255,0.18),rgba(255,255,255,0))] text-slate-200 font-sans overflow-hidden">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 bg-[#0d111e]/80 backdrop-blur-md border border-white/10 border-l-4 border-l-[#6c63ff] px-4 py-3 rounded-xl shadow-2xl transition-all animate-bounce">
          <Sparkles className="w-5 h-5 text-[#00d4aa]" />
          <div>
            <p className="text-xs text-slate-400 font-mono">SYSTEM UPDATE</p>
            <p className="text-sm font-semibold text-white">{toast.message}</p>
          </div>
          <button onClick={() => setToast(null)} className="text-slate-500 hover:text-white ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden animate-fade-in" 
          onClick={() => setIsMobileSidebarOpen(false)} 
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed lg:relative inset-y-0 left-0 w-72 bg-[#090b14]/95 lg:bg-[#090b14]/50 backdrop-blur-2xl lg:backdrop-blur-xl border-r border-white/5 flex flex-col justify-between shrink-0 z-50 lg:z-10 transition-transform duration-300 ease-in-out ${
        isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      }`}>
        <div>
          {/* Brand Logo */}
          <div className="p-6 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-[#6c63ff] to-[#00d4aa] rounded-xl flex items-center justify-center font-bold text-white text-2xl shadow-lg shadow-[#6c63ff]/20">
                C
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-white font-display">Community Hero</h1>
                <p className="text-[10px] text-[#00d4aa] font-mono tracking-wider uppercase font-semibold">Hyperlocal Solver</p>
              </div>
            </div>
            
            {/* Mobile Close Button */}
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 active:scale-95 transition-all"
              title="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className="p-4 space-y-1">
            <button
              onClick={() => { setActiveTab("dashboard"); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "dashboard"
                  ? "bg-white/[0.04] text-white border-l-4 border-[#6c63ff] shadow-[0_0_15px_rgba(108,99,255,0.1)] backdrop-blur-sm"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <BarChart2 className="w-5 h-5 text-indigo-400" />
                <span>Dashboard</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-40" />
            </button>

            <button
              onClick={() => { setActiveTab("report"); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "report"
                  ? "bg-white/[0.04] text-white border-l-4 border-[#6c63ff] shadow-[0_0_15px_rgba(108,99,255,0.1)] backdrop-blur-sm"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <PlusCircle className="w-5 h-5 text-purple-400" />
                <span>Report Issue</span>
              </div>
              <span className="bg-[#6c63ff]/20 text-[#6c63ff] text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">AI</span>
            </button>

            <button
              onClick={() => { setActiveTab("map"); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "map"
                  ? "bg-white/[0.04] text-white border-l-4 border-[#6c63ff] shadow-[0_0_15px_rgba(108,99,255,0.1)] backdrop-blur-sm"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <MapIcon className="w-5 h-5 text-emerald-400" />
                <span>Live Map</span>
              </div>
              <span className="bg-red-500/20 text-red-400 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold animate-pulse">LIVE</span>
            </button>

            <button
              onClick={() => { setActiveTab("feed"); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "feed"
                  ? "bg-white/[0.04] text-white border-l-4 border-[#6c63ff] shadow-[0_0_15px_rgba(108,99,255,0.1)] backdrop-blur-sm"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <Filter className="w-5 h-5 text-amber-400" />
                <span>Issue Feed & Logs</span>
              </div>
              <span className="bg-[#00d4aa]/20 text-[#00d4aa] text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">{issues.length}</span>
            </button>

            <button
              onClick={() => { setActiveTab("leaderboard"); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "leaderboard"
                  ? "bg-white/[0.04] text-white border-l-4 border-[#6c63ff] shadow-[0_0_15px_rgba(108,99,255,0.1)] backdrop-blur-sm"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <Award className="w-5 h-5 text-teal-400" />
                <span>Hero Leaderboard</span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-40" />
            </button>
          </nav>

          {/* Theme Switcher */}
          <div className="px-4 py-2 border-t border-white/5 mt-2 theme-switcher-section">
            <div className="bg-white/[0.02] p-2.5 rounded-xl border border-white/5 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400 font-medium">Theme Mode</span>
              <button
                onClick={toggleTheme}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6c63ff]/10 hover:bg-[#6c63ff]/20 text-[#6c63ff] font-bold text-xs transition-all active:scale-95 cursor-pointer"
                title="Toggle Accessibility Theme"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span>Contrast Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Dark / Neon</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* User Profile Progress Area */}
        <div className="p-4 border-t border-white/5 bg-black/10 backdrop-blur-sm">
          <div className="bg-white/[0.02] p-4 rounded-2xl border border-white/5 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <img
                src={userProfile.avatar}
                alt="Avatar"
                className="w-10 h-10 rounded-xl object-cover border-2 border-[#6c63ff]/40"
              />
              <div>
                <h4 className="text-xs font-mono text-[#00d4aa] uppercase tracking-wide">Level {userProfile.level} • {userProfile.title}</h4>
                <p className="text-sm font-bold text-white font-display">{userProfile.name}</p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>XP PROGRESS</span>
                <span className="font-mono text-white font-bold">{userProfile.xp} / {userProfile.level * 250} XP</span>
              </div>
              <div className="w-full bg-slate-800/50 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#6c63ff] to-[#00d4aa] h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (userProfile.xp / (userProfile.level * 250)) * 100)}%` }}
                ></div>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-white/5 flex justify-between items-center text-[11px] text-slate-400">
              <span>Achieved Badges</span>
              <span className="bg-[#6c63ff]/20 text-[#6c63ff] font-mono px-2 py-0.5 rounded font-bold">
                {badges.filter(b => b.unlocked).length} Active
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Header / Nav Bar */}
        <header className="h-16 border-b border-white/5 bg-[#0d101d]/60 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 active:scale-95 transition-all mr-1"
              title="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-lg sm:text-xl font-bold text-white font-display flex items-center gap-2">
              <span className="text-[#6c63ff]">Aligarh</span>
              <span className="text-slate-400 font-normal">UP</span>
            </h2>
            <div className="h-4 w-px bg-slate-800 hidden sm:block"></div>
            <p className="text-xs text-slate-400 hidden lg:block">Empowering residents to monitor, report and resolve local public concerns.</p>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setFormTitle("");
                setFormDescription("");
                setActiveTab("report");
              }}
              className="bg-gradient-to-r from-[#6c63ff] to-[#00d4aa] hover:opacity-90 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-[#6c63ff]/10 flex items-center gap-2 hidden sm:flex"
            >
              <Plus className="w-4 h-4" />
              Report Issue
            </button>

            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center gap-2.5 p-1.5 px-3 bg-white/[0.04] hover:bg-white/[0.08] rounded-xl border border-white/5 transition-all text-left"
                >
                  <img
                    src={currentUser.photoURL || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"}
                    alt="profile"
                    className="w-7 h-7 rounded-lg object-cover border border-white/10"
                  />
                  <div className="hidden md:block">
                    <p className="text-xs font-bold text-white leading-tight">{currentUser.displayName}</p>
                    <p className="text-[9px] text-[#00d4aa] font-mono leading-none">Level {userProfile.level} {userProfile.title}</p>
                  </div>
                </button>

                {showProfileDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowProfileDropdown(false)}></div>
                    <div className="absolute right-0 mt-2 w-52 bg-[#090b14] border border-white/10 rounded-2xl shadow-2xl p-2.5 z-50 space-y-1 animate-fade-in">
                      <div className="px-3 py-2 border-b border-white/5 mb-1.5">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Account Info</p>
                        <p className="text-xs font-bold text-white truncate">{currentUser.email}</p>
                      </div>
                      <button
                        onClick={() => {
                          setShowProfileDropdown(false);
                          setActiveTab("leaderboard");
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:bg-white/5 rounded-xl transition-all font-medium flex items-center gap-2"
                      >
                        <User className="w-3.5 h-3.5 text-indigo-400" />
                        <span>My Profile & Stats</span>
                      </button>
                      <button
                        onClick={async () => {
                          setShowProfileDropdown(false);
                          await authService.logout();
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all font-medium flex items-center gap-2"
                      >
                        <X className="w-3.5 h-3.5 text-rose-400" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                onClick={() => setAuthView("login")}
                className="relative group overflow-hidden bg-gradient-to-r from-[#2563EB] to-[#1d4ed8] hover:from-[#1d4ed8] hover:to-[#1e40af] text-white text-xs font-medium px-5 py-2 rounded-full transition-all duration-300 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 flex items-center gap-1.5 border border-blue-400/20 active:scale-95 cursor-pointer"
              >
                <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-shimmer" />
                <LogIn className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                <span>Sign In / Join</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Pages */}
        <main className="flex-1 overflow-y-auto p-8">
          
          {/* TAB 1: DASHBOARD */}
          {activeTab === "dashboard" && (
            <div className="space-y-8">
              
              {/* Introduction & Quick Insights Banner */}
              <div className="intro-banner p-6 rounded-3xl bg-gradient-to-r from-[#1b1935] to-[#121c22] border border-[#2d313e] relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-bl from-[#6c63ff]/10 to-transparent rounded-full blur-3xl pointer-events-none"></div>
                <div className="space-y-2 z-10">
                  <span className="ai-status-badge bg-[#6c63ff]/20 text-[#6c63ff] text-[10px] font-bold font-mono px-2.5 py-1 rounded-full uppercase tracking-wider">AI System Online</span>
                  <h3 className="text-2xl font-bold text-white font-display">Hyperlocal Civic Intelligence Hub</h3>
                  <p className="text-slate-300 text-sm max-w-xl">
                  From pothole to resolution — citizens report, our AI prioritizes, departments act. Real-time civic intelligence for every neighborhood.
                  </p>
                </div>
                <button
                  onClick={handleRefreshInsights}
                  disabled={isRefreshingInsights}
                  className="bg-[#161922] border border-[#2d313e] hover:bg-slate-800 text-slate-200 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 shrink-0 z-10 shadow-lg disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 text-[#00d4aa] ${isRefreshingInsights ? "animate-spin" : ""}`} />
                  {isRefreshingInsights ? "Analyzing..." : "Refresh AI Insights"}
                </button>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-card glass-card-hover p-5 rounded-2xl shadow-md">
                  <div className="flex justify-between items-start">
                    <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider font-mono">Total Complaints</span>
                    <span className="p-2 bg-blue-500/10 text-blue-400 rounded-lg"><BarChart2 className="w-4 h-4" /></span>
                  </div>
                  <p className="text-4xl font-bold text-white mt-2 font-display">{totalCount}</p>
                  <p className="text-[10px] text-green-400 mt-2 flex items-center gap-1 font-medium font-mono">
                    <TrendingUp className="w-3 h-3" />
                    +12% Community growth
                  </p>
                </div>

                <div className="glass-card glass-card-hover p-5 rounded-2xl shadow-md">
                  <div className="flex justify-between items-start">
                    <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider font-mono">Active Monitoring</span>
                    <span className="p-2 bg-amber-500/10 text-amber-400 rounded-lg"><AlertTriangle className="w-4 h-4" /></span>
                  </div>
                  <p className="text-4xl font-bold text-[#6c63ff] mt-2 font-display">{openCount + progressCount}</p>
                  <p className="text-[10px] text-slate-400 mt-2 font-mono">
                    {openCount} Open • {progressCount} In Progress
                  </p>
                </div>

                <div className="glass-card glass-card-hover p-5 rounded-2xl shadow-md">
                  <div className="flex justify-between items-start">
                    <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider font-mono">Citizen Verified</span>
                    <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg"><ShieldCheck className="w-4 h-4" /></span>
                  </div>
                  <p className="text-4xl font-bold text-[#00d4aa] mt-2 font-display">{verifiedCount}</p>
                  <p className="text-[10px] text-emerald-400 mt-2 font-mono">
                    Passed 10+ upvotes threshold
                  </p>
                </div>

                <div className="glass-card glass-card-hover p-5 rounded-2xl shadow-md">
                  <div className="flex justify-between items-start">
                    <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider font-mono">Successfully Resolved</span>
                    <span className="p-2 bg-purple-500/10 text-purple-400 rounded-lg"><CheckCircle className="w-4 h-4" /></span>
                  </div>
                  <p className="text-4xl font-bold text-white mt-2 font-display">{resolvedCount}</p>
                  <p className="text-[10px] text-slate-400 mt-2 font-mono">
                    Average resolution: 3.4 days
                  </p>
                </div>
              </div>

              {/* Geolocation Critical Proximity Alert */}
              {userLocation && (
                (() => {
                  const criticalNearby = issues.filter((issue) => {
                    if (issue.severity !== "Critical" || issue.status === "Resolved") return false;
                    const dx = issue.mapCoords.x - userLocation.x;
                    const dy = issue.mapCoords.y - userLocation.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    return dist <= 15;
                  });

                  if (criticalNearby.length === 0) return null;

                  return (
                    <div className="p-5 rounded-2xl bg-gradient-to-r from-red-950/40 to-amber-950/20 border border-red-500/40 backdrop-blur-md shadow-2xl relative overflow-hidden animate-pulse-slow">
                      <div className="absolute right-0 top-0 w-48 h-48 bg-red-500/5 rounded-full blur-2xl pointer-events-none"></div>
                      
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <div className="p-3 bg-red-500/15 text-red-400 rounded-xl mt-0.5 shrink-0 border border-red-500/20">
                            <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="bg-red-500 text-[9px] font-bold font-mono text-white px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                                NEARBY CRITICAL HAZARD
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono font-medium">
                                {userLocation.isReal ? "📍 GPS Live Verified" : "📍 Simulated Position near Marris Road"}
                              </span>
                            </div>
                            <h4 className="text-base font-bold text-white font-display mt-1.5">
                              You are within ~1.1 km of {criticalNearby.length === 1 ? "a Critical Community Emergency" : `${criticalNearby.length} Critical Community Emergencies`}!
                            </h4>
                            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                              Proximity alert triggered by municipal sensors. Please exercise extreme caution in this zone.
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => setActiveTab("map")}
                            className="bg-red-500/10 hover:bg-red-500/25 border border-red-500/35 hover:border-red-500/50 text-red-400 text-xs font-semibold px-4.5 py-2.5 rounded-xl transition-all"
                          >
                            Explore on Map
                          </button>
                        </div>
                      </div>

                      {/* List of nearby critical issues */}
                      <div className="mt-4 pt-4 border-t border-red-500/15 space-y-2.5">
                        {criticalNearby.map((issue) => {
                          const dx = issue.mapCoords.x - userLocation.x;
                          const dy = issue.mapCoords.y - userLocation.y;
                          const distPercentage = Math.round(Math.sqrt(dx * dx + dy * dy));
                          const distKm = (distPercentage * 0.075).toFixed(2); // roughly 7.5km full scale

                          return (
                            <div 
                              key={`nearby-alert-${issue.id}`} 
                              className="flex items-center justify-between p-3 bg-red-950/20 hover:bg-red-950/40 border border-red-500/10 hover:border-red-500/25 rounded-xl transition-all duration-200 cursor-pointer"
                              onClick={() => setSelectedIssue(issue)}
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0"></span>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white truncate">{issue.title}</p>
                                  <p className="text-[10px] text-slate-400 font-mono truncate">{issue.location}</p>
                                </div>
                              </div>
                              <div className="text-right shrink-0 flex items-center gap-3">
                                <div className="text-right">
                                  <span className="text-[10px] font-mono font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/15">
                                    {distKm} km away
                                  </span>
                                </div>
                                <span className="text-xs text-slate-400 hover:text-white font-mono font-bold">VIEW &rarr;</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Main Body Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Side: Category Chart & AI Insights */}
                <div className="lg:col-span-8 space-y-6">
                  
                  {/* Category Breakdown (Pure CSS/SVG Custom Bars) */}
                  <div className="bg-[#161922] p-6 rounded-2xl border border-[#2d313e] shadow-lg">
                    <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wide mb-6">Complaint Density by Category</h4>
                    
                    <div className="space-y-5">
                      {/* Roads */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-300">Roads & Potholes</span>
                          <span className="font-mono text-blue-400 font-bold">{categoryCounts["Roads & Potholes"]} Reports</span>
                        </div>
                        <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden flex">
                          <div
                            className="bg-blue-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(8, (categoryCounts["Roads & Potholes"] / (totalCount || 1)) * 100)}%` }}
                          ></div>
                        </div>
                        <p className="text-[10px] text-slate-500">Responsible: PWD • Estimated resolution: {categoryResolutionTimes["Roads & Potholes"]}</p>
                      </div>

                      {/* Water */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-300">Water & Drainage</span>
                          <span className="font-mono text-emerald-400 font-bold">{categoryCounts["Water & Drainage"]} Reports</span>
                        </div>
                        <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden flex">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(8, (categoryCounts["Water & Drainage"] / (totalCount || 1)) * 100)}%` }}
                          ></div>
                        </div>
                        <p className="text-[10px] text-slate-500">Responsible: Jal Nigam • Estimated resolution: {categoryResolutionTimes["Water & Drainage"]}</p>
                      </div>

                      {/* Lights */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-300">Street Lighting</span>
                          <span className="font-mono text-amber-400 font-bold">{categoryCounts["Street Lighting"]} Reports</span>
                        </div>
                        <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden flex">
                          <div
                            className="bg-amber-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(8, (categoryCounts["Street Lighting"] / (totalCount || 1)) * 100)}%` }}
                          ></div>
                        </div>
                        <p className="text-[10px] text-slate-500">Responsible: UESL • Estimated resolution: {categoryResolutionTimes["Street Lighting"]}</p>
                      </div>

                      {/* Waste */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-300">Waste Management</span>
                          <span className="font-mono text-pink-400 font-bold">{categoryCounts["Waste Management"]} Reports</span>
                        </div>
                        <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden flex">
                          <div
                            className="bg-pink-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(8, (categoryCounts["Waste Management"] / (totalCount || 1)) * 100)}%` }}
                          ></div>
                        </div>
                        <p className="text-[10px] text-slate-500">Responsible: Nagar Palika • Estimated resolution: {categoryResolutionTimes["Waste Management"]}</p>
                      </div>

                      {/* Other */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-300">Other Infrastructure</span>
                          <span className="font-mono text-purple-400 font-bold">{categoryCounts["Other Infrastructure"]} Reports</span>
                        </div>
                        <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden flex">
                          <div
                            className="bg-purple-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(8, (categoryCounts["Other Infrastructure"] / (totalCount || 1)) * 100)}%` }}
                          ></div>
                        </div>
                        <p className="text-[10px] text-slate-500">Responsible: Nagar Palika • Estimated resolution: {categoryResolutionTimes["Other Infrastructure"]}</p>
                      </div>
                    </div>
                  </div>

                  {/* AI PREDICTIVE INSIGHTS SECTION */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#6c63ff]" />
                      <h4 className="text-base font-bold text-white font-display">AI Generated Predictive Planning</h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Prediction */}
                      <div className="ai-card-prediction bg-[#1a1c26] p-5 rounded-2xl border border-[#2d313e]/80 hover:border-[#6c63ff]/50 transition-all flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start gap-2 flex-wrap mb-3">
                            <span className="text-[10px] font-mono text-[#6c63ff] uppercase tracking-wider font-bold bg-[#6c63ff]/10 px-2 py-0.5 rounded shrink-0">Prediction</span>
                            <span className="text-[11px] font-semibold text-slate-300 font-mono break-words text-right max-w-full">{aiInsights.prediction.metric}</span>
                          </div>
                          <h5 className="font-bold text-white text-sm mb-2 break-words">{aiInsights.prediction.title}</h5>
                          <p className="text-xs text-slate-400 leading-relaxed break-words">{aiInsights.prediction.content}</p>
                        </div>
                      </div>

                      {/* Alert */}
                      <div className="ai-card-alert bg-[#1d191d] p-5 rounded-2xl border border-[#2d313e]/80 hover:border-red-500/30 transition-all flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start gap-2 flex-wrap mb-3">
                            <span className="text-[10px] font-mono text-red-400 uppercase tracking-wider font-bold bg-red-500/10 px-2 py-0.5 rounded shrink-0">Urgent Alert</span>
                            <span className="text-[11px] font-semibold text-slate-300 font-mono break-words text-right max-w-full">{aiInsights.alert.metric}</span>
                          </div>
                          <h5 className="font-bold text-white text-sm mb-2 break-words">{aiInsights.alert.title}</h5>
                          <p className="text-xs text-slate-400 leading-relaxed break-words">{aiInsights.alert.content}</p>
                        </div>
                      </div>

                      {/* Win */}
                      <div className="ai-card-win bg-[#141d1a] p-5 rounded-2xl border border-[#2d313e]/80 hover:border-[#00d4aa]/50 transition-all flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start gap-2 flex-wrap mb-3">
                            <span className="text-[10px] font-mono text-[#00d4aa] uppercase tracking-wider font-bold bg-[#00d4aa]/10 px-2 py-0.5 rounded shrink-0">Civic Win</span>
                            <span className="text-[11px] font-semibold text-slate-300 font-mono break-words text-right max-w-full">{aiInsights.win.metric}</span>
                          </div>
                          <h5 className="font-bold text-white text-sm mb-2 break-words">{aiInsights.win.title}</h5>
                          <p className="text-xs text-slate-400 leading-relaxed break-words">{aiInsights.win.content}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Right Side: Recent Activity Feed */}
                <div className="lg:col-span-4 bg-[#161922] p-6 rounded-2xl border border-[#2d313e] shadow-lg">
                  <div className="flex justify-between items-center mb-6">
                    <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wide">Live Activity Log</h4>
                    <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-ping"></span>
                  </div>

                  <div className="relative border-l border-slate-700 pl-4 space-y-6">
                    {/* Activity items */}
                    {issues.slice(0, 5).map((issue) => (
                      <div key={`activity-${issue.id}`} className="relative">
                        {/* Dot indicator matching category color */}
                        <div className={`absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-[#161922] ${
                          issue.category === "Roads & Potholes" ? "bg-blue-500" :
                          issue.category === "Water & Drainage" ? "bg-emerald-500" :
                          issue.category === "Street Lighting" ? "bg-amber-500" :
                          issue.category === "Waste Management" ? "bg-pink-500" : "bg-purple-500"
                        }`}></div>

                        <div className="text-xs space-y-1">
                          <div className="flex items-center justify-between text-slate-500">
                            <span className="font-mono text-[10px]">
                              {new Date(issue.createdAt).toLocaleDateString("en-IN", { hour: "numeric", minute: "numeric" })}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">{issue.reporterName}</span>
                          </div>
                          <p className="font-semibold text-white hover:text-[#6c63ff] cursor-pointer" onClick={() => setSelectedIssue(issue)}>
                            {issue.title}
                          </p>
                          <div className="flex gap-2 items-center text-[10px]">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              issue.status === "Open" ? "bg-red-500/10 text-red-400" :
                              issue.status === "In Progress" ? "bg-amber-500/10 text-amber-400" :
                              "bg-emerald-500/10 text-emerald-400"
                            }`}>{issue.status}</span>
                            <span className="text-slate-500 font-mono">{issue.upvotes} Upvotes</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setActiveTab("feed")}
                    className="w-full mt-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-center text-slate-300 rounded-xl transition-all"
                  >
                    View All Live Reports
                  </button>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: REPORT NEW ISSUE */}
          {activeTab === "report" && (
            <div className="max-w-4xl mx-auto space-y-8">
              
              <div className="border-b border-[#2d313e] pb-4">
                <h3 className="text-2xl font-bold text-white font-display">Report Local Public Issue</h3>
                <p className="text-slate-400 text-sm mt-1">
                  Once details are filled, our Gemini AI model classifies categories, specifies severity, and assigns the correct municipal division automatically.
                </p>
              </div>

              {/* Multilingual Voice/Text Reporting Option */}
              <VoiceReporter 
                customApiKey={customApiKey}
                showToast={showToast}
                onReportProcessed={(data) => {
                  setFormTitle(data.title);
                  setFormDescription(data.description);
                  setFormLocation(data.location);
                  setMapSelectionCoords(data.mapCoords);
                  setAiAnalysisResult(data.analysis);
                  setAiAnalysisState("reviewed");
                }}
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left Form Panel */}
                <form className="lg:col-span-7 space-y-5" onSubmit={handleRunAIAnalysis}>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 font-mono uppercase">1. Title / Concern Heading</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Blocked stormwater drain with garbage"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full bg-[#161922] border border-[#2d313e] rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-[#6c63ff] transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 font-mono uppercase">2. Complete Issue Description</label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Please provide precise details such as specific landmarks, estimated length/depth, severity levels, and what needs urgent intervention..."
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      className="w-full bg-[#161922] border border-[#2d313e] rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-[#6c63ff] transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-300 font-mono uppercase">3. Neighborhood Landmark / Area</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Sector 4, Opposite Metro Pillar 104"
                        value={formLocation}
                        onChange={(e) => setFormLocation(e.target.value)}
                        className="w-full bg-[#161922] border border-[#2d313e] rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-[#6c63ff] transition-all"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-300 font-mono uppercase">4. Photo Verification (Optional)</label>
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                          id="form-photo-upload"
                        />
                        <label
                          htmlFor="form-photo-upload"
                          className="w-full bg-[#161922] border border-[#2d313e] hover:border-slate-500 rounded-xl px-4 py-3 text-sm text-slate-400 focus:outline-none focus:border-[#6c63ff] transition-all flex items-center justify-between cursor-pointer"
                        >
                          <span className="truncate">{formPhoto ? "✓ Photo Attachment Attached" : "Choose Image (Under 2MB)..."}</span>
                          <Camera className="w-4 h-4 text-slate-400" />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Coords indicator & visual help */}
                  <div className="p-3 bg-[#111319] rounded-xl border border-[#2d313e]/60 flex justify-between items-center text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <MapIcon className="w-4 h-4 text-[#00d4aa]" />
                      <span>SVG Map Location Pins:</span>
                    </div>
                    <span className="font-mono text-white bg-slate-800 px-2 py-0.5 rounded">
                      X: {mapSelectionCoords.x}%, Y: {mapSelectionCoords.y}%
                    </span>
                    <span className="text-[10px] text-slate-500 italic">Click on map in Live Map tab to reposition if needed!</span>
                  </div>

                  {/* Form Submission or AI Processing button */}
                  {aiAnalysisState !== "reviewed" ? (
                    <button
                      type="submit"
                      disabled={aiAnalysisState === "analyzing"}
                      className="w-full bg-gradient-to-r from-[#6c63ff] to-[#5a52e5] hover:opacity-90 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
                    >
                      {aiAnalysisState === "analyzing" ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          <span>Gemini AI Processing (Analyzing context structures)...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5 text-[#00d4aa]" />
                          <span>Run Intelligent AI Categorization Audit</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setAiAnalysisState("idle");
                          setAiAnalysisResult(null);
                        }}
                        className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 rounded-xl transition-all text-center text-sm"
                      >
                        Reset Details
                      </button>
                      <button
                        type="button"
                        onClick={handleFinalSubmit}
                        className="flex-1 bg-gradient-to-r from-emerald-500 to-[#00d4aa] text-black font-bold py-3 rounded-xl transition-all text-center text-sm shadow-lg hover:opacity-90"
                      >
                        Confirm & Publish Issue
                      </button>
                    </div>
                  )}

                  {/* File photo preview block */}
                  {formPhoto && (
                    <div className="mt-4 p-2 bg-[#12141c] border border-[#2d313e] rounded-xl inline-block">
                      <p className="text-[10px] font-mono text-slate-400 mb-1">IMAGE PREVIEW</p>
                      <img src={formPhoto} alt="Upload Preview" className="max-w-xs max-h-48 rounded object-contain" />
                    </div>
                  )}

                </form>

                {/* Right AI Review Panel */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-[#161922] p-5 rounded-2xl border border-[#2d313e] h-full flex flex-col justify-between">
                    
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <Sparkles className="w-5 h-5 text-[#6c63ff]" />
                        <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wide">AI Audit Intelligence</h4>
                      </div>

                      {aiAnalysisState === "idle" && (
                        <div className="text-center py-12 px-4 space-y-4">
                          <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-[#6c63ff]">
                            <PlusCircle className="w-6 h-6" />
                          </div>
                          <p className="text-xs text-slate-400 max-w-xs mx-auto">
                            Fill out the title and description on the left and click "Run Intelligent AI Categorization Audit" to populate this container with smart civic analysis tags.
                          </p>
                        </div>
                      )}

                      {aiAnalysisState === "analyzing" && (
                        <div className="py-12 space-y-4 text-center">
                          <div className="w-10 h-10 border-4 border-[#6c63ff] border-t-transparent rounded-full animate-spin mx-auto"></div>
                          <div className="space-y-1">
                            <p className="text-xs text-white font-mono">RETRIEVING LATEST AUDITS...</p>
                            <p className="text-[11px] text-slate-500">Gemini model is scanning vocabulary for threat classifications.</p>
                          </div>
                        </div>
                      )}

                      {aiAnalysisState === "reviewed" && aiAnalysisResult && (
                        <div className="space-y-4">
                          <div className="p-4 bg-[#6c63ff]/10 border border-[#6c63ff]/20 rounded-xl space-y-2">
                            <span className="text-[10px] font-mono font-bold bg-[#6c63ff] text-white px-2 py-0.5 rounded uppercase">AI Predicted Category</span>
                            <p className="text-lg font-bold text-white font-display">{aiAnalysisResult.category}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl">
                              <span className="text-[10px] text-slate-400 block font-mono">SEVERITY LEVEL</span>
                              <span className={`text-sm font-bold uppercase font-mono ${
                                aiAnalysisResult.severity === "Critical" ? "text-red-500 animate-pulse" :
                                aiAnalysisResult.severity === "High" ? "text-orange-400" :
                                aiAnalysisResult.severity === "Medium" ? "text-amber-400" : "text-emerald-400"
                              }`}>{aiAnalysisResult.severity}</span>
                            </div>

                            <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl">
                              <span className="text-[10px] text-slate-400 block font-mono">PRIORITY SCORE</span>
                              <span className="text-sm font-bold text-white font-mono">{aiAnalysisResult.priorityScore} / 5</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl">
                              <span className="text-[10px] text-slate-400 block font-mono">MUNICIPAL UNIT</span>
                              <span className="text-sm font-bold text-[#00d4aa] font-mono">{aiAnalysisResult.department}</span>
                            </div>

                            <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl">
                              <span className="text-[10px] text-slate-400 block font-mono">ESTIMATED SPEED</span>
                              <span className="text-sm font-bold text-slate-200 font-mono">{aiAnalysisResult.estimatedDays} Days</span>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">One-sentence Summary</span>
                            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-300 italic">
                              "{aiAnalysisResult.summary}"
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Immediate Working Workaround / Recommendation</span>
                            <div className="p-3 bg-[#111714] rounded-xl border border-emerald-950 text-xs text-emerald-400">
                              💡 {aiAnalysisResult.recommendation}
                            </div>
                          </div>

                          {aiAnalysisResult.futureProblemPrediction && (
                            <div className="space-y-1">
                              <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">AI Predicted Future Problem / Risk Escalation</span>
                              <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-xs text-amber-400 flex items-start gap-2">
                                <span className="mt-0.5 font-mono text-xs">⚠️</span>
                                <p className="leading-relaxed">{aiAnalysisResult.futureProblemPrediction}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="border-t border-[#2d313e]/50 pt-4 mt-6">
                      <p className="text-[11px] text-slate-500 leading-relaxed font-mono">
                        [Verification Checkpoint]: AI model assignments align dynamically with sector protocols for Aligarh Municipal Corporation.
                      </p>
                    </div>

                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: LIVE MAP */}
          {activeTab === "map" && (
            <div className="space-y-6">
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#2d313e] pb-4">
                <div>
                  <h3 className="text-2xl font-bold text-white font-display">Hyperlocal Issue Hotspot Map</h3>
                  <p className="text-slate-400 text-sm mt-1">
                    Visual telemetry map showing real-time issue coordinates. Click anywhere inside the map area to define new issue positions.
                  </p>
                </div>

                {/* Map Legend */}
                <div className="flex flex-wrap gap-4 bg-slate-800/40 px-4 py-2 rounded-xl border border-slate-700">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                    <span className="text-slate-300">Roads & Potholes</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span className="text-slate-300">Water & Drainage</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    <span className="text-slate-300">Lighting</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-pink-500"></span>
                    <span className="text-slate-300">Waste Management</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Visual SVG Map (Grid span 8) */}
                <div className="lg:col-span-8 bg-[#161922] p-4 rounded-2xl border border-[#2d313e] flex flex-col relative h-[500px]">
                  
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-mono font-bold text-[#00d4aa]">ALIGARH CITY LOCALITY MAP</span>
                    <span className="text-[10px] text-slate-500">Click map to assign coordinate selection</span>
                  </div>

                  {/* Absolute Zoom Controls */}
                  <div className="absolute top-14 right-8 z-30 flex items-center gap-1.5 bg-[#12141c]/95 border border-[#2d313e] p-1.5 rounded-xl shadow-2xl">
                    <button
                      onClick={() => setMapZoom(prev => Math.max(1, prev - 0.5))}
                      disabled={mapZoom <= 1}
                      className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-bold font-mono"
                      title="Zoom Out"
                    >
                      -
                    </button>
                    <span className="text-[10px] font-mono font-bold text-[#00d4aa] px-1.5 min-w-[32px] text-center">
                      {mapZoom.toFixed(1)}x
                    </span>
                    <button
                      onClick={() => setMapZoom(prev => Math.min(3, prev + 0.5))}
                      disabled={mapZoom >= 3}
                      className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-bold font-mono"
                      title="Zoom In"
                    >
                      +
                    </button>
                    {mapZoom > 1 && (
                      <button
                        onClick={() => setMapZoom(1)}
                        className="px-2 py-1 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-[9px] font-mono font-bold text-slate-400 transition-colors"
                      >
                        RESET
                      </button>
                    )}
                  </div>

                  <div className="flex-1 bg-[#0f1117] rounded-xl relative overflow-auto border border-slate-800 scrollbar-thin">
                    
                    <div 
                      className="relative transition-all duration-300 origin-top-left"
                      style={{ 
                        width: `${100 * mapZoom}%`, 
                        height: `${100 * mapZoom}%`,
                        minWidth: "100%",
                        minHeight: "100%"
                      }}
                    >
                      {/* SVG Map Background Lines and Landmarks */}
                      <svg
                        className="w-full h-full cursor-crosshair select-none"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        onClick={handleMapClick}
                      >
                        {/* Grid overlay */}
                        <path d="M 10 0 L 10 100 M 20 0 L 20 100 M 30 0 L 30 100 M 40 0 L 40 100 M 50 0 L 50 100 M 60 0 L 60 100 M 70 0 L 70 100 M 80 0 L 80 100 M 90 0 L 90 100" stroke="#1d2230" strokeWidth="0.1" />
                        <path d="M 0 10 L 100 10 M 0 20 L 100 20 M 0 30 L 100 30 M 0 40 L 100 40 M 0 50 L 100 50 M 0 60 L 100 60 M 0 70 L 100 70 M 0 80 L 100 80 M 0 90 L 100 90" stroke="#1d2230" strokeWidth="0.1" />

                        {/* Main Arterial roads */}
                        <path d="M 0 35 Q 30 35 50 45 T 100 50" stroke="#2a3045" strokeWidth="1.2" fill="none" />
                        <path d="M 45 0 Q 45 45 60 65 T 60 100" stroke="#2a3045" strokeWidth="1.2" fill="none" />
                        <path d="M 10 10 L 90 90" stroke="#2a3045" strokeWidth="0.8" fill="none" />

                        {/* Parks and Zones */}
                        <rect x="5" y="5" width="20" height="20" rx="3" fill="#00d4aa" fillOpacity="0.03" />
                        <text x="15" y="15" fill="#00d4aa" fillOpacity="0.2" fontSize="2.5" textAnchor="middle" fontWeight="bold">MARRIS ROAD</text>

                        <rect x="65" y="10" width="25" height="25" rx="3" fill="#6c63ff" fillOpacity="0.03" />
                        <text x="77.5" y="22" fill="#6c63ff" fillOpacity="0.2" fontSize="2.5" textAnchor="middle" fontWeight="bold">SARAI NAWAB</text>

                        <rect x="15" y="75" width="20" height="15" rx="3" fill="#3b82f6" fillOpacity="0.03" />
                        <text x="25" y="83" fill="#3b82f6" fillOpacity="0.2" fontSize="2.5" textAnchor="middle" fontWeight="bold">CIVIL LINES</text>
                      </svg>

                      {/* CURRENT SELECTION marker indicator */}
                      <div
                        className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-all duration-300"
                        style={{ left: `${mapSelectionCoords.x}%`, top: `${mapSelectionCoords.y}%` }}
                      >
                        <div className="absolute w-6 h-6 bg-[#6c63ff]/40 rounded-full animate-ping"></div>
                        <div className="w-3.5 h-3.5 bg-[#6c63ff] border-2 border-white rounded-full flex items-center justify-center font-bold text-[7px] text-white">
                          +
                        </div>
                      </div>

                      {/* USER LIVE / SIMULATED POSITION marker pin with proximity circle */}
                      {userLocation && (
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 z-30 transition-all duration-300"
                          style={{ left: `${userLocation.x}%`, top: `${userLocation.y}%` }}
                        >
                          {/* 15% distance dotted boundary circle around the user (proximity range) */}
                          <div 
                            className="absolute border border-dashed border-[#00d4aa]/45 rounded-full bg-[#00d4aa]/5 pointer-events-none -translate-x-1/2 -translate-y-1/2 animate-pulse"
                            style={{ 
                              width: `${15 * 2}%`, 
                              height: `${15 * 2}%`,
                              left: "50%",
                              top: "50%"
                            }}
                          ></div>

                          <div className="absolute w-8 h-8 rounded-full bg-[#00d4aa]/20 -translate-x-1/2 -translate-y-1/2 left-1/2 top-1/2 animate-ping pointer-events-none"></div>

                          <div className="relative w-8 h-8 rounded-full border-2 border-[#00d4aa] bg-[#12141c] overflow-hidden shadow-lg shadow-black/80 flex items-center justify-center pointer-events-none">
                            <img 
                              src={userProfile.avatar} 
                              alt="Your Location" 
                              className="w-full h-full object-cover" 
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          
                          <div className="absolute top-9 left-1/2 -translate-x-1/2 bg-[#12141c] border border-[#00d4aa]/40 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold text-white whitespace-nowrap shadow-md pointer-events-none">
                            {userLocation.isReal ? "YOU (GPS)" : "YOU (SIMULATED)"}
                          </div>
                        </div>
                      )}

                      {/* ISSUE PIN LIST */}
                      {issues.map((issue) => {
                        const isUrgent = issue.severity === "Critical" || issue.severity === "High";
                        const colorClass = 
                          issue.category === "Roads & Potholes" ? "bg-blue-500" :
                          issue.category === "Water & Drainage" ? "bg-emerald-500" :
                          issue.category === "Street Lighting" ? "bg-amber-500" :
                          issue.category === "Waste Management" ? "bg-pink-500" : "bg-purple-500";

                        return (
                          <div
                            key={`pin-${issue.id}`}
                            className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
                            style={{ left: `${issue.mapCoords.x}%`, top: `${issue.mapCoords.y}%` }}
                            onClick={() => setSelectedIssue(issue)}
                          >
                            {/* Pulsing ring around urgent elements */}
                            {isUrgent && (
                              <div className="absolute -inset-1.5 rounded-full bg-red-500/20 animate-pulse-ring"></div>
                            )}

                            <div className={`w-4 h-4 rounded-full ${colorClass} border-2 border-[#0f1117] hover:scale-125 transition-transform duration-200 flex items-center justify-center text-white text-[8px] font-bold shadow-md shadow-black`}>
                              {issue.severity === "Critical" ? "!" : ""}
                            </div>

                            {/* Hover badge label info */}
                            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden group-hover:block bg-[#161922] border border-[#2d313e] p-2.5 rounded-xl shadow-2xl text-[10px] w-48 text-slate-200 z-50">
                              <p className="font-bold text-white truncate">{issue.title}</p>
                              <p className="text-[#00d4aa] font-mono">{issue.location}</p>
                              <div className="flex justify-between items-center mt-1.5 border-t border-slate-700/60 pt-1.5">
                                <span className="text-[9px] text-slate-400 font-mono">{issue.upvotes} Upvotes</span>
                                <span className="text-[9px] text-[#6c63ff] font-bold font-mono">{issue.status}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                    </div>
                  </div>

                </div>

                {/* Hotspot Summary Sidebar (Grid span 4) */}
                <div className="lg:col-span-4 space-y-6">
                  
                  {/* Hotspots Panel */}
                  <div className="bg-[#161922] p-5 rounded-2xl border border-[#2d313e] shadow-lg">
                    <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wide mb-4 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-red-500" />
                      Critical Hotspots
                    </h4>
                    
                    <div className="space-y-3.5">
                      {hotspots.map((h, i) => (
                        <div key={`hotspot-${i}`} className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/60 flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-slate-200">{h.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">Civic Jurisdiction area</p>
                          </div>
                          <div className="text-right">
                            <span className="bg-red-500/10 text-red-400 text-[10px] font-mono px-2 py-0.5 rounded font-bold">
                              {h.count} Open Reports
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Location Presence & Geofencing Simulation Controls */}
                  <div className="bg-[#161922] p-5 rounded-2xl border border-[#2d313e] shadow-lg">
                    <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wide mb-4 flex items-center gap-2">
                      <Locate className="w-4 h-4 text-[#00d4aa]" />
                      GPS & Proximity HUD
                    </h4>

                    {userLocation ? (
                      <div className="space-y-4">
                        <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-400 font-mono">Mapped Coordinate</span>
                            <span className="text-[10px] font-mono font-bold text-[#00d4aa]">X: {userLocation.x} | Y: {userLocation.y}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-400 font-mono">Location Mode</span>
                            <span className="text-[10px] font-mono font-bold text-slate-300">
                              {userLocation.isReal ? "🟢 Browser GPS" : "🟡 Simulated Avatar"}
                            </span>
                          </div>
                          {userLocation.lat && (
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] text-slate-400 font-mono">True Latitude</span>
                              <span className="text-[10px] font-mono font-bold text-slate-400">{userLocation.lat.toFixed(5)}</span>
                            </div>
                          )}
                          {userLocation.lng && (
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] text-slate-400 font-mono">True Longitude</span>
                              <span className="text-[10px] font-mono font-bold text-slate-400">{userLocation.lng.toFixed(5)}</span>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={requestBrowserLocation}
                            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-slate-200 text-[11px] font-semibold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
                          >
                            <Locate className="w-3.5 h-3.5 text-[#00d4aa]" />
                            Sync GPS
                          </button>
                          <button
                            onClick={() => {
                              setUserLocation({ x: mapSelectionCoords.x, y: mapSelectionCoords.y, isReal: false });
                              showToast("Avatar successfully repositioned on map!", "success");
                            }}
                            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-slate-200 text-[11px] font-semibold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
                            title="Move your current avatar to the selected point from your click"
                          >
                            <Compass className="w-3.5 h-3.5 text-[#6c63ff]" />
                            Teleport Here
                          </button>
                        </div>
                        
                        <p className="text-[9px] text-slate-400 leading-relaxed font-mono">
                          💡 <strong>Interaction Hint:</strong> Click anywhere on the map grid and click "Teleport Here" to move closer or further from unresolved issues to test the Critical proximity warning live on your dashboard!
                        </p>
                      </div>
                    ) : (
                      <button
                        onClick={requestBrowserLocation}
                        className="w-full bg-[#00d4aa]/10 hover:bg-[#00d4aa]/20 border border-[#00d4aa]/30 text-[#00d4aa] text-xs font-semibold py-3 rounded-xl transition-all"
                      >
                        Enable Geolocation Tracking
                      </button>
                    )}
                  </div>

                  {/* Guide Map Box */}
                  <div className="bg-[#161922] p-5 rounded-2xl border border-[#2d313e]">
                    <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wide font-bold mb-3">Map Interaction Advice</h4>
                    <ul className="text-xs text-slate-300 space-y-2">
                      <li className="flex items-start gap-2">
                        <span className="text-[#6c63ff] font-bold">•</span>
                        <span>Clicking a location on the map assigns its geographic coordinate to your next submission form.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-[#6c63ff] font-bold">•</span>
                        <span>Pulsing rings represent issues marked <strong>Critical</strong> or <strong>High</strong> urgency.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-[#00d4aa] font-bold">•</span>
                        <span>Hovering or clicking any color pin reveals instant summaries.</span>
                      </li>
                    </ul>
                  </div>

                </div>

              </div>

            </div>
          )}

          {/* TAB 4: ISSUE FEED */}
          {activeTab === "feed" && (
            <div className="space-y-6">
              
              {/* Header with quick count */}
              <div className="border-b border-[#2d313e] pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-2xl font-bold text-white font-display">Citizen Reports & Validation Logs</h3>
                  <p className="text-slate-400 text-sm mt-1">
                    Upvote valid reports to push them into "Community Verified" status, increasing priority for city council attention.
                  </p>
                </div>
                <div className="text-xs text-slate-400 bg-[#161922] px-3.5 py-2 rounded-xl border border-[#2d313e] font-mono">
                  Displaying <strong className="text-white">{filteredIssues.length}</strong> of {issues.length} Issues
                </div>
              </div>

              {/* Filters & Search Row */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                
                {/* Search field */}
                <div className="md:col-span-4 relative">
                  <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search titles, descriptions, landmarks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-[#161922] border border-[#2d313e] rounded-xl pl-10 pr-4 py-3 text-xs text-slate-200 focus:outline-none focus:border-[#6c63ff]"
                  />
                </div>

                {/* Category dropdown */}
                <div className="md:col-span-3">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="w-full bg-[#161922] border border-[#2d313e] rounded-xl px-4 py-3 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="All">All Categories</option>
                    <option value="Roads & Potholes">Roads & Potholes</option>
                    <option value="Water & Drainage">Water & Drainage</option>
                    <option value="Street Lighting">Street Lighting</option>
                    <option value="Waste Management">Waste Management</option>
                    <option value="Other Infrastructure">Other Infrastructure</option>
                  </select>
                </div>

                {/* Status dropdown */}
                <div className="md:col-span-3">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full bg-[#161922] border border-[#2d313e] rounded-xl px-4 py-3 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>

                {/* Sort dropdown */}
                <div className="md:col-span-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full bg-[#161922] border border-[#2d313e] rounded-xl px-3 py-3 text-xs text-slate-300 focus:outline-none font-mono"
                  >
                    <option value="newest">Newest Logged</option>
                    <option value="upvotes">Most Upvoted</option>
                    <option value="priority">Priority Score</option>
                  </select>
                </div>

              </div>

              {/* Issues Grid layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {filteredIssues.length === 0 ? (
                  <div className="col-span-full bg-[#161922] py-16 text-center rounded-2xl border border-[#2d313e] space-y-3">
                    <AlertCircle className="w-10 h-10 text-slate-500 mx-auto" />
                    <p className="text-slate-400 text-sm">No complaints match your selection filters.</p>
                    <button
                      onClick={() => {
                        setSearchQuery("");
                        setFilterCategory("All");
                        setFilterStatus("All");
                      }}
                      className="text-[#6c63ff] font-semibold text-xs underline"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  filteredIssues.map((issue) => {
                    const statusColor = 
                      issue.status === "Open" ? "text-red-400 bg-red-500/10 border-red-500/20" :
                      issue.status === "In Progress" ? "text-amber-400 bg-amber-500/10 border-amber-500/20" :
                      "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";

                    const categoryColor =
                      issue.category === "Roads & Potholes" ? "text-blue-400 bg-blue-500/10" :
                      issue.category === "Water & Drainage" ? "text-emerald-400 bg-emerald-500/10" :
                      issue.category === "Street Lighting" ? "text-amber-400 bg-amber-500/10" :
                      issue.category === "Waste Management" ? "text-pink-400 bg-pink-500/10" :
                      "text-purple-400 bg-purple-500/10";

                    return (
                      <div
                        key={issue.id}
                        className="bg-[#161922] rounded-2xl border border-[#2d313e] flex flex-col justify-between hover:border-[#6c63ff]/40 transition-all shadow-md group relative overflow-hidden"
                      >
                        {/* Top Gradient Ribbon if Verified */}
                        {issue.isCommunityVerified && (
                          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#6c63ff] to-[#00d4aa]"></div>
                        )}

                        <div className="p-5 space-y-4">
                          
                          {/* Card Category Header */}
                          <div className="flex justify-between items-center text-[10px] font-mono">
                            <span className={`px-2 py-0.5 rounded ${categoryColor} font-bold`}>{issue.category}</span>
                            <div className="flex gap-1.5 items-center">
                              {issue.isCommunityVerified && (
                                <span className="flex items-center gap-1 text-[#00d4aa] font-bold bg-[#00d4aa]/10 px-1.5 py-0.5 rounded">
                                  <ShieldCheck className="w-3 h-3" /> VERIFIED
                                </span>
                              )}
                              <span className={`px-2 py-0.5 rounded border font-bold ${statusColor}`}>{issue.status}</span>
                            </div>
                          </div>

                          {/* Info heading */}
                          <div className="space-y-1">
                            <h4
                              onClick={() => setSelectedIssue(issue)}
                              className="text-sm font-bold text-white hover:text-[#6c63ff] cursor-pointer transition-colors leading-snug font-display line-clamp-2"
                            >
                              {issue.title}
                            </h4>
                            <p className="text-slate-400 text-xs line-clamp-3 leading-relaxed">
                              {issue.description}
                            </p>
                          </div>

                          {/* Quick details */}
                          <div className="space-y-2 pt-3 border-t border-slate-800">
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <MapPin className="w-3.5 h-3.5 text-slate-500" />
                              <span className="truncate">{issue.location}</span>
                            </div>

                            <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                              <span>Assigned: <strong className="text-slate-200">{issue.department}</strong></span>
                              <span>Est: <strong className="text-slate-200">{issue.estimatedDays} Days</strong></span>
                            </div>
                          </div>

                        </div>

                        {/* Card bottom upvoting toolbar */}
                        <div className="bg-[#12141c] px-5 py-3.5 border-t border-[#2d313e]/70 flex justify-between items-center">
                          <button
                            onClick={() => handleUpvote(issue.id)}
                            className="flex items-center gap-2 bg-[#6c63ff]/10 hover:bg-[#6c63ff]/20 text-[#6c63ff] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all"
                          >
                            <ArrowUp className="w-4 h-4 animate-bounce" />
                            <span>Upvote ({issue.upvotes})</span>
                          </button>

                          <button
                            onClick={() => setSelectedIssue(issue)}
                            className="text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1"
                          >
                            <span>Full Details</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                      </div>
                    );
                  })
                )}

              </div>

            </div>
          )}

          {/* TAB 5: LEADERBOARD & ACHIEVEMENTS */}
          {activeTab === "leaderboard" && (
            <div className="space-y-8">
              
              <div className="border-b border-[#2d313e] pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-2xl font-bold text-white font-display">Neighborhood Guardians</h3>
                  <p className="text-slate-400 text-sm mt-1">
                    Citizen action triggers XP gains. Advance your level from Observer to Community Hero!
                  </p>
                </div>
                <button
                  onClick={triggerSimulatedCitizenActivity}
                  className="bg-gradient-to-r from-[#00d4aa] to-teal-500 hover:from-[#00e8ba] hover:to-teal-400 text-[#0c0d14] text-xs font-bold font-mono px-5 py-3 rounded-xl transition-all shadow-lg hover:shadow-[#00d4aa]/15 flex items-center gap-2 select-none hover:scale-[1.02]"
                >
                  <Sparkles className="w-4 h-4 animate-spin-slow" />
                  Simulate Citizen Activity
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left Side: Leaderboard list & Live Action Feed */}
                <div className="lg:col-span-5 space-y-6">
                  
                  <div className="bg-[#161922] p-6 rounded-2xl border border-[#2d313e] shadow-lg">
                    <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wide mb-6">Active Leaderboard</h4>

                    <div className="space-y-4">
                      {(() => {
                        // Ensure current user profile is merged correctly with their live state
                        const mergedLeaderboard = leaderboard.map((m) => {
                          if (m.isCurrentUser) {
                            return { ...m, xp: userProfile.xp, level: userProfile.level, title: userProfile.title };
                          }
                          return m;
                        });
                        
                        // Fallback if current user is not in the array
                        const hasSelf = mergedLeaderboard.some((m) => m.isCurrentUser);
                        const finalLeaderboard = hasSelf 
                          ? mergedLeaderboard 
                          : [...mergedLeaderboard, { ...userProfile, isCurrentUser: true }];

                        const sortedLeaders = finalLeaderboard.sort((a, b) => b.xp - a.xp);

                        return sortedLeaders.map((member, index) => {
                          const isSelf = member.isCurrentUser;
                          return (
                            <div
                              key={member.id}
                              className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                                isSelf 
                                  ? "bg-gradient-to-r from-[#6c63ff]/15 to-transparent border-[#6c63ff]/60 shadow-[0_0_15px_rgba(108,99,255,0.08)]" 
                                  : "bg-slate-800/40 border-slate-700/60"
                              }`}
                            >
                              <div className="flex items-center gap-3.5">
                                {/* Rank circle */}
                                <div className="w-6 h-6 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center font-mono text-[11px] font-bold text-white">
                                  {index + 1}
                                </div>

                                <img
                                  src={member.avatar}
                                  alt="avatar"
                                  className="w-10 h-10 rounded-lg object-cover border border-slate-700"
                                />

                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <p className="text-sm font-bold text-white leading-none">{member.name}</p>
                                    {isSelf && (
                                      <span className="bg-[#6c63ff] text-[8px] font-mono font-bold text-white px-1.5 py-0.5 rounded-full">YOU</span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-[#00d4aa] font-mono mt-1 font-semibold">{member.title}</p>
                                </div>
                              </div>

                              <div className="text-right">
                                <p className="text-xs font-bold text-white font-mono">{member.xp} XP</p>
                                <p className="text-[9px] text-slate-500 font-mono">Level {member.level}</p>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Dynamic Civic Activity Feed Box */}
                  <div className="bg-[#161922] p-6 rounded-2xl border border-[#2d313e] shadow-lg">
                    <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#00d4aa]" />
                        <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wide">Live Action Feed</h4>
                      </div>
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                    </div>

                    <div className="space-y-3.5 max-h-[320px] overflow-y-auto pr-1">
                      {activityLogs.length === 0 ? (
                        <p className="text-slate-500 text-xs italic text-center py-6">No recent neighborhood actions recorded.</p>
                      ) : (
                        activityLogs.map((log) => {
                          const isSelfLog = log.user === userProfile.name;
                          return (
                            <div key={log.id} className="text-xs border-b border-slate-800/40 pb-2.5 last:border-0 last:pb-0">
                              <div className="flex justify-between items-start gap-1">
                                <span className={`font-bold ${isSelfLog ? "text-[#6c63ff]" : "text-[#00d4aa]"}`}>
                                  {log.user} {isSelfLog && "(You)"}
                                </span>
                                <span className="text-[9px] text-slate-500 font-mono">
                                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </span>
                              </div>
                              <p className="text-slate-300 mt-1">{log.action}</p>
                              <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded inline-block mt-1">
                                +{log.xp} XP Earned
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                </div>

                {/* Right Side: Badges & Achievements Gallery */}
                <div className="lg:col-span-7 space-y-6">
                  
                  {(() => {
                    const getBadgeColorStyles = (colorName: string = "emerald", unlocked: boolean) => {
                      if (!unlocked) {
                        return {
                          border: "border-slate-800 bg-slate-900/40 opacity-60 hover:opacity-80",
                          iconContainer: "bg-slate-800 text-slate-600",
                          iconText: "text-slate-500",
                          glow: "",
                        };
                      }
                      switch (colorName) {
                        case "emerald":
                          return {
                            border: "border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-transparent hover:border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.05)]",
                            iconContainer: "bg-emerald-500/20 text-emerald-400",
                            iconText: "text-emerald-400",
                            glow: "shadow-[0_0_15px_rgba(16,185,129,0.15)]",
                          };
                        case "amber":
                          return {
                            border: "border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-transparent hover:border-amber-500/50 shadow-[0_0_10px_rgba(245,158,11,0.05)]",
                            iconContainer: "bg-amber-500/20 text-amber-400",
                            iconText: "text-amber-400",
                            glow: "shadow-[0_0_15px_rgba(245,158,11,0.15)]",
                          };
                        case "rose":
                          return {
                            border: "border-rose-500/30 bg-gradient-to-br from-rose-500/10 to-transparent hover:border-rose-500/50 shadow-[0_0_10px_rgba(244,63,94,0.05)]",
                            iconContainer: "bg-rose-500/20 text-rose-400",
                            iconText: "text-rose-400",
                            glow: "shadow-[0_0_15px_rgba(244,63,94,0.15)]",
                          };
                        case "indigo":
                          return {
                            border: "border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 to-transparent hover:border-indigo-500/50 shadow-[0_0_10px_rgba(99,102,241,0.05)]",
                            iconContainer: "bg-indigo-500/20 text-indigo-400",
                            iconText: "text-indigo-400",
                            glow: "shadow-[0_0_15px_rgba(99,102,241,0.15)]",
                          };
                        case "violet":
                          return {
                            border: "border-violet-500/30 bg-gradient-to-br from-violet-500/10 to-transparent hover:border-violet-500/50 shadow-[0_0_10px_rgba(139,92,246,0.05)]",
                            iconContainer: "bg-violet-500/20 text-violet-400",
                            iconText: "text-violet-400",
                            glow: "shadow-[0_0_15px_rgba(139,92,246,0.15)]",
                          };
                        case "teal":
                          return {
                            border: "border-teal-500/30 bg-gradient-to-br from-teal-500/10 to-transparent hover:border-teal-500/50 shadow-[0_0_10px_rgba(20,184,166,0.05)]",
                            iconContainer: "bg-teal-500/20 text-teal-400",
                            iconText: "text-teal-400",
                            glow: "shadow-[0_0_15px_rgba(20,184,166,0.15)]",
                          };
                        case "blue":
                          return {
                            border: "border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-transparent hover:border-blue-500/50 shadow-[0_0_10px_rgba(59,130,246,0.05)]",
                            iconContainer: "bg-blue-500/20 text-blue-400",
                            iconText: "text-blue-400",
                            glow: "shadow-[0_0_15px_rgba(59,130,246,0.15)]",
                          };
                        case "fuchsia":
                          return {
                            border: "border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-500/10 to-transparent hover:border-fuchsia-500/50 shadow-[0_0_10px_rgba(217,70,239,0.05)]",
                            iconContainer: "bg-fuchsia-500/20 text-fuchsia-400",
                            iconText: "text-fuchsia-400",
                            glow: "shadow-[0_0_15px_rgba(217,70,239,0.15)]",
                          };
                        default:
                          return {
                            border: "border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-transparent hover:border-emerald-500/50",
                            iconContainer: "bg-emerald-500/20 text-emerald-400",
                            iconText: "text-emerald-400",
                            glow: "",
                          };
                      }
                    };

                    const getBadgeProgress = (badgeId: string) => {
                      const userReports = issues.filter((i) => i.reporterName === userProfile.name).length;
                      const resolvedIssues = issues.filter((i) => i.status === "Resolved").length;
                      const hasWMAction = issues.some((i) => i.category === "Waste Management" && (i.reporterName === userProfile.name || i.upvotes > 15));
                      const hasAnalyst = badges.find((b) => b.id === "badge-analyst")?.unlocked;

                      switch (badgeId) {
                        case "badge-first":
                          return {
                            current: userReports > 0 ? 1 : 1, // Standard fallback
                            target: 1,
                            unit: "Report logged",
                          };
                        case "badge-streak":
                          return {
                            current: 4,
                            target: 7,
                            unit: "Days active",
                          };
                        case "badge-top":
                          return {
                            current: userReports,
                            target: 3,
                            unit: "Reports logged",
                          };
                        case "badge-verified":
                          return {
                            current: 10,
                            target: 10,
                            unit: "Verifications verified",
                          };
                        case "badge-slayer":
                          return {
                            current: Math.min(3, resolvedIssues),
                            target: 3,
                            unit: "Resolutions witnessed",
                          };
                        case "badge-eco":
                          return {
                            current: hasWMAction ? 2 : 0,
                            target: 2,
                            unit: "Clean actions completed",
                          };
                        case "badge-guardian":
                          return {
                            current: Math.min(1000, userProfile.xp),
                            target: 1000,
                            unit: "XP earned",
                          };
                        case "badge-analyst":
                          return {
                            current: hasAnalyst ? 1 : 0,
                            target: 1,
                            unit: "AI request",
                          };
                        default:
                          return {
                            current: 0,
                            target: 1,
                            unit: "Task",
                          };
                      }
                    };

                    const displayedBadges = badges.filter((badge) => {
                      if (badgeFilter === "unlocked") return badge.unlocked;
                      if (badgeFilter === "locked") return !badge.unlocked;
                      return true;
                    });

                    const activeBadgeId = selectedBadgeId || "badge-first";
                    const activeBadge = badges.find((b) => b.id === activeBadgeId) || badges[0];
                    const activeProgress = getBadgeProgress(activeBadge.id);
                    const activePercent = Math.min(100, Math.round((activeProgress.current / activeProgress.target) * 100));
                    const activeStyles = getBadgeColorStyles(activeBadge.color, activeBadge.unlocked);

                    return (
                      <div className="bg-[#161922] p-6 rounded-2xl border border-[#2d313e] shadow-lg space-y-6">
                        {/* Header with Quick Stats HUD */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#2d313e] pb-5">
                          <div>
                            <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wide">Badge Gallery</h4>
                            <p className="text-slate-400 text-xs mt-1">
                              Unlock medals by participating in Aligarh civic actions!
                            </p>
                          </div>
                          
                          {/* Radial Progress HUD */}
                          <div className="flex items-center gap-3 bg-[#1d2130] px-4 py-2 rounded-xl border border-[#2d313e]">
                            <div className="relative w-8 h-8 flex items-center justify-center">
                              <svg className="w-full h-full transform -rotate-90">
                                <circle
                                  cx="16"
                                  cy="16"
                                  r="13"
                                  stroke="#2d313e"
                                  strokeWidth="2.5"
                                  fill="transparent"
                                />
                                <circle
                                  cx="16"
                                  cy="16"
                                  r="13"
                                  stroke="#00d4aa"
                                  strokeWidth="2.5"
                                  fill="transparent"
                                  strokeDasharray={2 * Math.PI * 13}
                                  strokeDashoffset={2 * Math.PI * 13 * (1 - badges.filter((b) => b.unlocked).length / badges.length)}
                                />
                              </svg>
                              <span className="absolute text-[10px] font-mono font-bold text-white">
                                {badges.filter((b) => b.unlocked).length}
                              </span>
                            </div>
                            <div>
                              <p className="text-[9px] text-slate-500 uppercase font-mono tracking-wide">Achievements</p>
                              <p className="text-xs font-bold text-white font-mono">
                                {badges.filter((b) => b.unlocked).length} / {badges.length} Unlocked
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Filter Tabs */}
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => setBadgeFilter("all")}
                            className="px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all select-none bg-[#1d2130] text-slate-400 hover:text-white"
                          >
                            All ({badges.length})
                          </button>
                          <button
                            onClick={() => setBadgeFilter("unlocked")}
                            className="px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all select-none bg-[#1d2130] text-slate-400 hover:text-white"
                          >
                            Unlocked ({badges.filter((b) => b.unlocked).length})
                          </button>
                          <button
                            onClick={() => setBadgeFilter("locked")}
                            className="px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all select-none bg-[#1d2130] text-slate-400 hover:text-white"
                          >
                            Locked ({badges.filter((b) => !b.unlocked).length})
                          </button>
                        </div>

                        {/* Grid of Badges */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {displayedBadges.map((badge) => {
                            const isSelected = activeBadgeId === badge.id;
                            const unlocked = badge.unlocked;
                            const styles = getBadgeColorStyles(badge.color, unlocked);
                            
                            return (
                              <div
                                key={badge.id}
                                onClick={() => setSelectedBadgeId(badge.id)}
                                className={`p-4 rounded-xl border flex items-start gap-3.5 cursor-pointer transition-all hover:-translate-y-0.5 duration-200 select-none ${styles.border} ${
                                  isSelected ? "ring-2 ring-[#6c63ff] shadow-lg shadow-[#6c63ff]/10" : ""
                                }`}
                              >
                                <div className={`p-2.5 rounded-xl transition-all ${styles.iconContainer} ${isSelected ? styles.glow : ""}`}>
                                  {badge.icon === "Megaphone" && <Sparkles className="w-5 h-5" />}
                                  {badge.icon === "Flame" && <Flame className="w-5 h-5" />}
                                  {badge.icon === "Award" && <Award className="w-5 h-5" />}
                                  {badge.icon === "ShieldCheck" && <ShieldCheck className="w-5 h-5" />}
                                  {badge.icon === "CheckCircle" && <CheckCircle className="w-5 h-5" />}
                                  {badge.icon === "Shield" && <Shield className="w-5 h-5" />}
                                  {badge.icon === "Sparkles" && <Sparkles className="w-5 h-5" />}
                                  {badge.icon === "Compass" && <Compass className="w-5 h-5" />}
                                </div>

                                <div className="space-y-1 flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <h5 className="text-xs font-bold text-white truncate">{badge.name}</h5>
                                    <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wide ${
                                      unlocked 
                                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                                        : "bg-slate-800 text-slate-500"
                                    }`}>
                                      {unlocked ? "Unlocked" : "Locked"}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                                    {badge.description}
                                  </p>
                                  
                                  {/* Quick category indicator */}
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                                    <span className="text-[8px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                                      {badge.category || "General"}
                                    </span>
                                    {badge.claimed && unlocked && (
                                      <span className="text-[8px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded font-bold">
                                        Claimed
                                      </span>
                                    )}
                                    {!badge.claimed && unlocked && (
                                      <span className="text-[8px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded font-bold animate-pulse">
                                        Claim Bonus!
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Detailed Active Badge Breakdown Panel */}
                        <div className="p-5 rounded-xl bg-[#1d2130] border border-[#2d313e] space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start sm:items-center gap-3.5">
                              <div className={`p-3 rounded-2xl ${activeStyles.iconContainer} ${activeStyles.glow}`}>
                                {activeBadge.icon === "Megaphone" && <Sparkles className="w-6 h-6" />}
                                {activeBadge.icon === "Flame" && <Flame className="w-6 h-6" />}
                                {activeBadge.icon === "Award" && <Award className="w-6 h-6" />}
                                {activeBadge.icon === "ShieldCheck" && <ShieldCheck className="w-6 h-6" />}
                                {activeBadge.icon === "CheckCircle" && <CheckCircle className="w-6 h-6" />}
                                {activeBadge.icon === "Shield" && <Shield className="w-6 h-6" />}
                                {activeBadge.icon === "Sparkles" && <Sparkles className="w-6 h-6" />}
                                {activeBadge.icon === "Compass" && <Compass className="w-6 h-6" />}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="text-sm font-bold text-white">{activeBadge.name}</h4>
                                  <span className="text-[9px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/10">
                                    {activeBadge.category || "General"} Achievement
                                  </span>
                                </div>
                                <p className="text-xs text-slate-400 mt-1">{activeBadge.description}</p>
                              </div>
                            </div>

                            {/* Rewards info */}
                            <div className="sm:text-right">
                              <p className="text-[9px] text-slate-500 uppercase font-mono tracking-wide">Completion Reward</p>
                              <p className="text-sm font-bold text-[#00d4aa] font-mono">+{activeBadge.xpBonus || 50} XP</p>
                            </div>
                          </div>

                          {/* Progress Tracker Bar */}
                          <div className="space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-400 font-medium">Progress Tracker</span>
                              <span className="font-mono text-white font-bold">
                                {activeProgress.current} / {activeProgress.target} {activeProgress.unit} ({activePercent}%)
                              </span>
                            </div>
                            <div className="w-full bg-[#161922] h-2.5 rounded-full overflow-hidden border border-slate-800">
                              <div
                                className={`h-full transition-all duration-500 ${
                                  activeBadge.unlocked ? "bg-gradient-to-r from-emerald-500 to-teal-400" : "bg-gradient-to-r from-indigo-500 to-[#6c63ff]"
                                }`}
                                style={{ width: `${activePercent}%` }}
                              />
                            </div>
                          </div>

                          {/* Action area */}
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-[#2d313e]/60">
                            <p className="text-[10px] text-slate-400 leading-relaxed max-w-md">
                              {activeBadge.unlocked
                                ? activeBadge.claimed
                                  ? "✓ achievement completed! The XP reward has been added to your profile."
                                  : "🎉 Congratulations! You have unlocked this achievement. Claim your bonus XP below!"
                                : "🔒 Keep performing civic duties (reporting, upvoting, verifying) to unlock this badge!"}
                            </p>

                            {activeBadge.unlocked ? (
                              activeBadge.claimed ? (
                                <button
                                  disabled
                                  className="w-full sm:w-auto bg-emerald-500/5 text-emerald-500/50 text-[10px] font-bold font-mono px-4 py-2 rounded-xl border border-emerald-500/10 cursor-not-allowed flex items-center justify-center gap-1.5 select-none"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Claimed & Saved
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleClaimBadgeBonus(activeBadge.id)}
                                  className="w-full sm:w-auto bg-gradient-to-r from-[#00d4aa] to-teal-500 hover:from-[#00e8ba] hover:to-teal-400 text-[#0c0d14] text-[10px] font-bold font-mono px-4 py-2.5 rounded-xl transition-all hover:scale-[1.02] flex items-center justify-center gap-1.5 shadow-lg shadow-teal-500/15 select-none"
                                >
                                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                                  Claim +{activeBadge.xpBonus || 50} XP Reward
                                </button>
                              )
                            ) : (
                              <span className="w-full sm:w-auto text-center text-[10px] font-bold font-mono text-slate-500 bg-[#161922] px-4 py-2.5 rounded-xl border border-slate-800">
                                Locked ({activePercent}% Complete)
                              </span>
                            )}
                          </div>
                        </div>

                      </div>
                    );
                  })()}

                  {/* XP Actions Card */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1b1935] to-transparent border border-[#2d313e] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">How do I earn XP rewards?</h4>
                      <p className="text-xs text-slate-400">Collaborating with municipal units improves neighborhood safety.</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className="bg-slate-800/80 px-2.5 py-1.5 rounded-xl text-[10px] text-slate-300 border border-slate-700 font-mono">
                        📝 Report Issue: <strong>+50 XP</strong>
                      </span>
                      <span className="bg-slate-800/80 px-2.5 py-1.5 rounded-xl text-[10px] text-slate-300 border border-slate-700 font-mono">
                        👍 Upvote/Verify: <strong>+20 XP</strong>
                      </span>
                      <span className="bg-slate-800/80 px-2.5 py-1.5 rounded-xl text-[10px] text-slate-300 border border-slate-700 font-mono">
                        ✓ Resolve Log: <strong>+100 XP</strong>
                      </span>
                    </div>
                  </div>

                </div>

              </div>

            </div>
          )}

        </main>
      </div>

      {/* DETAILED ISSUE MODAL (TIMELINE & INTERACTIVE ACTIONS) */}
      {selectedIssue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          
          <div className="w-full max-w-3xl bg-[#161922] border border-[#2d313e] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Title Header */}
            <div className="p-6 border-b border-[#2d313e] flex justify-between items-start bg-[#12141c]">
              <div className="space-y-1.5 max-w-[70%]">
                <div className="flex flex-wrap gap-2 items-center text-[10px] font-mono mb-1">
                  <span className="px-2 py-0.5 rounded bg-[#6c63ff]/10 text-[#6c63ff] font-bold">{selectedIssue.category}</span>
                  <span className={`px-2 py-0.5 rounded border font-bold ${
                    selectedIssue.status === "Open" ? "text-red-400 bg-red-500/10 border-red-500/20" :
                    selectedIssue.status === "In Progress" ? "text-amber-400 bg-amber-500/10 border-amber-500/20" :
                    "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                  }`}>{selectedIssue.status}</span>
                  <span className="bg-slate-800 px-2 py-0.5 rounded text-slate-300">Severity: {selectedIssue.severity}</span>
                </div>
                <h3 className="text-lg font-bold text-white font-display leading-snug">{selectedIssue.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => exportToPDF(selectedIssue)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#6c63ff]/10 hover:bg-[#6c63ff]/25 text-[#6c63ff] hover:text-[#837cff] border border-[#6c63ff]/25 hover:border-[#6c63ff]/50 rounded-xl text-[10px] font-bold font-mono tracking-wider transition-all duration-200"
                  title="Export formatted PDF report for authorities"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>EXPORT PDF</span>
                </button>
                <button
                  onClick={() => setSelectedIssue(null)}
                  className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Left Description Column */}
                <div className="space-y-4">
                  
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Citizen Complaint Report</span>
                    <p className="text-xs text-slate-300 leading-relaxed bg-[#0f1117] p-4 rounded-2xl border border-slate-800">
                      {selectedIssue.description}
                    </p>
                  </div>

                  {/* Photo attachment if available */}
                  {selectedIssue.photoUrl ? (
                    <div className="p-2 bg-[#0f1117] border border-slate-800 rounded-2xl inline-block w-full">
                      <p className="text-[10px] font-mono text-slate-400 mb-1.5">VERIFIED COMPLAINT PHOTO</p>
                      <img src={selectedIssue.photoUrl} alt="Attached Evidence" className="w-full max-h-56 object-cover rounded-xl" />
                    </div>
                  ) : (
                    <div className="p-4 bg-slate-900/40 border border-slate-800/80 rounded-2xl text-xs text-slate-400 italic">
                      No photographic verification is attached. Relying on neighborhood coordinate validation.
                    </div>
                  )}

                  <div className="p-4 bg-[#6c63ff]/10 border border-[#6c63ff]/20 rounded-2xl space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6c63ff]">
                      <Sparkles className="w-4 h-4 text-[#00d4aa]" />
                      <span>AI Recommendation workaround</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {selectedIssue.recommendation}
                    </p>
                  </div>

                  {selectedIssue.futureProblemPrediction && (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                        <span>AI Future Problem Prediction (Risk Analysis)</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {selectedIssue.futureProblemPrediction}
                      </p>
                    </div>
                  )}

                </div>

                {/* Right Metadata & Timeline Column */}
                <div className="space-y-4">
                  
                  {/* Metadata fields */}
                  <div className="grid grid-cols-2 gap-3.5 bg-[#0f1117] p-4 rounded-2xl border border-slate-800">
                    <div>
                      <span className="text-[10px] font-mono text-slate-500 block">REPORTER NAME</span>
                      <span className="text-xs font-bold text-white">{selectedIssue.reporterName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-slate-500 block">PRIORITY METRIC</span>
                      <span className="text-xs font-bold text-white font-mono">{selectedIssue.priorityScore} / 5</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-slate-500 block">MUNICIPAL UNIT</span>
                      <span className="text-xs font-bold text-[#00d4aa]">{selectedIssue.department}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-slate-500 block">SPEEDEST RESOLVING</span>
                      <span className="text-xs font-bold text-slate-200">{selectedIssue.estimatedDays} Days</span>
                    </div>
                  </div>

                  {/* Timeline Logs */}
                  <div className="space-y-3">
                    <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Resolution Timeline Tracker</span>
                    
                    <div className="border-l-2 border-slate-800 pl-4 space-y-4">
                      {selectedIssue.timeline.map((step, idx) => (
                        <div key={`timeline-${idx}`} className="relative">
                          {/* Dot marker */}
                          <div className={`absolute -left-[22px] top-1 w-2 h-2 rounded-full border border-[#161922] ${
                            step.status === "Open" ? "bg-red-400" :
                            step.status === "In Progress" ? "bg-amber-400" : "bg-emerald-400"
                          }`}></div>
                          
                          <div className="text-xs space-y-0.5">
                            <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
                              <span>{new Date(step.timestamp).toLocaleDateString("en-IN", { hour: "numeric", minute: "numeric" })}</span>
                              <span className="font-semibold text-slate-400">{step.status}</span>
                            </div>
                            <p className="text-slate-300 leading-snug">{step.note}</p>
                            {step.proofPhotoUrl && (
                              <div className="mt-2 rounded-xl overflow-hidden border border-[#00d4aa]/30 max-w-full bg-[#161922]">
                                <div className="text-[10px] font-mono text-[#00d4aa] px-2 py-1 bg-[#00d4aa]/10 border-b border-[#00d4aa]/20 flex items-center gap-1.5 font-bold">
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>PROOF OF RESOLUTION ATTACHED</span>
                                </div>
                                <img
                                  src={step.proofPhotoUrl}
                                  alt="Proof of Resolution"
                                  className="w-full h-auto max-h-48 object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Simulated Status Change Actions for Reviewer */}
                  <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
                    <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold block">Civic Officer / Community Review Controls</span>
                    
                    {!isResolving ? (
                      <>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUpdateStatus(selectedIssue.id, "In Progress")}
                            disabled={selectedIssue.status === "In Progress"}
                            className="flex-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 py-2 rounded-xl text-xs font-bold border border-amber-500/20 disabled:opacity-50"
                          >
                            Set In Progress
                          </button>
                          <button
                            onClick={() => setIsResolving(true)}
                            disabled={selectedIssue.status === "Resolved"}
                            className="flex-1 bg-emerald-500/15 hover:bg-emerald-500/30 text-[#00d4aa] py-2 rounded-xl text-xs font-bold border border-emerald-500/20 disabled:opacity-50"
                          >
                            Set Resolved (+100 XP)
                          </button>
                        </div>
                        <p className="text-[9px] text-slate-500 text-center font-mono">Use these to transition status and earn resolution rewards.</p>
                      </>
                    ) : (
                      <div className="space-y-3 mt-2 pt-2 border-t border-slate-800/60">
                        <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          Submit Proof of Resolution
                        </span>
                        
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-mono text-slate-400 block">RESOLUTION NOTE</label>
                          <textarea
                            value={resolutionNote}
                            onChange={(e) => setResolutionNote(e.target.value)}
                            placeholder="Describe what action was taken to resolve this issue..."
                            className="w-full bg-[#12141c] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#00d4aa]/50"
                            rows={2}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-mono text-slate-400 block font-semibold">PROOF PHOTO (REQUIRED)</label>
                          
                          {resolutionPhoto ? (
                            <div className="relative rounded-xl overflow-hidden border border-[#00d4aa]/30 bg-[#12141c] p-1">
                              <img src={resolutionPhoto} alt="Proof preview" className="w-full h-24 object-cover rounded-lg" referrerPolicy="no-referrer" />
                              <button
                                type="button"
                                onClick={() => setResolutionPhoto(null)}
                                className="absolute top-2 right-2 bg-red-500/80 hover:bg-red-600 text-white p-1 rounded-full transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <label className="flex flex-col items-center justify-center border border-dashed border-slate-800 hover:border-[#00d4aa]/40 bg-[#12141c]/50 hover:bg-[#12141c]/80 rounded-xl p-4 cursor-pointer transition-all">
                              <Camera className="w-5 h-5 text-slate-500 mb-1" />
                              <span className="text-[10px] text-slate-400 font-medium">Click to upload photo</span>
                              <span className="text-[9px] text-slate-600 font-mono">JPEG/PNG up to 2MB</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleResolutionPhotoUpload}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>

                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => {
                              setIsResolving(false);
                              setResolutionPhoto(null);
                              setResolutionNote("");
                            }}
                            className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-xl text-xs font-semibold"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => {
                              if (!resolutionPhoto) {
                                showToast("Please upload a 'Proof of Resolution' photo.", "warning");
                                return;
                              }
                              const note = resolutionNote.trim() || "Issue resolved with photographic proof.";
                              handleUpdateStatus(selectedIssue.id, "Resolved", note, resolutionPhoto);
                              setIsResolving(false);
                            }}
                            className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 py-2 rounded-xl text-xs font-bold transition-all"
                          >
                            Verify & Resolve
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                </div>

              </div>

            </div>

            {/* Modal Footer upvoting toolbar */}
            <div className="p-5 bg-[#12141c] border-t border-[#2d313e] flex justify-between items-center">
              <button
                onClick={() => handleUpvote(selectedIssue.id)}
                className="flex items-center gap-2 bg-[#6c63ff]/15 hover:bg-[#6c63ff]/35 text-[#6c63ff] px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
              >
                <ArrowUp className="w-4 h-4 animate-bounce" />
                <span>Verify & Upvote report ({selectedIssue.upvotes})</span>
              </button>

              <button
                onClick={() => setSelectedIssue(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all"
              >
                Close View
              </button>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
