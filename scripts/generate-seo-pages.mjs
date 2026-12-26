import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://nexox.in';
const OG_IMAGE = `${SITE_URL}/projects/namo-hotels-travels-hospitality-suite.jpg`;
const AREA_SERVED = [
  'India',
  'United States',
  'United Kingdom',
  'United Arab Emirates',
  'Canada',
  'Australia',
];

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function layout({
  canonicalPath,
  title,
  description,
  eyebrow,
  h1,
  h1Accent,
  lead,
  breadcrumbName,
  breadcrumbParent = { name: 'Services', href: '/#services' },
  primaryCtaHref = '/#contact',
  primaryCtaLabel = 'Start a Project',
  secondaryCtaHref = '/work/namo-hotels-travels.html',
  secondaryCtaLabel = 'View Case Study',
  jsonLdGraph,
  bodyHtml,
  relatedLinks = [],
}) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;

  const relatedHtml = relatedLinks.length
    ? `
      <section class="sp-section" aria-labelledby="related-heading">
        <h2 id="related-heading">Explore more from NEXO X</h2>
        <div class="sp-related">
          ${relatedLinks
            .map((l) => `<a href="${l.href}"><span>${esc(l.label)}</span><span aria-hidden="true">→</span></a>`)
            .join('\n          ')}
        </div>
      </section>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="theme-color" content="#030305" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${canonicalUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="NEXO X" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${OG_IMAGE}" />
    <meta property="og:locale" content="en_US" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${OG_IMAGE}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="preconnect" href="https://api.fontshare.com" crossorigin />
    <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap" rel="stylesheet" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="/src/editorial-page.css" />
    <script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph }, null, 2)}
    </script>
  </head>
  <body>
    <header class="sp-header">
      <a href="/" class="sp-brand" aria-label="NEXO X home">NEXO <span>X</span></a>
      <nav class="sp-nav" aria-label="Primary">
        <a href="/#about">About</a>
        <a href="/#services">Services</a>
        <a href="/#works">Works</a>
        <a href="/#contact" class="sp-nav-cta">Start a Project</a>
      </nav>
    </header>

    <main class="sp-main">
      <nav class="sp-breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true">/</span>
        <a href="${breadcrumbParent.href}">${esc(breadcrumbParent.name)}</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${esc(breadcrumbName)}</span>
      </nav>

      <section class="sp-hero">
        <p class="sp-eyebrow">${esc(eyebrow)}</p>
        <h1 class="sp-title">${esc(h1)} <span class="sp-title-chrome">${esc(h1Accent)}</span></h1>
        <p class="sp-lead">${esc(lead)}</p>
        <div class="sp-actions">
          <a href="${primaryCtaHref}" class="sp-btn sp-btn-primary"${primaryCtaHref.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(primaryCtaLabel)}</a>
          <a href="${secondaryCtaHref}" class="sp-btn sp-btn-ghost"${secondaryCtaHref.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(secondaryCtaLabel)}</a>
        </div>
      </section>

      ${bodyHtml}
      ${relatedHtml}

      <section class="sp-cta-band" aria-labelledby="cta-heading">
        <h2 id="cta-heading">Have a project in mind?</h2>
        <p>NEXO X partners with founders, hospitality brands, and established companies across India, the United States, the United Kingdom, UAE, Canada, and Australia.</p>
        <div class="sp-actions">
          <a href="/#contact" class="sp-btn sp-btn-primary">Start a Project</a>
          <a href="https://wa.me/917378269367" target="_blank" rel="noopener noreferrer" class="sp-btn sp-btn-ghost">WhatsApp +91 7378269367</a>
          <a href="mailto:senveerraj702@gmail.com" class="sp-btn sp-btn-ghost">senveerraj702@gmail.com</a>
        </div>
      </section>
    </main>

    <footer class="sp-footer">
      <div class="sp-footer-inner">
        <span>© 2026 NEXO X. All Rights Reserved.</span>
        <div class="sp-footer-links">
          <a href="/">Home</a>
          <a href="/#services">Services</a>
          <a href="/work/namo-hotels-travels.html">Namo Hotels Case Study</a>
          <a href="mailto:senveerraj702@gmail.com">senveerraj702@gmail.com</a>
          <a href="https://www.linkedin.com/in/veerraj-sen-811265328/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </div>
    </footer>
  </body>
</html>
`;
}

