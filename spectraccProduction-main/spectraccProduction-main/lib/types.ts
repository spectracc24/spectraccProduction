export type Feature = { kind: 'lc' | 'carbon' | 'grid' | 'compare'; seed?: number; labels?: [string, string] };
export type FileItem = { label: string; key?: string; url?: string; format?: string | null; size?: string | null };
export type LinkItem = { label: string; url: string };
export type Block =
  | { type: 'heading'; level?: 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'quote'; text: string; cite?: string }
  | { type: 'image'; key: string; alt?: string; caption?: string }
  | { type: 'gallery'; images: { key: string; alt?: string; caption?: string }[] }
  | { type: 'table'; head?: string[]; rows: string[][] }
  | { type: 'references'; items: string[] };

export type Item = {
  id: string;            // used for filtering/DOM ids
  href: string;          // dedicated detail page
  kicker?: string | null;
  title: string;
  meta: string[];
  summary?: string | null;
  tags: string[];
  image?: string | null; // public URL
  feature?: Feature | null;
  caption?: string | null;
  files: FileItem[];
  links: LinkItem[];
  soon?: boolean;
  sample?: boolean;
  featured?: boolean;
  filterKey?: string | null;
  searchText: string;
  sortDate?: string;
  story?: { context: string; approach: string[]; outcome: string } | null;
};

export type ListConfig = {
  layout: 'grid' | 'list' | 'featured' | 'compact' | 'story';
  columns: number; media: 'auto' | 'image' | 'feature' | 'none';
  placeholder: 'logo' | 'generated' | 'none'; mediaRatio: string; mediaFit: 'cover' | 'contain';
  show: string[]; summaryLines: number; filters: boolean; search: boolean;
  sort: 'manual' | 'date-desc' | 'date-asc' | 'title'; pageSize: number; sampleNote: string;
};
export const LIST_DEFAULTS: ListConfig = {
  layout: 'grid', columns: 3, media: 'auto', placeholder: 'generated', mediaRatio: '16/10', mediaFit: 'cover',
  show: ['kicker', 'title', 'meta', 'summary', 'tags', 'files', 'actions'], summaryLines: 3, filters: true, search: true,
  sort: 'manual', pageSize: 0, sampleNote: ''
};

export type Member = { slug: string; name: string; role: string | null; photo: string | null; bio: string | null; education: string[]; experience: string[]; tags: string[]; fields: string[]; email: string | null; linkedin: string | null; website: string | null; orcid: string | null; scholar: string | null; researchgate: string | null };
export type Discipline = { name: string; description: string | null };
export type TeamConfig = { columns: number; photoRatio: string; bioLines: number; showNetwork: boolean; showFilters: boolean };
export const TEAM_DEFAULTS: TeamConfig = { columns: 4, photoRatio: '1/1', bioLines: 3, showNetwork: true, showFilters: true };
