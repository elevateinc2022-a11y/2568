import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Check, Loader2 } from 'lucide-react';
import { supabase } from '../supabaseClient';

type Status = 'idle' | 'sending' | 'success' | 'error';

const MembershipPage: React.FC = () => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || status === 'sending') return;
    setStatus('sending');

    let { error } = await supabase
      .from('newsletter_subscribers')
      .insert({ email });

    // Already on the list (error 23505 = duplicate email). If they had unsubscribed,
    // this makes them active again; if they are still subscribed it changes nothing.
    if (error?.code === '23505') {
      ({ error } = await supabase.rpc('resubscribe_newsletter', { p_email: email }));
    }

    if (error) {
      console.error('Supabase subscription error:', error);
      setStatus('error');
    } else {
      setNewsletterEmail('');
      setStatus('success');
    }
  };

  return (
    <div className="py-20 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-serif font-bold text-slate-900 mb-4">Get Involved</h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Become part of a community working to improve education in Ontario and around the world.
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 md:p-12 mb-12">
                <p className="text-lg text-slate-700 leading-relaxed">
                    Join a dynamic community committed to advancing educational practice in Ontario and around the world. By subscribing to our mailing list, you will gain timely updates on research findings, access to curated resources and data, and opportunities to participate in conferences, workshops, and professional gatherings. Our network fosters collaboration among educators, researchers, and stakeholders, supporting knowledge sharing and informed decision-making to strengthen teaching and learning. Stay connected and engaged with initiatives that aim to improve learning outcomes and educational equity for all.
                </p>
            </div>
        </div>

        <div className="max-w-4xl mx-auto bg-brand-900 rounded-2xl p-8 md:p-12 text-center text-white mb-20 mt-8">
            <div className="flex justify-center mb-6">
                <div className="bg-brand-800 p-4 rounded-full">
                    <Mail className="h-8 w-8 text-brand-300" />
                </div>
            </div>
            <h2 className="text-2xl font-serif font-bold mb-4">Subscribe to our Mailing List</h2>
            <p className="text-brand-100 mb-8 max-w-2xl mx-auto">
                Subscribe to our newsletter to receive latest updates.
            </p>
            {status === 'success' ? (
                <div role="status" className="bg-green-500/20 border border-green-500/50 text-green-100 px-6 py-4 rounded-lg inline-flex items-center">
                    <Check className="h-5 w-5 mr-2 shrink-0" />
                    <span>You are subscribed. Please check your inbox for a welcome email.</span>
                </div>
            ) : (
                <div className="max-w-md mx-auto">
                    <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-4 mb-4">
                        <input
                            type="email"
                            required
                            value={newsletterEmail}
                            onChange={(e) => setNewsletterEmail(e.target.value)}
                            placeholder="Enter your email address"
                            aria-label="Email address"
                            className="flex-1 px-4 py-3 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-400"
                        />
                        <button
                            type="submit"
                            disabled={status === 'sending'}
                            className="inline-flex items-center justify-center bg-brand-500 hover:bg-brand-400 text-white font-bold px-6 py-3 rounded-lg transition-colors shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {status === 'sending' && <Loader2 className="h-5 w-5 animate-spin mr-2" />}
                            {status === 'sending' ? 'Subscribing...' : 'Subscribe'}
                        </button>
                    </form>
                    {status === 'error' && (
                        <p role="alert" className="bg-red-500/20 border border-red-400/50 text-red-100 text-sm px-4 py-3 rounded-lg mb-4">
                            We could not subscribe you just now. Please try again in a moment, or email us at{' '}
                            <a href="mailto:contact@oerc.ca" className="underline">contact@oerc.ca</a>.
                        </p>
                    )}
                    <p className="text-xs text-brand-300">
                        You can unsubscribe at any time using the link at the bottom of our emails. See our{' '}
                        <Link to="/privacy" className="underline hover:text-white">Privacy Policy</Link>.
                    </p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default MembershipPage;
