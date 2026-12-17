import { addDays, format } from "date-fns";
import type {
  SiteMedia,
  SitePackage,
  SitePackageContent,
  SitePages,
  SiteService,
  Website,
} from "@/domain/types";

/**
 * Demo website content, rewritten from the 2026 audit of mepsabiotravel.com.
 * Prices are illustrative. No 2020 fares or unverified visa rules.
 */
const media: SiteMedia[] = [
  ["coron-dock", "MEP travelers on a wooden dock beside a Coron lagoon", ["palawan", "group"]],
  ["coron-group", "A tour group in life vests on a boat in Coron", ["palawan", "group"]],
  ["big-lagoon", "Big Lagoon, El Nido, between limestone cliffs", ["palawan", "poster"]],
  ["kayangan-lake", "Kayangan Lake viewpoint, Coron", ["palawan", "poster"]],
  ["boracay-paraw", "Paraw sailboat at sunset, Boracay", ["boracay", "poster"]],
  ["boracay-walkers", "Travelers on water bikes off Boracay", ["boracay", "poster"]],
  ["chocolate-hills", "The Chocolate Hills of Bohol", ["bohol", "poster"]],
  ["siargao-sugba", "Sugba Lagoon, Siargao", ["siargao", "poster"]],
  ["siargao-tidal-pool", "Magpupungko tidal pool, Siargao", ["siargao", "poster"]],
  ["batanes-basco", "Basco Lighthouse above the coast, Batanes", ["batanes", "poster"]],
  ["ilocos-crisologo", "Calle Crisologo at dusk, Vigan", ["ilocos", "poster"]],
  ["ilocos-bantay", "Bantay Church bell tower, Ilocos Sur", ["ilocos", "poster"]],
  ["tokyo-street", "Neon-lit shopping street in Tokyo at night", ["japan", "stock"]],
  ["hongkong-neon", "Neon signs over a Hong Kong street", ["hong kong", "stock"]],
  ["yacht", "Private yacht cruising on open water", ["yacht", "stock"]],
  ["helicopter", "Charter helicopter on a helipad", ["helicopter", "stock"]],
  ["passport", "Traveler holding a passport", ["visa", "passport", "stock"]],
  ["visa-stamps", "Passport pages with visa stamps", ["visa", "stock"]],
  ["event-stage", "Live band performing at a corporate event", ["mice", "event"]],
  ["team-building", "Team-building games on a lawn", ["mice", "group"]],
  ["bus", "Red tourist coach", ["land", "vehicle"]],
  ["van", "Premium passenger van", ["land", "vehicle"]],
  ["suitcases", "Stacked suitcases with a plane taking off", ["air"]],
].map(([id, alt, tags]) => ({
  id: id as string,
  src: `/site-media/${id}.jpg`,
  alt: alt as string,
  tags: tags as string[],
}));

const stdInclusions = [
  "Hotel accommodation, twin sharing",
  "Daily breakfast",
  "Airport or port transfers",
  "Tours listed in the itinerary",
  "Travel insurance",
];
const stdExclusions = [
  "Airfare unless stated",
  "Personal expenses",
  "Environmental and terminal fees",
];

