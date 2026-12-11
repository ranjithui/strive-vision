// Strive Vision — what the tour guide says at each stop.
// Edit the words here; js/guide.js handles the walking, scrolling and speech bubble.
//
//   target: the element the page scrolls to
//   focus:  the element that glows while he talks about it (defaults to target; false for none)
//   x:      where he stands across the screen, 0 = far left, 1 = as far right as fits
//   more:   optional extra stops the visitor can pick from (e.g. one per service)

export const STOPS = [
  {
    target: '#top', focus: false, x: 0.12,
    title: 'Hi, welcome to Strive Vision!',
    text: "I'll be your guide. Give me two minutes and I'll walk you through what we do, how we work and how to start a project with us. You can skip ahead or leave any time.",
  },
  {
    target: '#services', focus: '#services .section-head', x: 0.7,
    title: 'Six services, one team',
    text: 'Marketing, websites and software, branding, video, AI automation and print, all planned together and run by one team. No juggling five agencies. Pick one to hear more, or carry on.',
    more: [
      { label: 'Digital Marketing', target: '#svc-marketing', focus: '#svc-marketing .svc-card', title: 'Digital Marketing',
        text: 'SEO, social media and performance ads on Google, Meta and LinkedIn. We run campaigns against cost per lead, so you pay for real customers, not just clicks.' },
      { label: 'Web & Software', target: '#svc-web', focus: '#svc-web .svc-card', title: 'Web & Software',
        text: 'Websites and online stores your team can update without calling us, plus custom web apps, portals, dashboards and mobile apps built around how your business already works.' },
      { label: 'Branding & Creative', target: '#svc-branding', focus: '#svc-branding .svc-card', title: 'Branding & Creative',
        text: 'Logo, colour, type and full brand guidelines, plus positioning and messaging, so people remember you and every touchpoint looks like one brand.' },
      { label: 'Video Production', target: '#svc-video', focus: '#svc-video .svc-card', title: 'Video Production',
        text: 'Brand films, product shoots, testimonials and reels. We handle it end to end: concept, script, shoot, edit, colour and sound, with our own crew and kit.' },
      { label: 'AI & Automation', target: '#svc-ai', focus: '#svc-ai .svc-card', title: 'AI & Automation',
        text: 'AI agents that answer customers and qualify leads, and automations that connect your CRM, forms, sheets and inboxes so data moves without copy and paste.' },
      { label: 'Print & Packaging', target: '#svc-print', focus: '#svc-print .svc-card', title: 'Print & Packaging',
        text: 'Boxes, labels, brochures, catalogues, stationery and event material, designed to match your brand and printed with proofing and quality checks.' },
    ],
  },
  {
    target: '#industries', focus: '#industries .section-head', x: 0.08,
    title: 'Industries we serve',
    text: 'Real estate, clinics, retail, education, manufacturing, finance, hospitality, consumer brands and startups. Each needs a different mix, so point at an industry on this map to see the services we usually bring to it.',
  },
  {
    target: '#process', focus: '#process .process-head', x: 0.62,
    title: 'How a project runs',
    text: 'Four steps: Discover, where we learn your business in a short workshop. Plan, one plan for every channel. Make, where our whole team builds side by side. Then Launch and grow, with a short report every week.',
  },
  {
    target: '#clients', focus: '#clients .clients-head', x: 0.15,
    title: 'Brands that grow with us',
    text: 'These are some of the businesses we work with, from education and jewellery to cosmetics and consulting.',
  },
  {
    target: '#work', focus: '#work .section-head', x: 0.66,
    title: 'Selected work',
    text: 'A few recent projects, each with the result it delivered. Use the filters to see work for the service you care about.',
  },
  {
    target: '#contact', focus: '#contact .section-head', x: 0.1, final: true,
    title: "That's the tour!",
    text: "When you're ready, tell us what you want to build. It takes under a minute, and the team replies within one working day with how we would approach it.",
  },
];

// ---------------------------------------------------------------------------
// The enquiry the guide collects at the end of the tour (or from "Start a project").
//
// endpoint: the Google Apps Script web app URL that saves enquiries to your Google Sheet.
//           Setup takes about 5 minutes: see integrations/google-sheets/README.md.
//           While it is empty, visitors finish by sending the enquiry on WhatsApp or email instead.
// {name} in a title or text is replaced with the visitor's first name.
// ---------------------------------------------------------------------------
export const ENQUIRY = {
  endpoint: '',
  whatsapp: '919629373640',
  email: 'hello@strivevision.com',

  questions: [
    { id: 'services', type: 'multi', required: true,
      title: 'What can we help you with?',
      text: 'Pick everything that applies. Not sure yet is fine too.',
      options: ['Digital Marketing', 'Web & Software', 'Branding & Creative', 'Video Production', 'AI & Automation', 'Print & Packaging', 'Not sure yet'] },
    { id: 'name', type: 'text', required: true, autocomplete: 'name', placeholder: 'Your name',
      title: "Great choice! What's your name?",
      text: 'So the team knows who to ask for.' },
    { id: 'phone', type: 'tel', required: true, autocomplete: 'tel', placeholder: '+91 98765 43210',
      title: 'Thanks, {name}. Best number to reach you?',
      text: 'WhatsApp works too. We only use it to reply about this project.' },
    { id: 'email', type: 'email', autocomplete: 'email', placeholder: 'you@company.com',
      title: 'And your email?',
      text: "Optional. Add it if you'd like our proposal by email." },
    { id: 'timeline', type: 'single', required: true,
      title: 'When would you like to start?',
      options: ['As soon as possible', 'Within a month', 'In 1–3 months', 'Just exploring'] },
    { id: 'details', type: 'textarea', placeholder: 'e.g. We are opening a second clinic in March and need a website and local ads.',
      title: 'Anything else we should know?',
      text: 'A line or two about your business or the project. Optional.' },
  ],

  review: { title: 'All set, {name}?', text: 'Check your details, then send. You can change anything before it goes.' },
  consent: 'Strive Vision may contact me about this enquiry.',
  sent: { title: 'Thank you, {name}!', text: 'Your enquiry is with our team. Someone will get back to you within one working day.' },
  fallback: { title: 'One last tap, {name}', text: 'Send your enquiry straight to our team on WhatsApp. Everything is already filled in.' },
};
