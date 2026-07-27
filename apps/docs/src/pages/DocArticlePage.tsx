import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DOC_BY_SLUG, DOC_NAV, DOC_PAGES } from '../content/docs';
import { DocBlocks } from '../components/DocBlocks';

export function DocArticlePage() {
  const { section = '', slug = '' } = useParams();
  const path = `${section}/${slug}`;
  const page = DOC_BY_SLUG[path];

  if (!page) {
    return (
      <div className="docs-missing">
        <p className="docs-article__eyebrow">Docs</p>
        <h1 className="docs-article__title">
          Page not found<span className="docs-accent">.</span>
        </h1>
        <p className="docs-article__lead">
          That guide does not exist. Pick another topic from the sidebar.
        </p>
        <Link to="/" className="docs-missing__back">
          <ArrowLeft size={14} />
          Back to docs home
        </Link>
      </div>
    );
  }

  const index = DOC_PAGES.findIndex((entry) => entry.slug === page.slug);
  const prev = index > 0 ? DOC_PAGES[index - 1] : null;
  const next = index >= 0 && index < DOC_PAGES.length - 1 ? DOC_PAGES[index + 1] : null;
  const related = DOC_NAV.find((group) => group.title === page.section);

  return (
    <div className="docs-article-layout">
      <article className="docs-article">
        <p className="docs-article__eyebrow">{page.section}</p>
        <h1 className="docs-article__title">
          {page.title}
          <span className="docs-accent">.</span>
        </h1>
        <p className="docs-article__lead">{page.description}</p>
        <DocBlocks blocks={page.body} />

        <nav className="docs-pager" aria-label="Adjacent guides">
          {prev ? (
            <Link to={`/${prev.slug}`} className="docs-pager__link docs-pager__link--prev">
              <span>Previous</span>
              <strong>
                <ArrowLeft size={14} />
                {prev.title}
              </strong>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/${next.slug}`} className="docs-pager__link docs-pager__link--next">
              <span>Next</span>
              <strong>
                {next.title}
                <ArrowRight size={14} />
              </strong>
            </Link>
          ) : null}
        </nav>
      </article>

      {related ? (
        <aside className="docs-toc" aria-label={`${page.section} guides`}>
          <p className="docs-toc__title">In this section</p>
          <ul className="docs-toc__list">
            {related.items.map((item) => (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className={item.href === `/${page.slug}` ? 'is-active' : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </div>
  );
}