function packages(date: (offset: number) => string): SitePackage[] {
  const items: (Partial<SitePackageContent> & {
    id: string;
    published?: boolean;
    archived?: boolean;
  })[] = [
    {
      id: "sp1",
      title: "El Nido Island Days",
      destination: "El Nido, Palawan",
      durationLabel: "4D3N",
      summary:
        "Lagoons, white-sand beaches and island hopping on Bacuit Bay, with transfers and tours arranged for you.",
      startingPriceCentavos: 2200000,
      imageIds: ["big-lagoon", "coron-dock", "kayangan-lake"],
      highlights: ["Big and Small Lagoon by kayak", "Island-hopping Tour A", "Sunset at Las Cabanas"],
      itinerary: [
        "Arrive in El Nido · hotel check-in",
        "Island-hopping Tour A · lagoons and beaches",
        "Free day or optional Tour C",
        "Check-out · transfer for your flight home",
      ],
      featured: true,
      operationalPackageId: "pkg5",
    },
    {
      id: "sp2",
      title: "Boracay Beach Retreat",
      destination: "Boracay, Aklan",
      durationLabel: "4D3N",
      summary:
        "Unhurried days on White Beach with a paraw sunset sail and an island-hopping tour.",
      startingPriceCentavos: 1800000,
      imageIds: ["boracay-paraw", "boracay-walkers"],
      highlights: ["Paraw sunset sail", "Island hopping with lunch", "Beachfront hotel"],
      itinerary: [
        "Arrive via Caticlan · hotel check-in",
        "Island hopping and snorkeling",
        "Free day on White Beach · paraw sunset sail",
        "Check-out and transfer",
      ],
      featured: true,
      operationalPackageId: "pkg6",
    },
    {
      id: "sp3",
      title: "Tokyo–Osaka Highlights",
      destination: "Japan",
      region: "International",
      durationLabel: "6D5N",
      summary:
        "Two cities in one trip: Tokyo's neighborhoods, a Mt. Fuji day trip, then Osaka and Kyoto. Visa assistance available.",
      startingPriceCentavos: 5500000,
      imageIds: ["tokyo-street"],
      highlights: ["Mt. Fuji and Lake Kawaguchiko", "Dotonbori evening", "Fushimi Inari, Kyoto"],
      itinerary: [
        "Arrive in Tokyo · transfer and check-in",
        "Tokyo city tour · Asakusa, Shibuya, Meiji Shrine",
        "Mt. Fuji day trip",
        "Train to Osaka · Dotonbori",
        "Kyoto day trip",
        "Transfer to the airport",
      ],
      inclusions: ["Round-trip economy airfare", ...stdInclusions],
      exclusions: ["Japan visa fee", "Personal expenses"],
      featured: true,
      operationalPackageId: "pkg1",
    },
    {
      id: "sp4",
      title: "Bohol Countryside",
      destination: "Bohol",
      durationLabel: "3D2N",
      summary:
        "The Chocolate Hills, tarsiers, a Loboc River lunch cruise and Panglao's beaches.",
      startingPriceCentavos: 1250000,
      imageIds: ["chocolate-hills"],
      highlights: ["Chocolate Hills", "Tarsier sanctuary", "Loboc River lunch cruise"],
      itinerary: [
        "Arrive in Panglao · check-in",
        "Countryside tour · Chocolate Hills, Loboc, tarsiers",
        "Morning at the beach · transfer to the airport",
      ],
    },
    {
      id: "sp5",
      title: "Hong Kong Escape",
      destination: "Hong Kong",
      region: "International",
      durationLabel: "4D3N",
      summary:
        "City lights, harbor views and a free day for shopping or a theme park.",
      startingPriceCentavos: 2800000,
      imageIds: ["hongkong-neon"],
      highlights: ["Victoria Peak", "Harbor night views", "Free day for a theme park"],
      itinerary: [
        "Arrive · hotel check-in",
        "City tour · Victoria Peak and harbor",
        "Free day",
        "Transfer to the airport",
      ],
      inclusions: ["Round-trip economy airfare", ...stdInclusions],
      operationalPackageId: "pkg3",
    },
    {
      id: "sp6",
      title: "Siargao Surf & Lagoons",
      destination: "Siargao",
      durationLabel: "4D3N",
      summary:
        "Island hopping, Sugba Lagoon and the Magpupungko tidal pools, with time for a surf lesson.",
      startingPriceCentavos: 1650000,
      imageIds: ["siargao-sugba", "siargao-tidal-pool"],
      highlights: ["Sugba Lagoon", "Magpupungko tidal pools", "Three-island hop"],
      itinerary: [
        "Arrive · check-in",
        "Three-island hopping",
        "Sugba Lagoon and Magpupungko",
        "Transfer to the airport",
      ],
    },
    {
      // Draft only: shows that unpublished work stays off the website.
      id: "sp7",
      title: "Batanes Heritage Trail",
      destination: "Batanes",
      durationLabel: "4D3N",
      summary:
        "Rolling hills, stone houses and the Basco Lighthouse. Flights are limited, so book early.",
      startingPriceCentavos: 3200000,
      imageIds: ["batanes-basco"],
      highlights: ["Basco Lighthouse", "Vayang Rolling Hills", "Sabtang Island stone houses"],
      itinerary: ["Arrive in Basco · North Batan tour", "South Batan tour", "Sabtang Island", "Fly home"],
      published: false,
    },
    {
      // Ended offer: shows that expired packages leave the website on their own.
      id: "sp8",
      title: "Ilocos Heritage Weekend",
      destination: "Ilocos Norte and Sur",
      durationLabel: "3D2N",
      summary: "Vigan's Calle Crisologo, Bantay bell tower and Paoay Church.",
      startingPriceCentavos: 1100000,
      imageIds: ["ilocos-crisologo", "ilocos-bantay"],
      highlights: ["Calle Crisologo", "Bantay bell tower", "Paoay Church"],
      itinerary: ["Vigan heritage tour", "Laoag and Paoay", "Return to Manila"],
      validFrom: date(-60),
      validUntil: date(-3),
    },
  ];
  return items.map(({ id, published = true, archived, ...c }, i) => {
    const content: SitePackageContent = {
      title: "",
      destination: "",
      region: "Domestic",
      durationLabel: "",
      summary: "",
      imageIds: [],
      highlights: [],
      itinerary: [],
      inclusions: stdInclusions,
      exclusions: stdExclusions,
      featured: false,
      order: i + 1,
      ...c,
    };
    const at = `${date(-5)}T09:00:00.000Z`;
    return {
      id,
      draft: content,
      ...(published && {
        published: structuredClone(content),
        publishedAt: at,
        publishedBy: "a1",
      }),
      ...(archived && { archived }),
      updatedAt: at,
    };
  });
}