function buildFaqHtml(faqs) {
  return `
      <section class="sp-section" aria-labelledby="faq-heading">
        <h2 id="faq-heading">Frequently Asked Questions</h2>
        <div class="sp-faq-list">
          ${faqs
            .map(
              (f) => `<details class="sp-faq-item">
            <summary>${esc(f.q)}</summary>
            <p>${esc(f.a)}</p>
          </details>`
            )
            .join('\n          ')}
        </div>
      </section>`;
}

const ALL_SERVICE_LINKS = [
  { href: '/services/website-design-development.html', label: 'Website Design & Development' },
  { href: '/services/3d-website-development.html', label: '3D Website Development' },
  { href: '/services/ecommerce-development.html', label: 'E-commerce Development' },
  { href: '/services/digital-marketing-seo.html', label: 'Digital Marketing & SEO' },
  { href: '/services/ai-solutions.html', label: 'AI Solutions' },
  { href: '/services/custom-software-development.html', label: 'Custom Software Development' },
];

const SERVICE_PAGES = [
  {
    file: 'services/website-design-development.html',
    name: 'Website Design & Development',
    title: 'Website Design & Development | NEXO X Studio',
    description:
      'Custom website design and web development for ambitious businesses in India, US, UK, UAE, Canada and Australia. Fast, responsive, search-ready websites by NEXO X.',
    eyebrow: 'Service · Web Design & Engineering',
    h1: 'Custom Website Design &',
    h1Accent: 'Development.',
    lead: 'As a premium website design agency working with clients in India and worldwide, NEXO X builds fast, responsive websites structured around clarity, brand positioning, and real enquiries.',
    overviewTitle: 'Built for credibility, clarity, and conversion',
    overviewText:
      'Modern buyers evaluate a business within seconds of landing on its homepage. We combine intentional visual direction with clean, semantic frontend engineering and reliable backend integration so your site works effortlessly across desktop, tablet, and mobile.',
    benefits: [
      { title: 'Distinctive brand identity', text: 'Custom layouts and typography tailored to your business instead of recycled templates.' },
      { title: 'Responsive across every screen', text: 'Tested grid proportions, readable type scales, and accessible navigation on mobile and desktop.' },
      { title: 'Search-ready technical foundation', text: 'Semantic HTML, clean heading hierarchy, canonical URLs, metadata, and structured data baked in.' },
      { title: 'Reliable enquiry capture', text: 'Validated contact flows backed by secure server-side APIs and database storage where needed.' },
    ],
    deliverables: [
      'Information architecture & content flow',
      'Custom UI design & responsive typography system',
      'Frontend engineering & performance optimization',
      'Optional Node.js, Express.js & Supabase backend setup',
      'On-page SEO, sitemap & Search Console readiness',
    ],
    faqs: [
      {
        q: 'Do you work with international clients outside India?',
        a: 'Yes. NEXO X works remotely in English with founders, hospitality brands, and companies across India, the United States, the United Kingdom, UAE, Canada, and Australia.',
      },
      {
        q: 'Can you connect my website to a backend database and email notifications?',
        a: 'Yes. As demonstrated on NEXO X and Namo Hotels & Travels, we build secure Node.js and Express.js APIs paired with Supabase databases and transactional email notifications.',
      },
      {
        q: 'Are websites mobile-friendly and structured for SEO?',
        a: 'Every website we ship uses responsive layouts, clean heading structure, semantic markup, descriptive alt text, and technical SEO essentials from day one.',
      },
    ],
  },
  {
    file: 'services/3d-website-development.html',
    name: '3D Website Development',
    title: '3D Website Development & Interactive WebGL | NEXO X',
    description:
      'Interactive 3D web experiences and custom WebGL websites crafted with Three.js. Stand out online with smooth, responsive 3D storytelling from NEXO X.',
    eyebrow: 'Service · Real-Time 3D & WebGL',
    h1: 'Interactive 3D Website',
    h1Accent: 'Development.',
    lead: 'We build bespoke 3D website experiences powered by Three.js and WebGL—designed to elevate product launches, brand flagships, and creative studio sites without sacrificing usability.',
    overviewTitle: 'Purposeful 3D that strengthens your story',
    overviewText:
      '3D should clarify and elevate your brand, never slow visitors down or overwhelm the message. We craft custom procedural geometry, realistic studio lighting, smooth scroll choreography, and subtle pointer interaction that stay responsive on modern devices.',
    benefits: [
      { title: 'Memorable first impressions', text: 'Custom real-time visuals differentiate ambitious brands in crowded digital markets.' },
      { title: 'Realistic materials & lighting', text: 'Studio-style reflection maps, PBR metals, and restrained bloom tuned for clarity.' },
      { title: 'Smooth interactive response', text: 'Damped pointer tilt, scroll-linked motion, and respectful reduced-motion accessibility.' },
      { title: 'Graceful fallbacks', text: 'Pause/Play motion controls and fallback visuals keep content accessible if WebGL is unavailable.' },
    ],
    deliverables: [
      'Custom Three.js scene design & procedural geometry',
      'Lighting, reflections & PBR material calibration',
      'Scroll-linked & pointer-reactive interaction systems',
      'Responsive camera framing for desktop and mobile',
      'Reduced-motion support & asset optimization',
    ],
    faqs: [
      {
        q: 'Will a 3D website work smoothly on mobile phones?',
        a: 'We clamp pixel ratios, tune geometry and post-processing carefully, adjust camera framing for compact screens, and provide graceful fallbacks so visitors always have a smooth experience.',
      },
      {
        q: 'Can you see a live example of NEXO X’s 3D work?',
        a: 'Yes—the NEXO X homepage features our custom Three.js interlocking metallic X sculpture with procedural studio reflections, scroll choreography, and mouse response.',
      },
      {
        q: 'Does 3D hurt search engine visibility?',
        a: 'Not when structured properly. We render real, crawlable semantic HTML headings, copy, and metadata alongside the 3D canvas so search engines index the full page cleanly.',
      },
    ],
  },
  {
    file: 'services/ecommerce-development.html',
    name: 'E-commerce Development',
    title: 'E-commerce Website Development | NEXO X Studio',
    description:
      'Modern e-commerce website development built for smooth browsing, clear product presentation, and dependable checkout flows for businesses in India and globally.',
    eyebrow: 'Service · Online Commerce',
    h1: 'Custom E-commerce',
    h1Accent: 'Development.',
    lead: 'We design and develop online stores and digital shopping experiences that make product discovery effortless, communicate brand quality, and guide buyers clearly from browsing to purchase.',
    overviewTitle: 'Structured storefronts built to scale cleanly',
    overviewText:
      'Whether launching a focused boutique catalog or upgrading an existing storefront, we organize navigation, product detail layouts, mobile usability, and technical SEO so customers find what they need quickly on any device.',
    benefits: [
      { title: 'Clean merchandising layouts', text: 'Editorial product photography and clear pricing hierarchy that earn buyer trust.' },
      { title: 'Mobile-first shopping flow', text: 'Touch-friendly navigation, filters, and streamlined cart and enquiry journeys.' },
      { title: 'Search-friendly catalog architecture', text: 'Descriptive product titles, clean URLs, and crawlable category structures.' },
      { title: 'Reliable backend foundations', text: 'Flexible integration options for order management, databases, and notifications.' },
    ],
    deliverables: [
      'Storefront UX architecture & product page templates',
      'Responsive catalog, collection & detail design',
      'Mobile shopping & checkout flow refinement',
      'SEO metadata, alt text & performance tuning',
      'Post-launch handover & deployment setup',
    ],
    faqs: [
      {
        q: 'Can NEXO X build an online store tailored to my brand identity?',
        a: 'Yes. Every storefront is designed around your visual identity, product photography, and customer journey rather than forcing a generic layout.',
      },
      {
        q: 'Do you support businesses selling to international customers?',
        a: 'We design clear, English-first storefronts suitable for audiences across India, the US, UK, UAE, Canada, and Australia.',
      },
      {
        q: 'How do we discuss scope and budget for an e-commerce project?',
        a: 'Use the enquiry form on the homepage or message us directly on WhatsApp to share your catalog size, target regions, and preferred launch timeline.',
      },
    ],
  },
  {
    file: 'services/digital-marketing-seo.html',
    name: 'Digital Marketing & SEO',
    title: 'SEO & Digital Marketing Services | NEXO X Studio',
    description:
      'Technical SEO, brand identity, and strategic digital marketing services helping businesses improve search visibility and online brand clarity across India and worldwide.',
    eyebrow: 'Service · Search & Growth',
    h1: 'Digital Marketing &',
    h1Accent: 'SEO Services.',
    lead: 'We pair clean technical SEO and clear brand positioning with focused digital campaigns so the right business buyers discover your website and understand what sets you apart.',
    overviewTitle: 'Visibility grounded in technical fundamentals',
    overviewText:
      'Sustainable search growth starts with crawlable site architecture, honest metadata, useful service pages, and clear messaging—not keyword stuffing or vanity promises. We help businesses strengthen both organic discoverability and brand presentation.',
    benefits: [
      { title: 'Technical SEO hygiene', text: 'Clean sitemaps, robots.txt, canonical URLs, heading structure, and valid Schema.org markup.' },
      { title: 'Intent-driven page structure', text: 'Dedicated, genuinely helpful service and case-study pages aligned with real buyer queries.' },
      { title: 'Consistent brand positioning', text: 'Cohesive typography, messaging, and visual tone across web and social channels.' },
      { title: 'Focused campaign support', text: 'Strategic digital campaigns and social media management aligned with business goals.' },
    ],
    deliverables: [
      'Technical SEO audit & crawlability fixes',
      'XML sitemap, robots.txt & canonical setup',
      'Schema.org structured data implementation',
      'Service page copy structure & Google Search Console setup',
      'Digital campaign & social content direction',
    ],
    faqs: [
      {
        q: 'Do you guarantee #1 rankings on Google?',
        a: 'No honest agency can guarantee search rankings. We focus on solid technical SEO, clear content architecture, performance, and authentic brand signals that give your site a strong long-term foundation.',
      },
      {
        q: 'Can you optimize an existing website for SEO?',
        a: 'Yes. We audit existing metadata, canonical tags, internal links, page speed, structured data, and mobile usability, then implement prioritized improvements.',
      },
      {
        q: 'Do you help with Google Search Console setup?',
        a: 'Yes. We prepare verification files, clean XML sitemaps, and indexable pages ready for direct submission in Google Search Console.',
      },
    ],
  },
  {
    file: 'services/ai-solutions.html',
    name: 'AI Solutions',
    title: 'AI Solutions & Intelligent Automation | NEXO X Studio',
    description:
      'Custom AI-powered applications, intelligent workflow automation, and practical AI integrations built around real business requirements by NEXO X.',
    eyebrow: 'Service · Applied AI',
    h1: 'AI Solutions &',
    h1Accent: 'Automation.',
    lead: 'We design practical AI-powered web applications, workflow automations, and API integrations that reduce repetitive work and fit cleanly into your existing business operations.',
    overviewTitle: 'Practical automation over hype',
    overviewText:
      'Effective AI solutions start from a concrete operational bottleneck—not a buzzword. We scope each workflow carefully, design clear human-in-the-loop controls, and integrate securely using server-side architecture so API keys never leak to browsers.',
    benefits: [
      { title: 'Workflow efficiency', text: 'Streamline repetitive intake, sorting, summarization, and internal routing steps.' },
      { title: 'Secure server-side architecture', text: 'All credentials and API calls stay safely on protected backend endpoints.' },
      { title: 'Clean user interfaces', text: 'Thoughtful web interfaces make AI tools straightforward for teams and customers.' },
      { title: 'Scoped to real goals', text: 'Focused implementations built around measurable business needs and maintainability.' },
    ],
    deliverables: [
      'Use-case discovery & technical feasibility planning',
      'Backend API & third-party AI integration design',
      'Custom web interface & workflow controls',
      'Input validation, error handling & safe rate limiting',
      'Deployment & operational documentation',
    ],
    faqs: [
      {
        q: 'Are API keys kept safe in AI web applications?',
        a: 'Yes. Secret keys are stored exclusively in server-side environment variables and never exposed inside frontend JavaScript bundles.',
      },
      {
        q: 'Can AI features be added to an existing website?',
        a: 'Yes. We can connect new AI workflows behind a Node.js and Express.js API layer without rebuilding your entire frontend.',
      },
      {
        q: 'How do we decide whether AI is the right fit for our idea?',
        a: 'Share your workflow or goal through the enquiry form and we will review honestly whether AI adds meaningful value or if simpler automation works better.',
      },
    ],
  },
  {
    file: 'services/custom-software-development.html',
    name: 'Custom Software Development',
    title: 'Custom Software & Web Application Development | NEXO X',
    description:
      'Tailored web applications, admin dashboards, APIs, and database-backed software solutions built with Node.js, Express.js and Supabase by NEXO X.',
    eyebrow: 'Service · Engineering & Systems',
    h1: 'Custom Software',
    h1Accent: 'Development.',
    lead: 'When off-the-shelf tools fall short, NEXO X builds tailored web applications, secure backend APIs, and internal dashboards engineered around how your business actually operates.',
    overviewTitle: 'Clean, maintainable full-stack engineering',
    overviewText:
      'From validated enquiry management systems and admin consoles to client-facing web platforms, we prioritize strict data security, clear database schemas, readable code, and dependable cloud deployment.',
    benefits: [
      { title: 'Tailored to your workflow', text: 'Purpose-built screens, statuses, search, and controls matching your daily operations.' },
      { title: 'Security by default', text: 'Row Level Security, strict input validation, rate limiting, and server-side authentication.' },
      { title: 'Modern cloud deployment', text: 'Clean separation between frontend, API server, and managed PostgreSQL databases.' },
      { title: 'Transparent architecture', text: 'Well-documented schemas, environment templates, and straightforward maintenance.' },
    ],
    deliverables: [
      'Data model & Supabase PostgreSQL schema with RLS',
      'Node.js & Express.js REST API development',
      'Password-protected admin dashboards & management UIs',
      'Transactional email & third-party service integrations',
      'Production deployment guidance for Vercel & Render',
    ],
    faqs: [
      {
        q: 'What backend stack do you actively deploy in production?',
        a: 'Both NEXO X and Namo Hotels & Travels use Node.js and Express.js APIs connected to Supabase PostgreSQL databases, with cloud hosting on Render and Vercel.',
      },
      {
        q: 'How is business data protected in custom web apps?',
        a: 'We enable Supabase Row Level Security, isolate secret service-role keys strictly on the server, validate all inputs, and protect admin endpoints with HttpOnly signed sessions.',
      },
      {
        q: 'Can you build an internal dashboard to manage leads or requests?',
        a: 'Yes—NEXO X runs its own custom password-protected enquiry management console with search, status filters, live updates, and truthful email delivery tracking.',
      },
    ],
  },
];

