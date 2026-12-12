// The four Assets Weber divisions. Copy comes from the founder brief
// (ASSETS_WEBER_MASTER_PROMPT.json). Shared by the navbar, footer and division pages.
//
// `confirmed: false` on a list means the founder has not yet confirmed that the
// company can deliver every item today (integrity rule). Unconfirmed lists are
// hidden in production builds and shown with a NEEDS_FOUNDER_INPUT label in dev.

export const SOLUTION_DIVISIONS = [
  {
    id: 'software',
    number: '01',
    name: 'Software Solutions',
    pageKey: 'software-solutions',
    path: '/software-solutions',
    summary: 'Build intelligent digital products and custom software that solve real business problems.',
    headline: 'ENGINEERING SOFTWARE THAT SOLVES REAL PROBLEMS.',
    accent: 'REAL PROBLEMS.',
    supportingText:
      'From intelligent AI agents to complete digital platforms, we engineer software that helps businesses operate smarter, faster and better.',
    statement: "Don't just build software. Build solutions that solve actual problems.",
    listTitle: 'SERVICES',
    list: {
      confirmed: true,
      items: [
        'AI Agent Development',
        'Business Automation',
        'Custom Software Development',
        'Web Development',
        'Mobile Application Development',
        'SaaS Development',
        'Enterprise Systems',
        'Backend and API Engineering',
      ],
    },
    inquiryLabel: 'DISCUSS A SOFTWARE PROJECT',
  },
  {
    id: 'hardware',
    number: '02',
    name: 'Hardware Technology',
    pageKey: 'hardware-technology',
    path: '/hardware-technology',
    summary: 'Engineer robotics, electronics and intelligent physical systems.',
    headline: 'ENGINEERING THE PHYSICAL FUTURE.',
    accent: 'PHYSICAL FUTURE.',
    supportingText:
      'From intelligent electronics to robotics and connected systems, we turn engineering ideas into physical technology.',
    statement:
      'We take hardware projects from concept and engineering to prototyping and testing, for clients and for our own research and development.',
    listTitle: 'AREAS OF WORK',
    list: {
      confirmed: false, // NEEDS_FOUNDER_INPUT (Q3): which areas can be delivered today?
      items: ['Robotics', 'Electronics', 'Embedded Systems', 'IoT', 'Automation', 'Smart Devices', 'Prototyping', 'Custom Hardware Development'],
    },
    inquiryLabel: 'DISCUSS A HARDWARE PROJECT',
  },
  {
    id: 'creative',
    number: '03',
    name: 'Creative Technology',
    pageKey: 'creative-technology',
    path: '/creative-technology',
    summary: 'Develop intelligent creative production systems, professional creative automation and visual technology.',
    headline: 'YOUR IMAGINATION. PROFESSIONAL SOFTWARE. ONE INTELLIGENT WORKSPACE.',
    accent: 'ONE INTELLIGENT WORKSPACE.',
    supportingText:
      'We are developing intelligent systems that operate professional creative software, automate complex production workflows and turn natural-language instructions into editable professional projects.',
    statement: 'Software-operated creative production, not a generic generative-AI service.',
    listTitle: 'CAPABILITIES',
    list: {
      confirmed: false, // NEEDS_FOUNDER_INPUT: split into "delivered today" vs "in development"
      items: [
        'Intelligent Video Editing',
        '3D Modelling and Production',
        'VFX and Compositing',
        'Animation',
        'Motion Graphics',
        'Professional Creative Software Automation',
        'Creative Workflow Engineering',
        'AI-Orchestrated Production',
      ],
    },
    product: {
      name: 'Assets Weber Creative Workspace',
      status: 'In Development',
      text: 'A browser-based workspace where an AI agent operates professional creative software running in our cloud and returns an editable native project file. No working version is available yet.',
    },
    inquiryLabel: 'DISCUSS A CREATIVE PROJECT',
  },
];

export const ACADEMY_DIVISION = {
  id: 'academy',
  number: '04',
  name: 'Academy',
  pageKey: 'learning',
  path: '/academy',
  summary: 'Teach practical technology skills and empower the next generation of builders.',
};

export const ALL_DIVISIONS = [...SOLUTION_DIVISIONS, ACADEMY_DIVISION];

export const divisionByPageKey = (pageKey) => SOLUTION_DIVISIONS.find((d) => d.pageKey === pageKey) || null;
