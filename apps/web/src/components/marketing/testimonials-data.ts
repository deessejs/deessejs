export type Testimonial = {
  initials: string
  quote: string
  author: string
  role: string
}

export const TESTIMONIALS: ReadonlyArray<Testimonial> = [
  {
    initials: "MK",
    quote:
      "Deessejs init was running before my coffee finished brewing. By Friday I had a paying customer.",
    author: "Indie dev",
    role: "Solo founder",
  },
  {
    initials: "RJ",
    quote:
      "I shipped the MVP in a weekend instead of three months of plumbing.",
    author: "Bootstrapped founder",
    role: "SaaS side-project",
  },
  {
    initials: "AT",
    quote:
      "The contracts save me from re-learning auth every time I start a new project.",
    author: "Indie hacker",
    role: "Multiple SaaS",
  },
  {
    initials: "LV",
    quote:
      "We skipped 10 weeks of infra on the first project. The second one was a copy-paste.",
    author: "Series A founder",
    role: "B2B SaaS",
  },
  {
    initials: "SC",
    quote:
      "Our agents extend the templates without breaking the contracts. That alone saved a quarter.",
    author: "Founder",
    role: "Dev tools SaaS",
  },
  {
    initials: "PD",
    quote:
      "The billing module alone is worth the price. We never want to write Stripe webhooks again.",
    author: "Co-founder",
    role: "Vertical SaaS",
  },
  {
    initials: "HN",
    quote:
      "We replaced our internal platform team for the first three services. They got to focus on what matters.",
    author: "Platform lead",
    role: "Fortune 500",
  },
  {
    initials: "EG",
    quote:
      "The contracts gave us an audit trail our compliance team stopped asking about.",
    author: "Engineering director",
    role: "Fintech",
  },
  {
    initials: "FT",
    quote:
      "Same templates, same guarantees as the vendors we were quoted $200k to build.",
    author: "CTO",
    role: "Regulated industry",
  },
  {
    initials: "YR",
    quote:
      "Our agents navigate the registry like a developer would. They ship features overnight.",
    author: "AI tooling lead",
    role: "Startup",
  },
  {
    initials: "NB",
    quote:
      "The MCP layer is what we've been waiting for. Agents read the contracts and build on them.",
    author: "Founding engineer",
    role: "AI infra",
  },
  {
    initials: "KO",
    quote:
      "We deploy an agent in the morning, it scaffolds a service by lunch, and ships to staging by EOD.",
    author: "Head of AI",
    role: "Scale-up",
  },
]
