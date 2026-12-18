import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Eye,
  EyeOff,
  FolderTree,
  Home,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  PanelBottom,
  RefreshCw,
  ShieldCheck,
  Store,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ADMIN_UNAUTHORIZED_EVENT, getErrorMessage } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';
import { useSite } from '../context/SiteContext';
import {
  getAdminSession,
  loginAdmin,
  logoutAdmin,
  type AdminSession,
  type AdminSessionState,
} from './adminAuth';
import { BrandSection } from './BrandSection';
import { CategoriesSection } from './CategoriesSection';
import { FooterSection } from './FooterSection';
import { HomeSection } from './HomeSection';
import { OverviewSection } from './OverviewSection';
import { ProductsSection } from './ProductsSection';
import { SecuritySection } from './SecuritySection';
import { StoreSection } from './StoreSection';
import { WhatsAppSection } from './WhatsAppSection';
import styles from './Admin.module.css';

type TabId =
  | 'inicio'
  | 'produtos'
  | 'categorias'
  | 'whatsapp'
  | 'home'
  | 'loja'
  | 'marca'
  | 'rodape'
  | 'seguranca';

interface TabConfig {
  id: TabId;
  label: string;
  group: string;
  Icon: LucideIcon;
}

const tabs: TabConfig[] = [
  { id: 'inicio', label: 'Visão geral', group: 'Painel', Icon: LayoutDashboard },
  { id: 'produtos', label: 'Produtos', group: 'Catálogo', Icon: Package },
  { id: 'categorias', label: 'Categorias', group: 'Catálogo', Icon: FolderTree },
  {
    id: 'whatsapp',
    label: 'WhatsApp e mensagens',
    group: 'Conteúdo e vendas',
    Icon: MessageCircle,
  },
  { id: 'home', label: 'Página inicial', group: 'Conteúdo e vendas', Icon: Home },
  {
    id: 'loja',
    label: 'Loja, cupom e frete',
    group: 'Conteúdo e vendas',
    Icon: Truck,
  },
  { id: 'marca', label: 'Marca e contatos', group: 'Conteúdo e vendas', Icon: Store },
  { id: 'rodape', label: 'Rodapé', group: 'Conteúdo e vendas', Icon: PanelBottom },
  {
    id: 'seguranca',
    label: 'Segurança e backup',
    group: 'Sistema',
    Icon: ShieldCheck,
  },
];

const tabGroups = ['Painel', 'Catálogo', 'Conteúdo e vendas', 'Sistema'];

function resolveTab(raw: string | null): TabId {
  return tabs.some((tab) => tab.id === raw) ? (raw as TabId) : 'inicio';
}

function AdminLoading({ message }: { message: string }) {
  return (
    <div className={styles.loginPage}>
      <div className={styles.loginCard}>
        <span className={styles.loginBrand}>
          <BrandLogo />
        </span>
        <h1 className={styles.loginTitle}>Super admin</h1>
        <p className={styles.loginText} role="status">
          {message}
        </p>
      </div>
    </div>
  );
}

interface AdminLoginProps {
  usingInitialPassword: boolean;
  notice?: string;
  onSuccess: (session: AdminSession) => void;
}

function AdminLogin({ usingInitialPassword, notice, onSuccess }: AdminLoginProps) {
  const { content } = useSite();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!password) {
      setError('Digite a senha para entrar.');
      return;
    }

    setPending(true);
    setError('');
    const result = await loginAdmin(password);
    if (result.ok) {
      setPassword('');
      setPending(false);
      onSuccess(result.session);
      return;
    }
    setPending(false);
    setError(result.error);
  }

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginCard}>
        <span className={styles.loginBrand}>
          <BrandLogo />
        </span>
        <h1 className={styles.loginTitle}>Super admin</h1>
        <p className={styles.loginText}>
          Área restrita para gerenciar produtos, textos, categorias e o WhatsApp
          que recebe os pedidos da {content.brand.name}.
        </p>

        {notice && !error && (
          <p className={styles.loginError} role="status">
            {notice}
          </p>
        )}

        <form className={styles.loginForm} onSubmit={handleSubmit}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Senha de acesso</span>
            <span className={styles.inlineRow}>
              <input
                className={styles.input}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                autoFocus
                disabled={pending}
                value={password}
                placeholder="Digite sua senha"
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError('');
                }}
              />
              <button
                type="button"
                className={styles.iconButton}
                style={{
                  borderColor: 'var(--color-line-dark)',
                  background: 'var(--color-white)',
                  color: 'var(--color-text)',
                }}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setShowPassword((current) => !current)}
              >
                {showPassword ? (
                  <EyeOff size={15} strokeWidth={1.9} />
                ) : (
                  <Eye size={15} strokeWidth={1.9} />
                )}
              </button>
            </span>
          </label>

          {error && (
            <p className={styles.loginError} role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className={`${styles.button} ${styles.buttonPrimary}`}
            style={{ minHeight: 44 }}
          >
            {pending ? 'Entrando...' : 'Entrar no painel'}
          </button>
        </form>

        {usingInitialPassword && (
          <p className={styles.loginHint}>
            O painel ainda está com a senha inicial definida no servidor. Entre
            com ela e troque em “Segurança e backup”.
          </p>
        )}

        <Link className={styles.loginBack} to="/">
          <ArrowLeft size={14} strokeWidth={2} />
          Voltar para o site
        </Link>
      </div>
    </div>
  );
}

interface AdminShellProps {
  session: AdminSession;
  onLogout: () => void | Promise<void>;
  onSessionChange: (session: AdminSession) => void;
}

