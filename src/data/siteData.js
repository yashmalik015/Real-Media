import logoUrl from '../assets/assetweberlogo.png';

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
export const COMPANY_NAME = 'Assets Weber';
export const NAV_LINKS = ["Home","Services","Portfolio","Learning","Process","Testimonials","Contact"];
export const NAV_PAGE_MAP = {
  Services: ["services-list", "service"],
  Process: ["process"],
  Pricing: ["pricing"],
  Portfolio: ["portfolio"],
  Learning: ["learning"],
  Projects: ["projects"],
  Testimonials: ["testimonials"],
};
export const LOGO_URL = logoUrl;
export const TEAM_ID = "1234567890";
export const SERVICE_MAP = {
  "Web Development": "Web Development",
  "Mobile Apps": "Mobile Apps",
  "AI Solutions": "AI Solutions",
  "Video Editing": "Video Editing",
  "Content Creation": "Content Creation",
  "Branding": "Branding",
  "Automation": "Automation",
};
export const SERVICES = [
  {icon:"🌐",title:"Web Development",desc:"Production-ready websites, landing pages, portals, and scalable business web applications built for performance and conversion.",details:["Fast, premium front-end delivery with scalable structure.","Built for business operations, leads, and long-term maintainability.","Landing pages, websites, portals, and custom internal tools."]},
  {icon:"📱",title:"Mobile Apps",desc:"iOS and Android apps with a clean UX, practical architecture, and reliable delivery for startups and businesses.",details:["MVPs, client apps, internal apps, and utility tools.","Cross-platform delivery with a focus on usability and speed.","Built to support future backend and product expansion."]},
  {icon:"🤖",title:"AI Solutions",desc:"Automations, assistants, and workflow tools that reduce manual work and help teams move faster.",details:["Workflow automation and AI-assisted operations.","Lead handling, data processing, and internal productivity tools.","Simple, scalable AI utilities without unnecessary complexity."]},
  {icon:"🎬",title:"Video Editing",desc:"Cinematic edits, reels, ads, trailers, and brand films shaped for premium visual identity and retention.",details:["Dynamic cuts, color work, and sound-aware pacing.","Short-form and long-form content for brands and creators.","Consistent quality across campaign and social formats."]},
  {icon:"✍️",title:"Content Creation",desc:"Scripts, captions, social content, and campaign assets designed to keep your brand active and consistent.",details:["Content planning, scripts, and social-first deliverables.","Campaign assets that support growth and visibility.","Structured output for ongoing agency retainer work."]},
  {icon:"🎨",title:"Branding",desc:"Identity systems, visual direction, and brand assets that make businesses look established and memorable.",details:["Logo direction, brand kits, and visual guidelines.","Clean, premium identity systems built for consistency.","Designed to support web, content, and marketing use cases."]},
  {icon:"⚙️",title:"Automation",desc:"Simple automation systems for lead flow, operations, and recurring business tasks.",details:["Notifications, follow-ups, and internal workflow support.","Less manual work, fewer repetitive mistakes.","Built to help small teams operate like larger ones."]},
];
export const VIDEO_FILE_META = {};
// Portfolio content is intentionally API-only. Keep this empty export temporarily
// for legacy component compatibility; no public view may use local demo projects.
export const VIDEO_ASSETS = [];
function matchVideoAsset(item) {
  if (!item) return null;
  const fileName = item.file || item.mediaName || item.mediaUrl?.split("/").pop();
  if (fileName) {
    const normalized = decodeURIComponent(fileName);
    const byFile = VIDEO_ASSETS.find((a) => a.file === normalized);
    if (byFile) return byFile;
  }
  if (item.title) {
    const title = item.title.toLowerCase();
    return VIDEO_ASSETS.find((a) => a.title.toLowerCase() === title) || null;
  }
  return null;
}

export function enrichVideoPortfolioItem(item) {
  if (item.fileUrl) return item;
  const match = matchVideoAsset(item);
  return match ? { ...item, fileUrl: match.fileUrl, file: match.file, mediaName: match.file } : item;
}

