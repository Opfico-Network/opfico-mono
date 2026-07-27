export type DocBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'callout'; title: string; text: string }
  | { type: 'steps'; items: { title: string; text: string }[] }
  | { type: 'code'; title?: string; text: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

export type DocPage = {
  slug: string;
  title: string;
  description: string;
  section: string;
  body: DocBlock[];
};

export type DocNavItem = {
  label: string;
  href: string;
};

export type DocNavGroup = {
  title: string;
  items: DocNavItem[];
};