function AdminShell({ session, onLogout, onSessionChange }: AdminShellProps) {
  const { content, syncState, syncError, retrySync } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveTab(searchParams.get('aba'));
  const activeMeta =
    tabs.find((tab) => tab.id === activeTab) ?? tabs[0];

  function goToTab(tab: TabId) {
    setSearchParams({ aba: tab });
  }

  function renderSection() {
    switch (activeTab) {
      case 'produtos':
        return <ProductsSection />;
      case 'categorias':
        return <CategoriesSection />;
      case 'whatsapp':
        return <WhatsAppSection />;
      case 'home':
        return <HomeSection />;
      case 'loja':
        return <StoreSection />;
      case 'marca':
        return <BrandSection />;
      case 'rodape':
        return <FooterSection />;
      case 'seguranca':
        return (
          <SecuritySection session={session} onSessionChange={onSessionChange} />
        );
      default:
        return <OverviewSection />;
    }
  }

  function countForTab(tab: TabId): number | null {
    if (tab === 'produtos') return content.products.length;
    if (tab === 'categorias') return content.categories.length;
    return null;
  }

  const syncLabel =
    syncState === 'saving'
      ? 'Salvando...'
      : syncState === 'saved'
        ? 'Tudo salvo no servidor'
        : syncState === 'error'
          ? 'Falha ao salvar'
          : null;

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHead}>
          <span className={styles.sidebarBrand}>
            <BrandLogo inverted compact />
          </span>
          <span className={styles.sidebarTag}>Super admin</span>
        </div>

        <nav className={styles.nav} aria-label="Seções do painel">
          {tabGroups.map((group) => (
            <div key={group} style={{ display: 'contents' }}>
              <span className={styles.navLabel}>{group}</span>
              {tabs
                .filter((tab) => tab.group === group)
                .map((tab) => {
                  const { Icon } = tab;
                  const count = countForTab(tab.id);
                  const isActive = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      className={`${styles.navItem} ${
                        isActive ? styles.navItemActive : ''
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => goToTab(tab.id)}
                    >
                      <Icon size={16} strokeWidth={1.9} />
                      <span>{tab.label}</span>
                      {count !== null && (
                        <span className={styles.navCount}>{count}</span>
                      )}
                    </button>
                  );
                })}
            </div>
          ))}
        </nav>

        <div className={styles.sidebarFoot}>
          <Link className={styles.viewSite} to="/" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={14} strokeWidth={1.9} />
            Ver site
          </Link>
          <button type="button" className={styles.logoutButton} onClick={() => void onLogout()}>
            <LogOut size={14} strokeWidth={1.9} />
            Sair do painel
          </button>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarTitle}>
            <strong>{activeMeta.label}</strong>
            <span>{content.brand.name} · super admin</span>
          </div>
          <div className={styles.topbarActions}>
            {syncLabel && (
              <span
                className={`${styles.savePill} ${
                  syncState === 'saved' ? '' : styles.savePillDirty
                }`}
                role="status"
                aria-live="polite"
              >
                {syncLabel}
              </span>
            )}
            <Link
              className={styles.topbarLink}
              to="/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={14} strokeWidth={1.9} />
              Ver site
            </Link>
          </div>
        </header>

        <main className={styles.content}>
          {syncState === 'error' && syncError && (
            <div
              className={styles.warningBox}
              role="alert"
              style={{
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                <AlertTriangle size={16} strokeWidth={2} />
                <span>
                  <strong>Não foi possível salvar.</strong> {syncError}
                </span>
              </span>
              <button
                type="button"
                className={`${styles.button} ${styles.buttonDanger} ${styles.buttonSmall}`}
                onClick={retrySync}
              >
                <RefreshCw size={13} strokeWidth={2} />
                Tentar novamente
              </button>
            </div>
          )}
          {renderSection()}
        </main>
      </div>
    </div>
  );
}

export function Admin() {
  const { content, isLoading } = useSite();
  const [session, setSession] = useState<AdminSession | null | undefined>(
    undefined,
  );
  const [usingInitialPassword, setUsingInitialPassword] = useState(false);
  const [notice, setNotice] = useState<string | undefined>(undefined);

  useEffect(() => {
    document.title = `Super admin | ${content.brand.name}`;
  }, [content.brand.name]);

  useEffect(() => {
    let active = true;
    function applyState(state: AdminSessionState) {
      if (state.authenticated) {
        setSession({
          username: state.username,
          mustChangePassword: state.mustChangePassword,
        });
        setUsingInitialPassword(state.mustChangePassword);
      } else {
        setSession(null);
        setUsingInitialPassword(state.usingInitialPassword);
      }
      setNotice(undefined);
    }

    getAdminSession()
      .then((state) => {
        if (active) applyState(state);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setSession(null);
        setNotice(
          getErrorMessage(
            error,
            'Não foi possível conectar ao servidor do painel. Tente novamente.',
          ),
        );
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      setSession(null);
      setUsingInitialPassword(false);
      setNotice('Sua sessão expirou. Entre novamente no painel.');
    }
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () =>
      window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  if (session === undefined) {
    return <AdminLoading message="Verificando sessão..." />;
  }

  if (!session) {
    return (
      <AdminLogin
        usingInitialPassword={usingInitialPassword}
        notice={notice}
        onSuccess={(nextSession) => {
          setSession(nextSession);
          setUsingInitialPassword(nextSession.mustChangePassword);
          setNotice(undefined);
        }}
      />
    );
  }

  if (isLoading) {
    return <AdminLoading message="Carregando conteúdo do site..." />;
  }

  return (
    <AdminShell
      session={session}
      onSessionChange={(nextSession) => {
        setSession(nextSession);
        setUsingInitialPassword(nextSession.mustChangePassword);
      }}
      onLogout={async () => {
        await logoutAdmin();
        setSession(null);
        setUsingInitialPassword(false);
        setNotice(undefined);
      }}
    />
  );
}