function withAppBase(path) {
  if (!path || path.startsWith("http")) return path;
  const base = import.meta.env.BASE_URL || "/";
  if (path.startsWith(base)) return path;
  return `${base}${path.replace(/^\//, "")}`;
}

export function resolvePortfolioMediaSrc(item) {
  if (!item) return '';
  if (item.fileUrl) return item.fileUrl;
  const match = matchVideoAsset(item);
  if (match) return match.fileUrl;
  if (item.file) return withAppBase(`/assets/${encodeURIComponent(item.file)}`);
  const url = item.mediaUrl || '';
  if (url.startsWith('http') || url.startsWith('blob:') || url.startsWith('data:')) return url;
  const apiBase = import.meta.env.VITE_API_URL
    || (import.meta.env.DEV ? 'http://localhost:4000' : (typeof window !== 'undefined' ? window.location.origin : ''));
  if (url.startsWith('/uploads')) return apiBase + url;
  return withAppBase(url);
}

export function mergePortfolioForService(serviceTitle, apiPortfolio = []) {
  const apiForService = apiPortfolio.filter((p) => p.service === serviceTitle);
  if (serviceTitle !== "Video Editing") return apiForService;
  const enriched = apiForService.map(enrichVideoPortfolioItem);
  const seen = new Set(enriched.map((p) => (p.title || "").toLowerCase()));
  const assets = VIDEO_ASSETS.filter((a) => !seen.has(a.title.toLowerCase()));
  return [...enriched, ...assets];
}
export function mergeAllPortfolio(apiPortfolio = []) {
  const videoItems = mergePortfolioForService("Video Editing", apiPortfolio);
  const otherItems = apiPortfolio.filter((p) => p.service !== "Video Editing");
  return [...videoItems, ...otherItems];
}
export function isDeletablePortfolioItem(item) {
  return Boolean(item?.id?.startsWith("portfolio_"));
}
export const PROCESS_STEPS = [
  {num:"01",title:"Discovery Call",desc:"We understand your goals, audience, and vision in a free 30-minute strategy session."},
  {num:"02",title:"Strategy & Brief",desc:"Our team builds a detailed creative brief and project roadmap tailored to your objectives."},
  {num:"03",title:"Production",desc:"Design, development, or filming begins with regular check-ins and milestone updates."},
  {num:"04",title:"Review & Revise",desc:"You review the work and request revisions until every detail is exactly right."},
  {num:"05",title:"Delivery & Launch",desc:"Final deliverables are handed over with a launch plan and post-delivery support."},
];
export const WHY_US = [
  {icon:"⚡",title:"Fast Turnaround",desc:"Most projects delivered within committed timelines. Rush options available for urgent campaigns."},
  {icon:"🎯",title:"Results-Focused",desc:"Every deliverable is built around measurable outcomes — views, conversions, and growth."},
  {icon:"🌍",title:"Global Standards",desc:"International-level production quality at honest Indian market pricing."},
  {icon:"🤝",title:"Dedicated Manager",desc:"Every client gets a dedicated project handler as their single point of contact."},
  {icon:"🔄",title:"Revision Policy",desc:"We include structured revisions in every plan — your satisfaction is non-negotiable."},
  {icon:"📊",title:"Transparent Reporting",desc:"Regular project updates, analytics reports, and status tracking in your client dashboard."},
];
export const INDUSTRIES = [
  {emoji:"🏋️",title:"Gyms & Fitness",desc:"Membership content, trainers, classes"},
  {emoji:"☕",title:"Cafes & Restaurants",desc:"Menu reels, ambiance, promotions"},
  {emoji:"🏫",title:"Coaching & Education",desc:"Student portals, courses, content"},
  {emoji:"🏠",title:"Real Estate",desc:"Property tours, cinematic videos"},
  {emoji:"👗",title:"Fashion & Retail",desc:"Product shoots, ecommerce, lookbooks"},
  {emoji:"💊",title:"Healthcare & Wellness",desc:"Explainer videos, trust-building"},
  {emoji:"🖥️",title:"Tech & Startups",desc:"App demos, pitch decks, SaaS videos"},
  {emoji:"🏦",title:"Finance & Legal",desc:"Explainer content, trust-building"},
];
export const TESTIMONIALS_STATIC = [];
export const PRICING_CATEGORIES = [];
export const PRICING_DATA = {};
export const ESTIMATOR_CONFIG = {
  service: ["Video Editing","VFX","Website","Web App","Mobile App","Game Development","Marketing"],
  complexity: ["Simple / MVP","Standard","Advanced","Enterprise / Custom"],
  features: ["Authentication","Dashboard","Payments","API Integration","Admin Panel","CMS","Real-time Features","Analytics"],
  timeline: ["Rush (1-2 weeks)","Standard (4-6 weeks)","Extended (2-3 months)","Flexible"],
};
export const ESTIMATE_MAP = {
  "Video Editing":{min:1500,max:20000,time:"3-10 days"},
  "VFX":{min:3000,max:80000,time:"5-21 days"},
  "Website":{min:25000,max:120000,time:"4-8 weeks"},
  "Web App":{min:150000,max:600000,time:"8-20 weeks"},
  "Mobile App":{min:200000,max:650000,time:"10-18 weeks"},
  "Game Development":{min:80000,max:600000,time:"12-24 weeks"},
  "Marketing":{min:13000,max:50000,time:"Monthly"},
};
export const COMPLEXITY_MULT = {"Simple / MVP":1,"Standard":1.5,"Advanced":2.2,"Enterprise / Custom":3.5};
export const TIMELINE_MULT = {"Rush (1-2 weeks)":1.5,"Standard (4-6 weeks)":1,"Extended (2-3 months)":0.85,"Flexible":0.9};
export const TEAM_CATEGORIES = ["All","Web Development","Mobile Apps","AI Solutions","Video Editing","Content Creation","Branding","Automation"];
export const SERVICE_OPTIONS = ["Video Editing", "Web Development", "App Development", "Digital Marketing", "Graphic Design", "UI/UX Design", "Game Development", "VFX"];

