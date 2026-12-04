'use client';

import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, loading, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  function closeMenu() {
    setMenuOpen(false);
  }

  function logout() {
    signOut();
    setMenuOpen(false);
    router.push('/');
  }

  return (
    <header className="site-header">
      <Link className="brand" href="/" onClick={closeMenu}>
        <img src="/logo.png" width="38" height="38" alt="" />
        <span>PropFinder</span>
      </Link>
      <button
        type="button"
        className="nav-toggle alt"
        aria-expanded={menuOpen}
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      <nav className={menuOpen ? 'open' : ''} aria-label="Main navigation">
        <Link href="/" onClick={closeMenu}>Home</Link>
        <Link href="/properties?nearMe=1" onClick={closeMenu}>Near Me</Link>
        <Link href="/properties?listingType=rent" onClick={closeMenu}>Rent</Link>
        <Link href="/properties?listingType=sale" onClick={closeMenu}>Buy</Link>
        <Link href="/properties" onClick={closeMenu}>Map Search</Link>
        {user && <Link href="/favorites" onClick={closeMenu}>Favorites</Link>}
        {user && <Link href="/dashboard" onClick={closeMenu}>Dashboard</Link>}
        {user?.role === 'admin' && <Link href="/admin" onClick={closeMenu}>Admin</Link>}
        {user && <Link href="/messages" onClick={closeMenu}>Messages</Link>}
        {user && ['owner', 'agent'].includes(user.role) && <Link className="nav-cta" href="/add-property" onClick={closeMenu}>List a home</Link>}
        {!user && !loading && <Link className="nav-cta" href="/login" onClick={closeMenu}>Sign in</Link>}
        {!user && !loading && <Link href="/register" onClick={closeMenu}>Create account</Link>}
        {user && <button className="nav-logout" onClick={logout}>Sign out</button>}
      </nav>
    </header>
  );
}