const services: SiteService[] = [
  ["tours", "Tour packages", "Ready-made and custom trips around the Philippines and abroad.", "Pick one of our packages or tell us where you want to go. We arrange hotels, tours and transfers around your dates and budget.", "coron-group", "Plan my trip"],
  ["air", "Air ticketing", "Domestic and international flights, compared for you.", "Tell us your route and dates. We send flight options with times and fares so you can choose before anything is booked.", "suitcases", "Ask for flight options"],
  ["hotel", "Hotel accommodation", "Rooms that fit your trip, group and budget.", "From beach resorts to city hotels, we check rates and availability and confirm before you pay.", "kayangan-lake", "Request a hotel quote"],
  ["visa", "Visa assistance", "Help preparing and lodging your visa application.", "We guide you through the requirements, check your documents and help schedule your appointment. The embassy decides on every application.", "visa-stamps", "Ask about a visa"],
  ["passport", "Passporting", "Guidance for new and renewed Philippine passports.", "We help you prepare your documents and book a DFA appointment.", "passport", "Ask about passports"],
  ["land", "Land tours & transportation", "Vans and coaches with drivers for tours and events.", "Airport pickups, provincial tours and event shuttles. Tell us your group size and route.", "bus", "Request a vehicle"],
  ["mice", "MICE & corporate events", "Meetings, incentive trips, conferences and team building.", "We plan company outings and events end to end: venue, transport, program and accommodation for the whole group.", "team-building", "Plan a company event"],
  ["yacht", "Yacht rental", "Private yacht charters for celebrations and getaways.", "Charters for birthdays, proposals and company guests. Share your date and group size and we'll check availability.", "yacht", "Ask about a charter"],
  ["helicopter", "Helicopter rental", "Scenic flights and point-to-point charters.", "Tell us your route and date and we'll send options from our charter partners.", "helicopter", "Ask about a charter"],
].map(([key, title, summary, body, imageId, ctaLabel]) => ({
  key: key as SiteService["key"],
  title,
  summary,
  body,
  imageId,
  ctaLabel,
}));

const pages: SitePages = {
  home: {
    headline: "Your reliable travel partner",
    subheadline:
      "Custom trips, group tours and company events, planned by a team in Las Piñas since 2014.",
    heroImageId: "coron-dock",
    introTitle: "Tell us the trip. We'll handle the details.",
    introBody:
      "Every quote is prepared by our team: flights, hotels, tours, insurance and visas in one plan, checked with you before you pay.",
    groupsTitle: "Groups, outings and company events",
    groupsBody:
      "Barkadas, families and companies travel with us every month. We manage the program, transport and rooms so your group can enjoy the trip.",
    groupsImageId: "team-building",
  },
  about: {
    title: "About M.E.P. Sabio Travel",
    body: "M.E.P. Sabio Travel Services started on 21 July 2014 in Las Piñas City. We plan affordable, customized trips in the Philippines and abroad, from family holidays to company incentive tours. Our team handles the arrangements so you can focus on the trip.",
    imageIds: ["coron-group", "event-stage", "team-building"],
  },
  visa: {
    intro:
      "Applying for a visa can be confusing. We help you understand what's needed, check your documents and prepare your application.",
    steps: [
      "Tell us your destination and travel dates",
      "We send the document checklist for your visa type",
      "We review your documents and help fill in the forms",
      "You attend your appointment or we lodge your application",
    ],
    note: "Approval and processing times are decided by the embassy or consulate. Requirements change, so we confirm them with you for each application.",
    imageId: "visa-stamps",
  },
  contact: {
    phone: "(02) 8887-0943",
    mobile: "0917-868-9974 · 0921-579-5145",
    email: "reservations@meptravel.com",
    address:
      "2/F Unit 205 SMB Building, #27 Naga Road, Pulang Lupa Dos, Las Piñas City",
    hours: "Send a message any time. We reply during office hours.",
    facebookUrl: "https://www.facebook.com/mepsabiotravel",
  },
  seo: {
    title: "M.E.P. Sabio Travel · Tours, flights, visas and group travel",
    description:
      "Custom domestic and international trips, group tours and corporate events from Las Piñas City. Request a free quote.",
  },
};

export function buildWebsite(today = new Date()): Website {
  const date = (offset: number) => format(addDays(today, offset), "yyyy-MM-dd");
  const at = `${date(-5)}T09:00:00.000Z`;
  return {
    packages: packages(date),
    services: {
      draft: structuredClone(services),
      published: structuredClone(services),
      publishedAt: at,
      publishedBy: "a1",
      updatedAt: at,
    },
    pages: {
      draft: structuredClone(pages),
      published: structuredClone(pages),
      publishedAt: at,
      publishedBy: "a1",
      updatedAt: at,
    },
    media: structuredClone(media),
  };
}