// Public service catalogue. Portfolio service values use these exact labels.
export const PUBLIC_SERVICES = [
  { icon: "🎬", title: "Video Editing", desc: "Cinematic edits, reels, ads, trailers, and brand films built for retention.", details: ["Dynamic cuts, colour work, and sound-aware pacing.", "Short-form and long-form content for brands and creators.", "Consistent quality across campaign and social formats."] },
  { icon: "🌐", title: "Web Development", desc: "High-converting websites, landing pages, portals, and scalable web applications.", details: ["Premium front-end delivery with scalable structure.", "Built for leads, operations, and long-term maintainability.", "Landing pages, websites, portals, and internal tools."] },
  { icon: "📱", title: "App Development", desc: "Reliable mobile apps with a clean user experience for growing businesses.", details: ["MVPs, client apps, and internal tools.", "Cross-platform delivery focused on usability and speed.", "Built to support future product expansion."] },
  { icon: "📈", title: "Digital Marketing", desc: "Campaigns and social strategy that turn attention into measurable growth.", details: ["Content strategy, campaign support, and reporting.", "Creative aligned to audience and conversion goals.", "Clear insights for smarter decisions."] },
  { icon: "🎨", title: "Graphic Design", desc: "Distinctive visual assets that keep every customer touchpoint polished.", details: ["Campaign, social, and print-ready creative assets.", "A cohesive visual system across every format.", "Design decisions grounded in brand goals."] },
  { icon: "✨", title: "UI/UX Design", desc: "Intuitive digital experiences shaped around user needs and business outcomes.", details: ["User journeys, wireframes, and polished interfaces.", "Accessible, conversion-aware interaction design.", "Design systems ready for development."] },
  { icon: "🎮", title: "Game Development", desc: "Memorable interactive experiences for brands, publishers, and products.", details: ["2D and 3D production from concept through launch.", "Engaging mechanics and polished player-facing design.", "Built for the right platform and audience."] },
  { icon: "🌌", title: "VFX", desc: "High-impact visual effects and compositing for content that stands out.", details: ["Clean compositing, tracking, and effects integration.", "Visual polish for ads, music videos, and film.", "Production-minded delivery from shot to final."] },
];
export const DEMO_PROJECTS = [];
