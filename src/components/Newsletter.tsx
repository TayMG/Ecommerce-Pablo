import { ArrowRight, Check, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiRequest, getErrorMessage } from '../api/client';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import styles from './Newsletter.module.css';

export function Newsletter() {
  const { notify } = useShop();
  const { content } = useSite();
  const { newsletter, brand } = content;
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  if (!newsletter.enabled) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const value = email.trim();
    if (!value) return;

    setPending(true);
    setError('');
    try {
      await apiRequest<{ ok: boolean }>('/api/newsletter', {
        method: 'POST',
        body: { email: value, source: 'site' },
      });
      setSubmitted(true);
      setEmail('');
      notify(
        'Inscrição recebida!',
        `Você receberá as novidades da ${brand.name} por e-mail.`,
      );
    } catch (submitError) {
      setSubmitted(false);
      setError(
        getErrorMessage(
          submitError,
          'Não foi possível enviar sua inscrição. Tente novamente.',
        ),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.section} aria-labelledby="newsletter-title">
      <div className={`${styles.inner} container`}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            <Mail size={13} strokeWidth={1.9} />
            {newsletter.eyebrow}
          </span>
          <h2 id="newsletter-title" className={styles.title}>
            {newsletter.title}
            {newsletter.titleItalic && (
              <span className="serif-italic"> {newsletter.titleItalic}</span>
            )}
          </h2>
          <p>{newsletter.description}</p>
        </div>

        <div className={styles.formArea}>
          <form className={styles.form} onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="newsletter-email">
              Seu e-mail
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              disabled={pending}
              value={email}
              placeholder={newsletter.placeholder}
              autoComplete="email"
              aria-invalid={error ? true : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                setSubmitted(false);
                setError('');
              }}
            />
            <button
              type="submit"
              disabled={pending}
              className={`${styles.submit} ${submitted ? styles.submitted : ''}`}
            >
              {submitted ? (
                <>
                  {newsletter.successLabel}
                  <Check size={16} strokeWidth={2.3} />
                </>
              ) : (
                <>
                  {pending ? 'Enviando...' : newsletter.buttonLabel}
                  <ArrowRight size={16} strokeWidth={2} />
                </>
              )}
            </button>
          </form>
          {error ? (
            <p className={styles.disclaimer} role="alert" style={{ color: '#b42318' }}>
              {error}
            </p>
          ) : (
            <p className={styles.disclaimer}>{newsletter.disclaimer}</p>
          )}
        </div>
      </div>
    </section>
  );
}
