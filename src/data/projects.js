/**
 * NEXO X — Selected Works data source.
 * Swap preview images in /public/projects/ with real website screenshots anytime,
 * and add the liveUrl or exact technologies array when ready.
 */
export const PROJECTS = [
  {
    id: 'namo-hotels-travels',
    index: '01',
    status: 'FEATURED CASE STUDY',
    title: 'NAMO HOTELS & TRAVELS',
    category: 'Travel & Hospitality Website',
    shortDescription:
      'A digital platform designed to showcase hospitality and travel services with a modern user experience.',
    previewNote: 'Live property photography — The Kushal Bagh Palace',
    heroImage: 'https://www.namohotelandtravel.com/images/kushal-bagh-palace.jpg',
    secondaryImage: 'https://www.namohotelandtravel.com/images/kushal-bagh-palace.jpg',
    gallery: [
      {
        src: 'https://www.namohotelandtravel.com/images/kushal-bagh-palace.jpg',
        alt: 'The Kushal Bagh Palace by Namo Hotels & Travels illuminated at twilight with pool reflection',
        caption: '01 — The Kushal Bagh Palace, flagship property from namohotelandtravel.com',
      },
    ],
    liveUrl: 'https://namohotelandtravel.com',
    technologies: [
      'Vercel',
      'Node.js',
      'Express.js',
      'Supabase',
      'Render',
    ],
    architecture: [
      { layer: 'Frontend', value: 'Deployed on Vercel' },
      { layer: 'Backend', value: 'Node.js + Express.js' },
      { layer: 'Database', value: 'Supabase' },
      { layer: 'Backend Hosting', value: 'Render' },
    ],
    caseStudy: {
      overview:
        'Namo Hotels & Travels required a clear, modern digital platform to present its hospitality offerings and travel services in a calm, refined online environment.',
      challenge:
        'Travel and hospitality visitors expect effortless clarity across stays, services, and inquiries while still feeling the atmosphere and quality of the brand from the first screen.',
      approach:
        'We structured the experience around generous editorial spacing, intuitive navigation paths, and visual storytelling supported by a separated frontend, backend API, and database architecture.',
      solution:
        'A live web platform pairing a Vercel-deployed frontend with a Node.js and Express.js backend hosted on Render, connected to Supabase for database management.',
      outcome:
        'A live production platform accessible at namohotelandtravel.com, providing a clean, maintainable foundation for hospitality showcases and travel service discovery.',
    },
  },
];
