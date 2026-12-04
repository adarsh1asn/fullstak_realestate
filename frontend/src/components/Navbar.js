'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();

  function logout() {
    signOut();
    router.push('/');
  }

  return (
    <header className="site-header">
      <Link className="brand" href="/">
        <img src="/logo.png" width="38" height="38" alt="" />
        <span>PropFinder</span>
      </Link>
      <nav aria-label="Main navigation">
        <Link href="/">Home</Link>
        <Link href="/properties?nearMe=1">Near Me</Link>
        <Link href="/properties?listingType=rent">Rent</Link>
        <Link href="/properties?listingType=sale">Buy</Link>
        <Link href="/properties">Map Search</Link>
        {user && <Link href="/favorites">Favorites</Link>}
        {user && <Link href="/dashboard">Dashboard</Link>}
        {user?.role === 'admin' && <Link href="/admin">Admin</Link>}
        {user && <Link href="/messages">Messages</Link>}
        {user && ['owner', 'agent'].includes(user.role) && <Link className="nav-cta" href="/add-property">List a home</Link>}
        {!user && !loading && <Link className="nav-cta" href="/login">Sign in</Link>}
        {!user && !loading && <Link href="/register">Create account</Link>}
        {user && <button className="nav-logout" onClick={logout}>Sign out</button>}
      </nav>
    </header>
  );
}
