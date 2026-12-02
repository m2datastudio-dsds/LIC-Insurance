import { Outlet, Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Bell, Mail, Menu, Phone, X } from 'lucide-react';
import api from '../services/api';

function MainLayout() {
  const location = useLocation();
  const [contact, setContact] = useState({ phone: '+91 93815 04133', email: 'ponrangam1964@gmail.com' });
  const [notificationCount, setNotificationCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const adminToken = localStorage.getItem('adminToken');
  const insuranceTheme = location.pathname.includes('real-estate') ? 'real-estate-theme' : location.pathname.startsWith('/health-insurance') ? 'health-site-theme' : location.pathname.startsWith('/life-insurance') ? 'life-site-theme' : '';
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);
  useEffect(() => {
    api.get('/agent-profile').then((response) => {
      const profile = response.data.data || {};
      setContact((current) => ({ phone: profile.phone || current.phone, email: profile.email || current.email }));
    }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!adminToken) { setNotificationCount(0); return undefined; }
    const loadCount = async () => {
      try {
        const headers = { Authorization: `Bearer ${adminToken}` };
        const [contacts, enquiries] = await Promise.all([
          api.get('/contact', { headers }),
          api.get('/enquiries', { headers }),
        ]);
        const unreadContacts = (contacts.data.data || []).filter((item) => item.status === 'NEW').length;
        const unreadEnquiries = (enquiries.data.data || []).filter((item) => item.status === 'NEW').length;
        setNotificationCount(unreadContacts + unreadEnquiries);
      } catch { setNotificationCount(0); }
    };
    loadCount();
    const timer = window.setInterval(loadCount, 30000);
    window.addEventListener('admin-notifications-refresh', loadCount);
    return () => { window.clearInterval(timer); window.removeEventListener('admin-notifications-refresh', loadCount); };
  }, [adminToken, location.pathname]);
  return (
    <div className={`site-shell ${insuranceTheme}`}>
      <header className="topbar">
        <Link className="brand-wrap" to="/" aria-label="LIC Agent home">
          <img className="lic-full-logo" src="/lic-logo-transparent.png" alt="Life Insurance Corporation of India" />
          <img className="star-full-logo" src="/star-health-watermark.svg" alt="Star Health Insurance" />
        </Link>

        <nav className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <Link to="/" onClick={() => setMenuOpen(false)}>Home</Link>
          <Link to="/life-insurance" onClick={() => setMenuOpen(false)}>Life Insurance</Link>
          <Link to="/health-insurance" onClick={() => setMenuOpen(false)}>Health Insurance</Link>
          <Link to="/real-estate" onClick={() => setMenuOpen(false)}>Real Estate</Link>
          <Link to="/about" onClick={() => setMenuOpen(false)}>About</Link>
          <Link className="mobile-nav-enquire" to="/contact" onClick={() => setMenuOpen(false)}>Enquire Now</Link>
          <div className="mobile-nav-contact">
            <a href={`tel:${contact.phone.replace(/\s+/g, '')}`}><Phone size={17}/>{contact.phone}</a>
            <a href={`mailto:${contact.email}`}><Mail size={17}/>{contact.email}</a>
          </div>
        </nav>

        <div className="nav-actions">
          <div className="header-contact-stack">
            <a className="header-contact-link" href={`tel:${contact.phone.replace(/\s+/g, '')}`}><Phone size={15}/><span>{contact.phone}</span></a>
            <a className="header-contact-link" href={`mailto:${contact.email}`}><Mail size={15}/><span>{contact.email}</span></a>
          </div>
          <Link className="btn btn-primary btn-small" to="/contact">Enquire Now</Link>
          <button className="menu-btn" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
          <span className="notification-bell" aria-label={adminToken ? `${notificationCount} new enquiries` : 'Notifications'} title={adminToken ? `${notificationCount} new enquiries` : 'Notifications'}><Bell size={21}/>{adminToken && notificationCount > 0 && <span>{notificationCount > 99 ? '99+' : notificationCount}</span>}</span>
        </div>
      </header>

      <main className="page-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-grid">
            <div className="footer-brand-block">
              <div className="brand-inline">
                <span className="brand-mark">◎</span>
                <span>LIC AGENT</span>
              </div>
              <p>Professional assistance for health insurance, life insurance, and real estate solutions.</p>
            </div>

            <div>
              <h4>Legal</h4>
              <ul>
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
                <li>Insurance Disclosure</li>
              </ul>
            </div>

            <div>
              <h4>Services</h4>
              <ul>
                <li>Real Estate RERA</li>
                <li>Contact Support</li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <p>© 2024 LIC Agent Services. Secure Your Family’s Future. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default MainLayout;
