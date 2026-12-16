import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';

const emptyForm = { name: '', mobile: '', email: '', subject: '', message: '' };

function ContactPage() {
  const location = useLocation();
  const selectedService = location.state?.service || '';
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    subject: selectedService ? `Service enquiry: ${selectedService}` : '',
  }));
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const submit = async (event) => {
    event.preventDefault();
    setSending(true); setError(''); setToast('');
    try {
      await api.post('/contact', form);
      setForm(emptyForm);
      setToast('Your enquiry was sent successfully.');
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } catch (error) {
      setError(error.response?.data?.message || (error.request
        ? 'Unable to connect to the server. Please try again shortly.'
        : 'Unable to send your enquiry. Please try again.'));
    } finally { setSending(false); }
  };

  const change = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  return (
    <div className="page-shell contact-layout">
      {toast && <div className="admin-success-toast" role="status" aria-live="polite">{toast}</div>}
      <div>
        <h1>Contact Agent</h1>
        <p><strong>Agent Name:</strong> K PONRANGAM</p>
        <p><strong>Mobile:</strong> +91 93815 04133</p>
        <p><strong>Email:</strong> ponrangam1964@gmail.com</p>
        <p><strong>WhatsApp:</strong> +91 93815 04133</p>
        <p><strong>Address:</strong> 2/9, 9th Street, Samayapuram Nagar, Porur, Chennai - 600116</p>
      </div>

      <form className="form-card" onSubmit={submit}>
        <h3>Send a Message</h3>
        <input placeholder="Name" value={form.name} onChange={change('name')} required />
        <input placeholder="Mobile" value={form.mobile} onChange={change('mobile')} />
        <input type="email" placeholder="Email" value={form.email} onChange={change('email')} />
        <input placeholder="Subject" value={form.subject} onChange={change('subject')} />
        <textarea placeholder="Message" rows="5" value={form.message} onChange={change('message')} required />
        {error && <p className="form-status form-status-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? 'Sending…' : 'Send Enquiry'}</button>
      </form>
    </div>
  );
}

export default ContactPage;
