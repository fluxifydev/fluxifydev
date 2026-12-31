import type { CmsDatabase } from "./cms-types";

export const CMS_SEED: CmsDatabase = {
  services: [
    {
      id: "svc-1",
      serviceNumber: "01",
      name: "Web Design",
      slug: "web-design",
      category: "Design & Identity",
      icon: "palette",
      shortDescription:
        "We create beautiful, modern and professional websites that reflect your business identity and make a strong first impression.",
      heroHeadline: "YOUR WEBSITE. YOUR IDENTITY. OUR DESIGN.",
      heroDescription:
        "We create beautiful, modern and professional websites that reflect your business identity and make a strong first impression.",
      heroImage: "/images/project_marketplace_choice.png",
      heroCtaText: "START A PROJECT",
      heroCtaDestination: "/start-project",
      introductionHeading: "DESIGN THAT COMMANDS ATTENTION.",
      introductionDescription:
        "We combine bold editorial typography, clear visual hierarchy, and conversion-focused layouts to turn your website into your strongest sales asset.",
      introductionImage: "/images/project_coffee_house.png",
      features: [
        {
          title: "Custom Website Design",
          description:
            "Tailored visual systems crafted from scratch around your brand voice and target audience.",
        },
        {
          title: "Modern UI/UX",
          description:
            "Intuitive user flows and high-contrast interfaces that make navigation effortless.",
        },
        {
          title: "Business-focused layouts",
          description:
            "Structured around clear value propositions, trust signals, and measurable lead capture.",
        },
        {
          title: "Brand identity consistency",
          description:
            "Cohesive typography, color, and imagery across every section and touchpoint.",
        },
        {
          title: "Conversion-focused design",
          description:
            "Strategic call-to-action placement designed to turn visitors into paying customers.",
        },
      ],
      contentSections: [],
      relatedServices: ["frontend-development", "responsive-design", "seo"],
      seoTitle: "Web Design Services | FLUXIFYDEV",
      metaDescription: "Custom modern website design by FLUXIFYDEV.",
      isFeatured: true,
      isPublished: true,
      status: "Published",
      displayOrder: 1,
      updatedAt: "Dec 30, 2026",
    },
    {
      id: "svc-2",
      serviceNumber: "02",
      name: "Frontend Development",
      slug: "frontend-development",
      category: "Engineering",
      icon: "code",
      shortDescription:
        "We transform creative designs into fast, interactive and functional websites using modern frontend technologies.",
      heroHeadline: "TURN GREAT DESIGNS INTO REAL EXPERIENCES.",
      heroDescription:
        "We transform creative designs into fast, interactive and functional websites using modern frontend technologies.",
      heroImage: "/images/project_core_comet.png",
      heroCtaText: "START A PROJECT",
      heroCtaDestination: "/start-project",
      introductionHeading: "ENGINEERED FOR SPEED & PRECISION.",
      introductionDescription:
        "Clean semantic code, smooth kinetic interactions, and modern component architectures ensure your site loads fast and feels effortless.",
      introductionImage: "/images/project_cine_boopae.png",
      features: [
        {
          title: "Modern Frontend Development",
          description:
            "Built with React, Next.js, TypeScript, and modern CSS for long-term maintainability.",
        },
        {
          title: "Interactive Components",
          description:
            "Purposeful micro-interactions and kinetic transitions that elevate user engagement.",
        },
        {
          title: "Clean Code",
          description:
            "Semantic, modular, and readable markup engineered to scale as your business grows.",
        },
        {
          title: "Performance Optimization",
          description:
            "Lean bundles, optimized assets, and Core Web Vitals tuning for instant page loads.",
        },
        {
          title: "Cross-browser Compatibility",
          description:
            "Consistent rendering and behavior across Chrome, Safari, Firefox, and Edge.",
        },
      ],
      contentSections: [],
      relatedServices: ["web-design", "responsive-design", "seo"],
      seoTitle: "Frontend Development | FLUXIFYDEV",
      metaDescription: "Fast, interactive frontend engineering by FLUXIFYDEV.",
      isFeatured: true,
      isPublished: true,
      status: "Published",
      displayOrder: 2,
      updatedAt: "Dec 30, 2026",
    },
    {
      id: "svc-3",
      serviceNumber: "03",
      name: "Responsive Design",
      slug: "responsive-design",
      category: "Cross-Device UX",
      icon: "devices",
      shortDescription:
        "We build responsive websites that deliver a smooth and consistent experience across desktops, tablets and mobile devices.",
      heroHeadline: "ONE WEBSITE. EVERY SCREEN. PERFECT EXPERIENCE.",
      heroDescription:
        "We build responsive websites that deliver a smooth and consistent experience across desktops, tablets and mobile devices.",
      heroImage: "/images/project_health_tracker.png",
      heroCtaText: "START A PROJECT",
      heroCtaDestination: "/start-project",
      introductionHeading: "FLUID ACROSS EVERY VIEWPORT.",
      introductionDescription:
        "From compact smartphones to ultra-wide desktop monitors, every layout adapts cleanly without sacrificing typography or usability.",
      introductionImage: "/images/project_marketplace_choice.png",
      features: [
        {
          title: "Mobile-first Design",
          description:
            "Prioritizing clarity, legibility, and speed on handheld screens first.",
        },
        {
          title: "Tablet Optimization",
          description:
            "Balanced grid proportions and touch-ready spacing for medium-sized viewports.",
        },
        {
          title: "Desktop Layouts",
          description:
            "Editorial multi-column compositions that make full use of widescreen space.",
        },
        {
          title: "Touch-friendly Interfaces",
          description:
            "Generous tap targets and natural gesture flows for mobile visitors.",
        },
        {
          title: "Cross-device Compatibility",
          description:
            "Tested across real iOS, Android, and desktop environments for reliable presentation.",
        },
      ],
      contentSections: [],
      relatedServices: ["web-design", "frontend-development", "seo"],
      seoTitle: "Responsive Design | FLUXIFYDEV",
      metaDescription: "Mobile-first responsive websites by FLUXIFYDEV.",
      isFeatured: true,
      isPublished: true,
      status: "Published",
      displayOrder: 3,
      updatedAt: "Dec 30, 2026",
    },
    {
      id: "svc-4",
      serviceNumber: "04",
      name: "SEO Optimization",
      slug: "seo",
      category: "Growth & Search",
      icon: "trending_up",
      shortDescription:
        "We help businesses improve their online visibility with search-friendly website structures and SEO best practices.",
      heroHeadline: "GET FOUND. GET NOTICED. GROW ONLINE.",
      heroDescription:
        "We help businesses improve their online visibility with search-friendly website structures and SEO best practices.",
      heroImage: "/images/project_kerala_solar.png",
      heroCtaText: "START A PROJECT",
      heroCtaDestination: "/start-project",
      introductionHeading: "BUILT FOR SEARCH VISIBILITY.",
      introductionDescription:
        "Great design only works when customers can find you. We bake technical SEO, structured metadata, and fast performance into every build.",
      introductionImage: "/images/project_core_comet.png",
      features: [
        {
          title: "On-page SEO",
          description:
            "Clean heading hierarchies, keyword-aligned copy structure, and semantic HTML.",
        },
        {
          title: "Metadata Optimization",
          description:
            "Tailored page titles, meta descriptions, and Open Graph tags for every URL.",
        },
        {
          title: "Search-friendly Structure",
          description:
            "Logical internal linking, clean slugs, and crawlable site architecture.",
        },
        {
          title: "Website Performance",
          description:
            "Fast load times and Core Web Vitals optimization that search engines reward.",
        },
        {
          title: "Local SEO Considerations",
          description:
            "Structured business details and regional relevance to help local customers reach you.",
        },
      ],
      contentSections: [],
      relatedServices: ["web-design", "frontend-development", "responsive-design"],
      seoTitle: "SEO Optimization | FLUXIFYDEV",
      metaDescription: "Search-friendly website structures and SEO by FLUXIFYDEV.",
      isFeatured: true,
      isPublished: true,
      status: "Published",
      displayOrder: 4,
      updatedAt: "Dec 30, 2026",
    },
  ],
  projects: [
    {
      id: 1,
      order: 1,
      title: "Marketplace Choice",
      category: "Business / Commerce",
      description:
        "High-converting digital storefront engineered for local commerce discovery and fast mobile checkout.",
      tech: "Next.js, Shopify, Algolia",
      url: "https://marketplacechoice.com",
      thumb: "/images/project_marketplace_choice.png",
      featured: true,
      status: "Published",
    },
    {
      id: 2,
      order: 2,
      title: "Coffee House",
      category: "Café / Hospitality",
      description:
        "Editorial café & restaurant web experience with interactive menu storytelling and table booking flow.",
      tech: "React, Stripe, Node.js",
      url: "https://coffeehouse.in",
      thumb: "/images/project_coffee_house.png",
      featured: true,
      status: "Published",
    },
    {
      id: 3,
      order: 3,
      title: "Health Tracker",
      category: "App UI / Wellness",
      description:
        "Biometric and wellness dashboard UI focused on crisp data legibility and daily habit momentum.",
      tech: "React, Chart.js, PostgreSQL",
      url: "https://healthtracker.app",
      thumb: "/images/project_health_tracker.png",
      featured: true,
      status: "Published",
    },
    {
      id: 4,
      order: 4,
      title: "Kerala Solar Power",
      category: "Energy / Enterprise",
      description:
        "Clean-energy lead generation platform built for regional residential and commercial solar installations.",
      tech: "Next.js, Tailwind, SEO",
      url: "https://keralasolar.in",
      thumb: "/images/project_kerala_solar.png",
      featured: true,
      status: "Published",
    },
    {
      id: 5,
      order: 5,
      title: "Core Comet",
      category: "Dev / Tooling",
      description:
        "Developer-first product showcase combining dark brutalist documentation with rapid interactive demos.",
      tech: "Next.js, TypeScript, GSAP",
      url: "https://corecomet.io",
      thumb: "/images/project_core_comet.png",
      featured: true,
      status: "Published",
    },
    {
      id: 6,
      order: 6,
      title: "Cine Boopae",
      category: "UI / Cinema",
      description:
        "Atmospheric film discovery and ticket booking interface designed with bold typographic hierarchy.",
      tech: "Next.js, Tailwind, Framer",
      url: "https://cineboopae.com",
      thumb: "/images/project_cine_boopae.png",
      featured: true,
      status: "Published",
    },
  ],
  technologies: [
    { id: 1, order: 1, name: "PYTHON", category: "Automation", icon: "terminal", fontType: "display", row: 1, accent: true },
    { id: 2, order: 2, name: "HTML5", category: "Semantic", icon: "code", fontType: "headline", row: 1, accent: false },
    { id: 3, order: 3, name: "CSS3", category: "Design", icon: "palette", fontType: "display", row: 1, accent: true },
    { id: 4, order: 4, name: "JAVASCRIPT", category: "UX", icon: "bolt", fontType: "headline", row: 1, accent: false },
    { id: 5, order: 5, name: "REACT", category: "UI Apps", icon: "animation", fontType: "display", row: 2, accent: true },
    { id: 6, order: 6, name: "VUE", category: "Reactive", icon: "draw", fontType: "display", row: 2, accent: false },
    { id: 7, order: 7, name: "NODE.JS", category: "APIs", icon: "dns", fontType: "headline", row: 2, accent: false },
    { id: 8, order: 8, name: "C++", category: "Performance", icon: "storage", fontType: "display", row: 2, accent: true },
  ],
  team: [
    {
      id: 1,
      name: "Nazal Rahman",
      role: "Founder & Developer",
      bio: "Leads full-stack engineering, web architecture, and client technical strategy across Kerala & global markets.",
      photo: "/images/team_nazal_rahman.png",
      social: "@nazalrahman",
      links: [
        { label: "GitHub", href: "https://github.com" },
        { label: "LinkedIn", href: "https://linkedin.com" },
      ],
    },
    {
      id: 2,
      name: "Aslah Jinan",
      role: "Co-founder & Designer",
      bio: "Shapes kinetic typography systems, Swiss editorial layouts, and high-converting UI experiences.",
      photo: "/images/team_aslah_jinan.png",
      social: "@aslahjinan",
      links: [
        { label: "Dribbble", href: "https://dribbble.com" },
        { label: "LinkedIn", href: "https://linkedin.com" },
      ],
    },
    {
      id: 3,
      name: "Abdul Manaf",
      role: "Client Manager",
      bio: "Guides client discovery, milestone communication, and ongoing post-launch partner success.",
      photo: "/images/team_abdul_manaf.png",
      social: "@abdulmanaf",
      links: [
        { label: "LinkedIn", href: "https://linkedin.com" },
        { label: "Email", href: "#contact" },
      ],
    },
    {
      id: 4,
      name: "Abdul Latheef",
      role: "Marketing Manager",
      bio: "Drives SEO strategy, local market positioning, and conversion performance for client launches.",
      photo: "/images/team_abdul_latheef.png",
      social: "@abdullatheef",
      links: [
        { label: "LinkedIn", href: "https://linkedin.com" },
        { label: "X", href: "https://x.com" },
      ],
    },
  ],
  faqs: [
    {
      id: 1,
      q: "What types of businesses does Fluxify work with?",
      a: "Fluxify specializes in creating websites for local businesses including shops, restaurants, gyms, cafes, retail stores, and small service providers. We understand the unique needs of local businesses and create solutions that attract more customers.",
    },
    {
      id: 2,
      q: "How long does it take to build a website?",
      a: "Most projects are completed within 5–10 business days depending on complexity. We follow a streamlined 4-step process: Discovery, Design, Development, and Launch to deliver your website quickly without compromising quality.",
    },
    {
      id: 3,
      q: "Do you provide SEO optimization with websites?",
      a: "Yes! Every website we build includes on-page SEO optimization. We ensure proper meta tags, semantic HTML, fast loading speeds, and mobile responsiveness — all factors that help your website rank higher on Google and attract local customers.",
    },
    {
      id: 4,
      q: "Will my website work on mobile phones?",
      a: "Absolutely! All our websites are fully mobile responsive. We design with a mobile-first approach, ensuring your website looks and works perfectly on smartphones, tablets, and desktops.",
    },
    {
      id: 5,
      q: "Do you offer ongoing support after launch?",
      a: "Yes, we provide ongoing support and maintenance after your website goes live. Our team is available via WhatsApp and email for any updates, fixes, or questions you may have.",
    },
  ],
  messages: [],
  testimonials: [
    {
      id: 1,
      client: "Arjun Raj",
      company: "Kerala Solar",
      quote: "Fluxifydev doubled our inbound residential leads within 3 weeks of launch.",
      published: true,
    },
    {
      id: 2,
      client: "Meera Thomas",
      company: "Coffee House",
      quote: "Our online table & bean orders jumped 64% thanks to the fast mobile checkout.",
      published: true,
    },
  ],
  media: [
    { id: "m-1", name: "project_marketplace_choice.png", type: "project", path: "/images/project_marketplace_choice.png", size: "1.09 MB" },
    { id: "m-2", name: "project_coffee_house.png", type: "project", path: "/images/project_coffee_house.png", size: "1.51 MB" },
    { id: "m-3", name: "project_health_tracker.png", type: "project", path: "/images/project_health_tracker.png", size: "1.34 MB" },
    { id: "m-4", name: "project_kerala_solar.png", type: "project", path: "/images/project_kerala_solar.png", size: "2.11 MB" },
    { id: "m-5", name: "project_core_comet.png", type: "project", path: "/images/project_core_comet.png", size: "1.20 MB" },
    { id: "m-6", name: "project_cine_boopae.png", type: "project", path: "/images/project_cine_boopae.png", size: "1.27 MB" },
    { id: "m-7", name: "team_nazal_rahman.png", type: "team", path: "/images/team_nazal_rahman.png", size: "1.35 MB" },
    { id: "m-8", name: "team_aslah_jinan.png", type: "team", path: "/images/team_aslah_jinan.png", size: "1.26 MB" },
    { id: "m-9", name: "team_abdul_manaf.png", type: "team", path: "/images/team_abdul_manaf.png", size: "1.31 MB" },
    { id: "m-10", name: "team_abdul_latheef.png", type: "team", path: "/images/team_abdul_latheef.png", size: "1.22 MB" },
  ],
  admins: [
    {
      id: 1,
      name: "Abdul Latheef",
      email: "abdul@fluxifydev.com",
      role: "SUPER ADMIN",
      permissions: "Full System, Security, Publish",
      twoFactor: true,
      lastActive: "Just now",
    },
    {
      id: 2,
      name: "Aslah Jinan",
      email: "aslah@fluxifydev.com",
      role: "CONTENT EDITOR",
      permissions: "Projects, Content, Media",
      twoFactor: true,
      lastActive: "2h ago",
    },
    {
      id: 3,
      name: "Abdul Manaf",
      email: "manaf@fluxifydev.com",
      role: "INBOX MANAGER",
      permissions: "Messages, FAQs, Testimonials",
      twoFactor: true,
      lastActive: "5h ago",
    },
  ],
  logs: [
    { id: 1, time: "2026-12-30 10:56 IST", admin: "Abdul Latheef", action: "PUBLISHED", entity: "Hero Section Copy", ip: "103.42.88.14" },
    { id: 2, time: "2026-12-30 09:12 IST", admin: "Aslah Jinan", action: "UPDATED", entity: "Project: Core Comet", ip: "103.42.88.19" },
    { id: 3, time: "2026-12-29 14:15 IST", admin: "Nazal Rahman", action: "UPLOADED", entity: "project_kerala_solar.png", ip: "103.42.88.08" },
  ],
  content: {
    heroEyebrow: "CREATIVE DIGITAL AGENCY — KERALA, INDIA.",
    heroBadge: "EST. KERALA / 5–10 DAY LAUNCH",
    heroHeadlineLine1: "WE BUILD",
    heroHeadlineLine2: "WEBSITES",
    heroHeadlineLine3: "THAT BRING",
    heroHeadlineLine4: "CUSTOMERS",
    heroDescription:
      "Transform your business into a powerful digital experience. We create modern websites that help businesses attract customers and grow online.",
    heroPrimaryCta: "START A PROJECT",
    heroSecondaryCta: "EXPLORE OUR SERVICES",
    servicesHeading: "WHAT WE DO",
    servicesSummary:
      "End-to-end digital architecture engineered for speed, clarity, and conversion.",
    whyUsHeadline: "YOUR BUSINESS DESERVES MORE THAN JUST A WEBSITE.",
    whyUsItems: [
      {
        number: "01",
        title: "BUILT FOR YOUR BUSINESS",
        description:
          "We understand your requirements and create websites around your business identity.",
      },
      {
        number: "02",
        title: "FAST DELIVERY",
        description:
          "From concept to launch, we focus on efficient development and quality execution.",
      },
      {
        number: "03",
        title: "SUPPORT THAT CONTINUES",
        description:
          "We stay connected to help your website remain updated and functional.",
      },
    ],
    processSteps: [
      {
        number: "01",
        title: "DISCOVER",
        description: "Understanding your business and objectives.",
      },
      {
        number: "02",
        title: "DESIGN",
        description: "Creating the visual identity and website experience.",
      },
      {
        number: "03",
        title: "DEVELOP",
        description: "Building and testing your website.",
      },
      {
        number: "04",
        title: "LAUNCH",
        description: "Publishing your website and supporting its growth.",
      },
    ],
    valuesItems: [
      {
        title: "STRATEGY-FIRST DESIGN.",
        description:
          "We understand local markets and craft messaging, pages, and calls-to-action that turn visitors into paying customers.",
      },
      {
        title: "SMALL TEAM. BIG OUTPUT.",
        description:
          "Focused on quality, speed, and real business results — direct collaboration with the people building your site.",
        highlight: true,
      },
      {
        title: "DAYS, NOT MONTHS.",
        description:
          "Get your website live within 5–10 business days through clear milestones and consistent communication.",
      },
      {
        title: "BUILT TO KEEP GROWING.",
        description:
          "Ongoing maintenance, SEO foundations, and scalable code so your website keeps bringing customers long after launch.",
      },
    ],
    footerClosingHeadline: "YOUR NEXT BIG MOVE STARTS ONLINE.",
    footerCopyright: "© 2026 FLUXIFYDEV. ALL RIGHTS RESERVED.",
    status: "Published",
  },
  settings: {
    siteTitle: "FLUXIFYDEV — Experimental Kinetic Typography Digital Agency",
    wordmark: "FLUXIFYDEV",
    metaDescription:
      "Creative digital agency in Kerala, India crafting kinetic, high-converting websites for ambitious businesses.",
    contactEmail: "nazalrahman14@gmail.com",
    phone: "+91 9207842646",
    whatsapp: "+91 9207842646",
    address: "Kerala, India",
    businessHoursWeekday: "9:00 AM – 6:00 PM",
    businessHoursSaturday: "10:00 AM – 4:00 PM",
    businessHoursSunday: "Closed",
    instagramUrl: "https://instagram.com",
    linkedinUrl: "https://linkedin.com",
  },
  monthlyInquiries: [
    { month: "JUL", count: 12 },
    { month: "AUG", count: 16 },
    { month: "SEP", count: 14 },
    { month: "OCT", count: 19 },
    { month: "NOV", count: 21 },
    { month: "DEC", count: 24, highlight: true },
  ],
  demandSplit: [
    { label: "Business Websites", percentage: 42 },
    { label: "Custom Web Apps", percentage: 29 },
    { label: "UI/UX & Kinetic Design", percentage: 17 },
    { label: "E-Commerce & SEO", percentage: 12 },
  ],
  visitorAnalytics: {
    totalUniqueVisitors: 0,
    totalPageViews: 0,
    knownVisitorIds: [],
    monthly: [],
    pageCounts: {},
  },
};
