import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { InsightArticle } from '../content/types';
import { CATEGORIES } from '../content/articles';

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

type ArticleCardProps = {
  article: InsightArticle;
  variant?: 'lead' | 'secondary' | 'row';
  index?: number;
};

export function ArticleCard({ article, variant = 'row', index }: ArticleCardProps) {
  const category = CATEGORIES.find((entry) => entry.id === article.category)?.label ?? article.category;

  return (
    <Link
      to={`/article/${article.slug}`}
      className={['insights-card', `insights-card--${variant}`].join(' ')}
    >
      {variant === 'row' && typeof index === 'number' ? (
        <span className="insights-card__index" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
      ) : null}

      <div className="insights-card__body">
        <div className="insights-card__meta">
          <span className="tone">{category}</span>
          <span>{article.audience}</span>
          <span>{formatDate(article.date)}</span>
          <span>{article.readMinutes} min</span>
        </div>
        <strong>{article.title}</strong>
        {variant !== 'row' ? <p>{article.excerpt}</p> : <p className="insights-card__excerpt">{article.excerpt}</p>}
      </div>

      <span className="insights-card__cta">
        Read <ArrowRight size={14} />
      </span>
    </Link>
  );
}
