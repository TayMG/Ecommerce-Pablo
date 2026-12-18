import { ArrowRight, ArrowUpRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { resolveImage } from '../data/assets';
import styles from './Hero.module.css';

export function Hero() {
  const { content } = useSite();
  const { hero } = content;

  if (!hero.enabled) return null;

  return (
    <section className={styles.section} aria-labelledby="hero-title">
      <div className={`${styles.hero} container`}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />
            {hero.eyebrow}
          </span>

          <h1 id="hero-title" className={styles.title}>
            {hero.titleLine1}
            {hero.titleItalic && (
              <span className={styles.titleSerif}>{hero.titleItalic}</span>
            )}
          </h1>

          <p className={styles.description}>{hero.description}</p>

          <div className={styles.actions}>
            {hero.primaryLabel && (
              <Link
                className="btn btn--primary btn--lg"
                to={hero.primaryTo || '/catalogo'}
              >
                {hero.primaryLabel}
                <ArrowRight size={18} strokeWidth={2} />
              </Link>
            )}
            {hero.secondaryLabel && (
              <Link
                className="btn btn--secondary btn--lg"
                to={hero.secondaryTo || '/catalogo'}
              >
                {hero.secondaryLabel}
              </Link>
            )}
          </div>

          <div className={styles.trust}>
            {(hero.ratingValue || hero.ratingText) && (
              <div className={styles.rating}>
                <span className={styles.stars} aria-hidden="true">
                  <Star size={14} fill="currentColor" strokeWidth={0} />
                  <strong>{hero.ratingValue}</strong>
                </span>
                <span>{hero.ratingText}</span>
              </div>
            )}
            {hero.ratingText && hero.deliveryText && (
              <span className={styles.divider} aria-hidden="true" />
            )}
            {hero.deliveryText && (
              <span className={styles.delivery}>{hero.deliveryText}</span>
            )}
          </div>
        </div>

        <div className={styles.visual}>
          <img
            className={styles.image}
            src={resolveImage(hero.image)}
            alt={hero.imageAlt}
          />
          <div className={styles.imageShade} aria-hidden="true" />

          {hero.stampValue && (
            <div
              className={styles.stamp}
              aria-label={`${hero.stampTop} ${hero.stampValue} ${hero.stampBottom}`.trim()}
            >
              <span>{hero.stampTop}</span>
              <strong>{hero.stampValue}</strong>
              <span>{hero.stampBottom}</span>
            </div>
          )}

          {hero.projectTitle && (
            <Link
              className={styles.projectCard}
              to={hero.projectTo || '/catalogo'}
              aria-label={`Conhecer a seleção do projeto ${hero.projectTitle}`}
            >
              <span className={styles.projectMeta}>
                <span className={styles.projectEyebrow}>
                  {hero.projectEyebrow}
                </span>
                <strong>{hero.projectTitle}</strong>
                <span className={styles.projectDescription}>
                  {hero.projectDescription}
                </span>
              </span>
              <span className={styles.projectArrow}>
                <ArrowUpRight size={19} strokeWidth={1.8} />
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
