import {
  AlertTriangle,
  Download,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useShop } from '../context/ShopContext';
import { hydrateContent, useSite } from '../context/SiteContext';
import { changeAdminPassword, type AdminSession } from './adminAuth';
import { Field, SectionHeader } from './AdminFields';
import styles from './Admin.module.css';

const MIN_PASSWORD_LENGTH = 12;

interface SecuritySectionProps {
  session: AdminSession;
  onSessionChange: (session: AdminSession) => void;
}

export function SecuritySection({
  session,
  onSessionChange,
}: SecuritySectionProps) {
  const { content, replaceContent, resetContent } = useSite();
  const { notify } = useShop();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [pending, setPending] = useState(false);

  const usingDefault = session.mustChangePassword;
  const contentSizeKb = (
    new Blob([JSON.stringify(content)]).size / 1024
  ).toFixed(1);

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPasswordError('');

    if (!currentPassword) {
      setPasswordError('Digite a senha atual.');
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(
        `A nova senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      );
      return;
    }
    if (!/[A-Za-zÀ-ÿ]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setPasswordError('A nova senha precisa combinar letras e números.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('A confirmação não é igual à nova senha.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('Escolha uma senha diferente da atual.');
      return;
    }
    if (newPassword.toLowerCase() === session.username.toLowerCase()) {
      setPasswordError('A senha não pode ser igual ao nome de usuário.');
      return;
    }

    setPending(true);
    const result = await changeAdminPassword(currentPassword, newPassword);
    setPending(false);
    if (!result.ok) {
      setPasswordError(result.error);
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onSessionChange({ ...session, mustChangePassword: false });
    notify(
      'Senha alterada',
      'A nova senha já vale no servidor. Os outros dispositivos conectados foram desconectados.',
    );
  }

  function handleExport() {
    const data = JSON.stringify(content, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `obraviva-conteudo-${date}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify(
      'Backup exportado',
      'Guarde o arquivo .json para restaurar o conteúdo quando quiser.',
    );
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        !('products' in parsed) ||
        !('brand' in parsed)
      ) {
        notify(
          'Arquivo inválido',
          `Escolha um backup exportado pelo painel da ${content.brand.name}.`,
        );
        return;
      }

      if (
        !window.confirm(
          'Importar o backup vai substituir todo o conteúdo atual do site. Deseja continuar?',
        )
      ) {
        return;
      }

      replaceContent(hydrateContent(parsed));
      notify(
        'Backup importado',
        'O conteúdo do arquivo foi aplicado ao site e está sendo salvo no servidor.',
      );
    } catch {
      notify(
        'Não foi possível ler o arquivo',
        'Verifique se o arquivo é um JSON de backup válido.',
      );
    }
  }

  function handleReset() {
    if (
      !window.confirm(
        'Restaurar o conteúdo padrão? Produtos, textos, categorias e configurações personalizadas serão substituídos pelos originais em todos os dispositivos.',
      )
    ) {
      return;
    }
    resetContent();
    notify(
      'Conteúdo padrão restaurado',
      'O site voltou para as configurações originais de fábrica e está sendo sincronizado com o servidor.',
    );
  }

  return (
    <>
      <SectionHeader
        title="Segurança e backup"
        description="Troque a senha do painel, exporte uma cópia de tudo o que foi configurado ou restaure o conteúdo padrão."
      />

      {usingDefault && (
        <div className={styles.warningBox}>
          <AlertTriangle size={16} strokeWidth={2} />
          Você ainda está usando a senha inicial. Troque abaixo para proteger o
          painel.
        </div>
      )}

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <KeyRound size={16} strokeWidth={1.8} />
          Trocar senha do super admin
        </div>
        <p className={styles.cardDescription}>
          A senha é validada e armazenada com criptografia no servidor (hash
          scrypt). Ao trocar, todas as sessões antigas são invalidadas e uma
          nova sessão segura é emitida para este dispositivo.
        </p>
        <form onSubmit={handleChangePassword}>
          <div className={styles.passwordGrid}>
            <Field label="Senha atual">
              <input
                className={styles.input}
                type="password"
                autoComplete="current-password"
                disabled={pending}
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </Field>
            <Field
              label="Nova senha"
              hint={`Mínimo de ${MIN_PASSWORD_LENGTH} caracteres, com letras e números.`}
            >
              <input
                className={styles.input}
                type="password"
                autoComplete="new-password"
                disabled={pending}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </Field>
            <Field label="Confirmar nova senha">
              <input
                className={styles.input}
                type="password"
                autoComplete="new-password"
                disabled={pending}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </Field>
          </div>

          {passwordError && (
            <p
              className={styles.loginError}
              role="alert"
              style={{ marginTop: 12 }}
            >
              {passwordError}
            </p>
          )}

          <div className={styles.formActions}>
            <button
              type="submit"
              disabled={pending}
              className={`${styles.button} ${styles.buttonPrimary}`}
            >
              <ShieldCheck size={15} strokeWidth={2} />
              {pending ? 'Salvando...' : 'Salvar nova senha'}
            </button>
          </div>
        </form>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <Download size={16} strokeWidth={1.8} />
          Backup do conteúdo
        </div>
        <p className={styles.cardDescription}>
          Exporte um arquivo com todos os textos, produtos, categorias,
          configurações de WhatsApp, cupom e frete. Use o mesmo arquivo para
          restaurar em outro navegador ou computador.
        </p>
        <div className={styles.previewLine}>
          <span>Conteúdo atual salvo no servidor</span>
          <strong>{contentSizeKb} KB</strong>
        </div>
        <div className={styles.backupRow}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonPrimary}`}
            onClick={handleExport}
          >
            <Download size={15} strokeWidth={2} />
            Exportar backup (.json)
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonGhost}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} strokeWidth={2} />
            Importar backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={handleImport}
          />
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <RotateCcw size={16} strokeWidth={1.8} />
          Restaurar conteúdo padrão
        </div>
        <p className={styles.cardDescription}>
          Desfaz todas as personalizações feitas no painel e volta para os
          produtos, textos e configurações originais do site. Recomendamos
          exportar um backup antes.
        </p>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonDanger}`}
          onClick={handleReset}
        >
          <RotateCcw size={15} strokeWidth={2} />
          Restaurar conteúdo padrão
        </button>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <ShieldCheck size={16} strokeWidth={1.8} />
          Como a segurança funciona
        </div>
        <ul className={styles.infoList}>
          <li>
            <ShieldCheck size={14} strokeWidth={1.9} />
            O conteúdo do site fica salvo em um banco de dados no servidor
            (PostgreSQL). Alterações feitas aqui valem para todos os visitantes,
            em qualquer dispositivo, em tempo real.
          </li>
          <li>
            <ShieldCheck size={14} strokeWidth={1.9} />
            A senha do super admin nunca é armazenada em texto puro: o servidor
            guarda apenas um hash scrypt com salt. A sessão usa um cookie
            HttpOnly, inacessível a scripts da página.
          </li>
          <li>
            <ShieldCheck size={14} strokeWidth={1.9} />
            Após várias tentativas de senha errada, o acesso é bloqueado
            temporariamente. Em produção com HTTPS, ative COOKIE_SECURE=true no
            servidor.
          </li>
        </ul>
      </section>
    </>
  );
}
