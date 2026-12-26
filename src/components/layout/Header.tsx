import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Menu } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { setMenu } from '../../features/ui/uiSlice';
import { Logo } from './Logo';
import { NavLinks } from './NavLinks';
import { LangSwitcher } from './LangSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { CartButton, CartNavLink } from './CartButton';
import { UserMenu } from './UserMenu';
import { MobileMenu } from './MobileMenu';

export function Header() {
  const dispatch = useAppDispatch();
  const favCount = useAppSelector((s) => s.favorites.items.length);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header className={`header ${scrolled ? 'header--scrolled' : ''}`}>
        <div className="container header__inner">
          <Logo />
          <NavLinks className="nav hide-phone">
            <CartNavLink />
          </NavLinks>
          <div className="header__actions">
            <span className="hide-phone">
              <LangSwitcher />
            </span>
            <ThemeToggle />
            <Link to="/favorites" className="icon-btn badge-wrap hide-mobile" aria-label="favorites">
              <Heart size={19} />
              {favCount > 0 && <span className="badge">{favCount}</span>}
            </Link>
            <CartButton />
            <UserMenu />
            <button className="icon-btn burger" onClick={() => dispatch(setMenu(true))} aria-label="menu">
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>
      {/* меню вне шапки: backdrop-filter шапки иначе запирает position: fixed внутри неё */}
      <MobileMenu />
    </>
  );
}
