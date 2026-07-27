import { NavLink, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Layers3, LineChart } from 'lucide-react';
import { ARTICLES, CATEGORIES, FEATURED, articlesByCategory } from '../content/articles';
import { ArticleCard } from '../components/ArticleCard';
import { DOCS_APP_URL, MANAGER_APP_URL, PROTOCOL_APP_URL } from '../urls';

export function InsightsHomePage() {
  return <InsightsFeed category="all" />;
}

export function InsightsCategoryPage() {
  const { category = 'all' } = useParams();
  return <InsightsFeed category={category} />;
}

function InsightsFeed({ category }: { category: string }) {
  const active = category || 'all';
  const list = articlesByCategory(active === 'all' ? undefined : active);
  const meta = CATEGORIES.find((entry) => entry.id === active);
  const showFeatured = active === 'all';
  const lead = showFeatured ? FEATURED[0] : null;
  const secondary = showFeatured ? FEATURED.slice(1, 3) : [];
  const latest = showFeatured
    ? ARTICLES.filter((article) => article.slug !== lead?.slug)
    : list;

  return (
    <>
      <header className="insights-hero">
        <div className="insights-hero__copy">
          <p className="insights-hero__eyebrow">{meta ? 'Category' : 'Insights'}</p>
          <h1 className="insights-hero__title">
            {meta ? (
              <>
                {meta.label}
                <span className="insights-accent">.</span>
              </>
            ) : (
              <>
                Ideas for liquid
                <br />
                prediction markets<span className="insights-accent">.</span>
              </>
            )}
          </h1>
          <p className="insights-hero__lead">
            {meta
              ? meta.description
              : 'Blogs, case studies, partnership notes, and practical education for operators and providers across the Opfico network.'}
          </p>
          {!meta ? (
            <div className="insights-hero__paths">
              <a href={MANAGER_APP_URL} className="insights-hero__path">
                <Layers3 size={15} />
                <span>For operators</span>
                <ArrowRight size={14} />
              </a>
              <a href={PROTOCOL_APP_URL} className="insights-hero__path">
                <LineChart size={15} />
                <span>For providers</span>
                <ArrowRight size={14} />
              </a>
              <a href={DOCS_APP_URL} className="insights-hero__path">
                <BookOpen size={15} />
                <span>Docs</span>
                <ArrowRight size={14} />
              </a>
            </div>
          ) : null}
        </div>

        <div className="insights-hero__visual" aria-hidden="true">
          <div className="insights-hero__panel">
            <div className="insights-hero__grid" />
            <div className="insights-hero__orb" />
            <div className="insights-hero__rule insights-hero__rule--1" />
            <div className="insights-hero__rule insights-hero__rule--2" />
            <div className="insights-hero__chip insights-hero__chip--1">Operators</div>
            <div className="insights-hero__chip insights-hero__chip--2">Providers</div>
            <div className="insights-hero__chip insights-hero__chip--3">Markets</div>
            <p className="insights-hero__mark">insights<span>.</span></p>
          </div>
        </div>
      </header>

      <nav className="insights-filters" aria-label="Categories">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'is-active' : '')}>
          All
        </NavLink>
        {CATEGORIES.map((entry) => (
          <NavLink
            key={entry.id}
            to={`/category/${entry.id}`}
            className={({ isActive }) => (isActive ? 'is-active' : '')}
          >
            {entry.label}
          </NavLink>
        ))}
      </nav>

      {showFeatured && lead ? (
        <section className="insights-featured" aria-labelledby="featured-heading">
          <div className="insights-section-head">
            <p className="insights-section-title" id="featured-heading">
              Featured
            </p>
          </div>
          <div className="insights-featured__grid">
            <ArticleCard article={lead} variant="lead" />
            {secondary.length ? (
              <div className="insights-featured__stack">
                {secondary.map((article) => (
                  <ArticleCard key={article.slug} article={article} variant="secondary" />
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="insights-latest" aria-labelledby="latest-heading">
        <div className="insights-section-head">
          <p className="insights-section-title" id="latest-heading">
            {showFeatured ? 'Latest' : meta?.label ?? 'Articles'}
          </p>
          <span className="insights-section-count">{latest.length}</span>
        </div>

        {latest.length ? (
          <div className="insights-list">
            {latest.map((article, index) => (
              <ArticleCard key={article.slug} article={article} variant="row" index={index} />
            ))}
          </div>
        ) : (
          <div className="insights-empty">No articles in this category yet.</div>
        )}
      </section>
    </>
  );
}
