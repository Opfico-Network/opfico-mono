import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ARTICLE_BY_SLUG, CATEGORIES } from '../content/articles';
import { ArticleBlocks } from '../components/ArticleBlocks';
import { DOCS_APP_URL } from '../urls';

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ArticlePage() {
  const { slug = '' } = useParams();
  const article = ARTICLE_BY_SLUG[slug];

  if (!article) {
    return (
      <article className="insights-article">
        <Link to="/" className="insights-article__back">
          <ArrowLeft size={14} />
          Back to insights
        </Link>
        <h1 className="insights-article__title">Article not found</h1>
        <p className="insights-article__excerpt">That piece is not published here. Browse the latest insights instead.</p>
      </article>
    );
  }

  const category = CATEGORIES.find((entry) => entry.id === article.category);

  return (
    <article className="insights-article">
      <Link to="/" className="insights-article__back">
        <ArrowLeft size={14} />
        Back to insights
      </Link>

      <div className="insights-card__meta">
        <span className="tone">{category?.label ?? article.category}</span>
        <span>{article.audience}</span>
        <span>{formatDate(article.date)}</span>
        <span>{article.readMinutes} min read</span>
      </div>

      <h1 className="insights-article__title">{article.title}</h1>
      <p className="insights-article__excerpt">{article.excerpt}</p>
      <ArticleBlocks blocks={article.body} />

      <footer className="insights-article__footer">
        <Link to={`/category/${article.category}`}>More in {category?.label ?? 'this topic'}</Link>
        <a href={DOCS_APP_URL}>Open product docs</a>
      </footer>
    </article>
  );
}
