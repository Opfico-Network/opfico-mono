import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LifeBuoy } from 'lucide-react';
import { BrandLogo, Button } from '@opfico/ui';
import { DOCS_APP_URL, WEBSITE_URL } from '../urls';

type InfoPageProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  backTo?: string;
  backLabel?: string;
};

export function InfoPage({
  title,
  subtitle,
  children,
  backTo = '/login',
  backLabel = 'Back to Signin',
}: InfoPageProps) {
  return (
    <main className="opfico-info-page">
      <header className="opfico-info-page__header">
        <Link to="/login" className="opfico-info-page__brand" aria-label="Liquidity Manager home">
          <BrandLogo brand="manager" variant="mark" height={40} />
        </Link>
        <div className="opfico-info-page__header-right">
          <a href={WEBSITE_URL} className="opfico-info-page__network">
            Network
          </a>
          <Link to={backTo} className="opfico-info-page__back">
            <ArrowLeft size={16} strokeWidth={1.5} />
            <span>{backLabel}</span>
          </Link>
        </div>
      </header>

      <article className="opfico-info-page__content">
        <div className="opfico-info-page__icon" aria-hidden="true">
          <LifeBuoy size={22} strokeWidth={1.5} />
        </div>
        <h1>{title}</h1>
        <p className="opfico-info-page__subtitle">{subtitle}</p>
        <div className="opfico-info-page__body">{children}</div>
        <div className="opfico-info-page__actions">
          <Link to={backTo}>
            <Button type="button">{backLabel}</Button>
          </Link>
          <a href={`${DOCS_APP_URL}/help/accounts`} className="opfico-link-btn">
            Visit Help Center
          </a>
        </div>
      </article>
    </main>
  );
}

export function HelpPage() {
  useEffect(() => {
    window.location.replace(`${DOCS_APP_URL}/help/accounts`);
  }, []);

  return (
    <InfoPage
      title="Help Center"
      subtitle="Redirecting you to Opfico Docs…"
      backTo="/login"
      backLabel="Back to Signin"
    >
      <p>
        Opening the docs help center. If you are not redirected,{' '}
        <a href={`${DOCS_APP_URL}/help/accounts`}>continue here</a>.
      </p>
    </InfoPage>
  );
}

export function TermsPage() {
  return (
    <InfoPage
      title="Terms of Service"
      subtitle="The rules for using Opfico Liquidity Manager."
      backTo="/signup"
      backLabel="Back to Signup"
    >
      <p>
        By creating an account you agree to use Opfico for lawful business purposes, keep your
        credentials secure, and provide accurate organization information.
      </p>
      <p>
        Opfico may update these terms as the product evolves. Continued use after updates means you
        accept the revised terms.
      </p>
      <p>
        Review our <Link to="/privacy">Privacy Policy</Link> for how we handle account data.
      </p>
    </InfoPage>
  );
}

export function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy Policy"
      subtitle="How we handle your account and organization data."
      backTo="/signup"
      backLabel="Back to Signup"
    >
      <p>
        We collect account details such as name, work email, organization, role, and preferences to
        operate Liquidity Manager and support your team.
      </p>
      <p>
        We do not sell personal data. Access is limited to operating the service, security, and
        customer support.
      </p>
      <p>
        Questions? Contact <a href="mailto:privacy@opfico.network">privacy@opfico.network</a> or
        visit the <a href={`${DOCS_APP_URL}/help/support`}>Help Center</a>.
      </p>
    </InfoPage>
  );
}
