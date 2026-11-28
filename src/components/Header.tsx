import { ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export type ActivePage = 'boutique' | 'billing';

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  cartCount: number;
  onOpenBag: () => void;
}

export function Header({
  activePage,
  onNavigate,
  cartCount,
  onOpenBag,
}: HeaderProps) {
  const { user, signInWithGoogle, signOut } = useAuth();
  const firstName = user?.displayName?.split(' ')[0] || user?.email?.split('@')[0];

  return (
    <header className="sticky top-0 z-40 bg-[#EEF5FB]/95 backdrop-blur-md border-b border-[#CADCEB]">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('boutique')}
          className="font-editorial text-2xl sm:text-[26px] font-semibold tracking-[0.22em] text-[#1B2A3B] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#376086] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          ELEGANCE
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-6 sm:gap-8 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onNavigate('boutique')}
            className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 border-b ${
              activePage === 'boutique'
                ? 'text-[#1B2A3B] border-[#4A7BA7]'
                : 'text-[#4F647A] border-transparent hover:text-[#1B2A3B] hover:border-[#9CC0DF]'
            }`}
          >
            Boutique
          </button>

          <button
            type="button"
            onClick={() => onNavigate('billing')}
            className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 border-b ${
              activePage === 'billing'
                ? 'text-[#1B2A3B] border-[#4A7BA7]'
                : 'text-[#4F647A] border-transparent hover:text-[#1B2A3B] hover:border-[#9CC0DF]'
            }`}
          >
            Billing &amp; Invoice
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => {
                void signOut();
              }}
              title={`Signed in as ${user.email || firstName}. Click to sign out.`}
              className="hidden sm:inline-block py-1 text-[#4F647A] hover:text-[#1B2A3B] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer border-b border-transparent hover:border-[#CADCEB]"
            >
              {firstName} · Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                void signInWithGoogle();
              }}
              className="hidden sm:inline-block py-1 text-[#4F647A] hover:text-[#1B2A3B] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer border-b border-transparent hover:border-[#CADCEB]"
            >
              Sign In
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2.5 px-4 py-2 text-xs sm:text-sm font-medium bg-[#1B2A3B] text-[#F4F9FD] rounded-md hover:bg-[#2A3F57] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#BDD6EC]" aria-hidden="true" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
