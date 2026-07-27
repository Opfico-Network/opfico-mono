export type InsightCategory =
  | 'insights'
  | 'case-studies'
  | 'partnerships'
  | 'operators'
  | 'providers';

export type InsightBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'quote'; text: string; cite?: string }
  | { type: 'callout'; title: string; text: string };

export type InsightArticle = {
  slug: string;
  title: string;
  excerpt: string;
  category: InsightCategory;
  audience: 'Operators' | 'Providers' | 'Network' | 'Partners';
  date: string;
  readMinutes: number;
  featured?: boolean;
  body: InsightBlock[];
};

export type InsightCategoryMeta = {
  id: InsightCategory;
  label: string;
  description: string;
};