// Generate all 6 service pages
fs.mkdirSync('services', { recursive: true });
for (const svc of SERVICE_PAGES) {
  const canonicalUrl = `${SITE_URL}/${svc.file}`;
  const related = ALL_SERVICE_LINKS.filter((l) => l.href !== `/${svc.file}`).slice(0, 3);
  const bodyHtml = `
      <section class="sp-section">
        <h2>${esc(svc.overviewTitle)}</h2>
        <p>${esc(svc.overviewText)}</p>
        <div class="sp-grid-2">
          ${svc.benefits
            .map(
              (b) => `<div class="sp-card">
            <h3>${esc(b.title)}</h3>
            <p>${esc(b.text)}</p>
          </div>`
            )
            .join('\n          ')}
        </div>
      </section>

      <section class="sp-section">
        <h2>What is included</h2>
        <ul class="sp-tags">
          ${svc.deliverables.map((d) => `<li>${esc(d)}</li>`).join('\n          ')}
        </ul>
      </section>

      ${buildFaqHtml(svc.faqs)}
  `;

  const jsonLdGraph = [
    {
      '@type': 'Service',
      name: svc.name,
      description: svc.description,
      url: canonicalUrl,
      provider: {
        '@type': 'Organization',
        name: 'NEXO X',
        url: SITE_URL,
      },
      areaServed: AREA_SERVED.map((name) => ({ '@type': 'Country', name })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE_URL}/#services` },
        { '@type': 'ListItem', position: 3, name: svc.name, item: canonicalUrl },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: svc.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];

  const html = layout({
    canonicalPath: `/${svc.file}`,
    title: svc.title,
    description: svc.description,
    eyebrow: svc.eyebrow,
    h1: svc.h1,
    h1Accent: svc.h1Accent,
    lead: svc.lead,
    breadcrumbName: svc.name,
    jsonLdGraph,
    bodyHtml,
    relatedLinks: related,
  });

  fs.writeFileSync(path.resolve(svc.file), html, 'utf8');
  console.log('Generated:', svc.file);
}

// Generate standalone SEO-optimized Namo Hotels & Travels case study page
fs.mkdirSync('work', { recursive: true });
const namoCanonical = `${SITE_URL}/work/namo-hotels-travels.html`;
const namoFaqs = [
  {
    q: 'What kind of platform is Namo Hotels & Travels?',
    a: 'Namo Hotels & Travels is a travel and hospitality web platform designed to showcase accommodations and travel services with a clear, modern user experience.',
  },
  {
    q: 'Which technologies power Namo Hotels & Travels?',
    a: 'The frontend is deployed on Vercel, paired with a Node.js and Express.js backend hosted on Render and a Supabase database.',
  },
  {
    q: 'Where can I view the live project?',
    a: 'The live platform is publicly accessible at https://namohotelandtravel.com.',
  },
];

const namoHtml = layout({
  canonicalPath: '/work/namo-hotels-travels.html',
  title: 'Namo Hotels & Travels Case Study | NEXO X Portfolio',
  description:
    'Case study of Namo Hotels & Travels — a travel and hospitality website built with a Vercel frontend, Node.js and Express.js backend on Render, and Supabase database.',
  eyebrow: 'Selected Work · Travel & Hospitality',
  h1: 'Namo Hotels &',
  h1Accent: 'Travels.',
  lead: 'A digital platform designed to showcase hospitality and travel services with a modern, clear user experience—deployed live at namohotelandtravel.com.',
  breadcrumbName: 'Namo Hotels & Travels',
  breadcrumbParent: { name: 'Selected Works', href: '/#works' },
  primaryCtaHref: 'https://namohotelandtravel.com',
  primaryCtaLabel: 'Visit Live Website ↗',
  secondaryCtaHref: '/#contact',
  secondaryCtaLabel: 'Start a Similar Project',
  jsonLdGraph: [
    {
      '@type': 'CreativeWork',
      name: 'Namo Hotels & Travels Website',
      url: namoCanonical,
      sameAs: 'https://namohotelandtravel.com',
      description:
        'A digital platform designed to showcase hospitality and travel services with a modern user experience, powered by Vercel, Node.js, Express.js, Render, and Supabase.',
      creator: {
        '@type': 'Organization',
        name: 'NEXO X',
        url: SITE_URL,
      },
      image: OG_IMAGE,
      genre: 'Travel & Hospitality Website',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Selected Works', item: `${SITE_URL}/#works` },
        { '@type': 'ListItem', position: 3, name: 'Namo Hotels & Travels', item: namoCanonical },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: namoFaqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ],
  bodyHtml: `
      <figure class="sp-figure">
        <img
          src="/projects/namo-hotels-travels-hospitality-suite.jpg"
          alt="Minimalist dark stone hospitality suite overlooking misty mountains — editorial preview for Namo Hotels & Travels"
          width="1376"
          height="768"
        />
        <figcaption>Editorial visual direction representing the calm hospitality atmosphere of Namo Hotels &amp; Travels.</figcaption>
      </figure>

      <section class="sp-section">
        <h2>Verified System Architecture</h2>
        <dl class="sp-meta-row">
          <div class="sp-meta-item">
            <dt>Frontend Hosting</dt>
            <dd>Vercel</dd>
          </div>
          <div class="sp-meta-item">
            <dt>Backend API</dt>
            <dd>Node.js + Express.js</dd>
          </div>
          <div class="sp-meta-item">
            <dt>Database</dt>
            <dd>Supabase</dd>
          </div>
          <div class="sp-meta-item">
            <dt>Backend Hosting</dt>
            <dd>Render</dd>
          </div>
        </dl>
      </section>

      <section class="sp-section">
        <h2>Project Breakdown</h2>
        <div class="sp-grid-2">
          <div class="sp-card">
            <h3>Project Purpose</h3>
            <p>Namo Hotels &amp; Travels needed a clear, modern digital platform to present its hospitality offerings and travel services online in a calm, easy-to-navigate environment.</p>
          </div>
          <div class="sp-card">
            <h3>Design Challenge</h3>
            <p>Travel and hospitality visitors expect effortless clarity across stays, services, and inquiries while feeling the quality and warmth of the brand from the first screen.</p>
          </div>
          <div class="sp-card">
            <h3>Approach &amp; Decisions</h3>
            <p>We structured the experience around generous editorial spacing, clear visual hierarchy, and intuitive navigation supported by a separated frontend, API, and database stack.</p>
          </div>
          <div class="sp-card">
            <h3>Solution &amp; Outcome</h3>
            <p>A live production web platform at namohotelandtravel.com pairing a Vercel-deployed frontend with a Node.js and Express.js backend on Render and Supabase database management.</p>
          </div>
        </div>
      </section>

      ${buildFaqHtml(namoFaqs)}
  `,
  relatedLinks: [
    { href: '/services/website-design-development.html', label: 'Website Design & Development' },
    { href: '/services/custom-software-development.html', label: 'Custom Software Development' },
    { href: '/services/digital-marketing-seo.html', label: 'Digital Marketing & SEO' },
  ],
});

fs.writeFileSync(path.resolve('work/namo-hotels-travels.html'), namoHtml, 'utf8');
console.log('Generated: work/namo-hotels-travels.html');

