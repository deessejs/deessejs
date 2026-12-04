export type CarouselGuideAuthor = {
  name: string
  handle: string
  avatar?: string
  role?: string
}

export type CarouselGuide = {
  slug: string
  title: string
  description: string
  url: string
  html: string
  hasSnippet: boolean
  author?: CarouselGuideAuthor
  readingTime?: number
}
