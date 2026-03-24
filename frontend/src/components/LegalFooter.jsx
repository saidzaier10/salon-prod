import { DESIGN_TOKENS } from '../tokens/design-tokens.js';

const { colors, spacing } = DESIGN_TOKENS;

export function LegalFooter({ salonName, city }) {
  const legalTextStyle = {
    margin: 0,
    color: colors.text.secondary,
    fontSize: '11px',
    lineHeight: 1.55,
  };

  const legalLinkStyle = {
    color: colors.primary,
    fontWeight: 600,
    textDecoration: 'underline',
    textUnderlineOffset: '2px',
  };

  return (
    <footer
      style={{
        marginTop: spacing.xl,
        borderTop: `1px solid ${colors.divider}`,
        background: colors.white,
        padding: `${spacing.xl} ${spacing.lg}`,
      }}
    >
      <div style={{ maxWidth: '480px', margin: '0 auto', display: 'grid', gap: spacing.md, textAlign: 'center' }}>
        <p style={{ margin: 0, color: colors.text.primary, fontSize: '13px', fontWeight: 600 }}>
          {salonName} - {city}
        </p>

        <p style={legalTextStyle}>
          Application creee par ZSdevweb.
        </p>

        <p style={legalTextStyle}>
          Mentions legales: Editeur du site: ZSdevweb. Directeur de publication: ZSdevweb.
          Hebergeur: a renseigner (nom, adresse, telephone).
        </p>

        <p style={legalTextStyle}>
          Donnees personnelles (RGPD): les donnees clients sont utilisees uniquement pour la gestion des rendez-vous.
          Vous disposez d un droit d acces, de rectification et de suppression en contactant le responsable de traitement.
        </p>

        <p style={legalTextStyle}>
          Cookies: l application peut utiliser des cookies techniques strictement necessaires au fonctionnement.
        </p>

        <p style={legalTextStyle}>
          Propriete intellectuelle: tous les contenus (textes, logos, visuels, code) sont proteges.
          Toute reproduction sans autorisation est interdite.
        </p>

        <p style={legalTextStyle}>
          Contact legal: {' '}
          <a href="mailto:contact@zsdevweb.fr" style={legalLinkStyle}>
            contact@zsdevweb.fr
          </a>
          {' '}•{' '}
          <a href="tel:+33000000000" style={legalLinkStyle}>
            +33 0 00 00 00 00
          </a>
        </p>

        <p style={{ margin: 0, color: colors.text.tertiary, fontSize: '11px' }}>
          Copyright {new Date().getFullYear()} {salonName}. Tous droits reserves.
        </p>
      </div>
    </footer>
  );
}
