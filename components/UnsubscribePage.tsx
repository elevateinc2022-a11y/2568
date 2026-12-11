import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Loader2, MailX } from 'lucide-react';
import { supabase } from '../supabaseClient';

// Opened from the "Unsubscribe" link at the bottom of newsletter emails:
// /unsubscribe/?token=<the subscriber's unsubscribe_token>.
// The visitor confirms with a button, so that email scanners which open every
// link in a message cannot unsubscribe people by accident.

const TOKEN_FORMAT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Status = 'ready' | 'working' | 'done' | 'failed';

const UnsubscribePage: React.FC = () => {
  const [params] = useSearchParams();
  const token = (params.get('token') || '').trim();
  const validLink = TOKEN_FORMAT.test(token);
  const [status, setStatus] = useState<Status>('ready');
  // true = the link itself is the problem; false = a temporary error, worth retrying
  const [unknownLink, setUnknownLink] = useState(false);

  const handleUnsubscribe = async () => {
    setStatus('working');
    const { data, error } = await supabase.rpc('unsubscribe_newsletter', { p_token: token });
    if (error) {
      console.error('Unsubscribe error:', error);
      setUnknownLink(false);
      setStatus('failed');
    } else if (data !== true) {
      setUnknownLink(true);
      setStatus('failed');
    } else {
      setStatus('done');
    }
  };

  const contactLine = (
    <>
      please email <a href="mailto:contact@oerc.ca" className="text-brand-600 hover:underline">contact@oerc.ca</a> and we will remove you.
    </>
  );

  return (
    <div className="py-20 bg-slate-50 min-h-screen">
      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 md:p-12 text-center">
          {status === 'done' ? (
            <>
              <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-6 text-green-600">
                <Check className="h-8 w-8" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-slate-900 mb-4">You are unsubscribed</h1>
              <p className="text-slate-600 leading-relaxed mb-6">
                You will no longer receive the OERC newsletter. Changed your mind? You can subscribe again at any time on our{' '}
                <Link to="/membership" className="text-brand-600 hover:underline">Get Involved</Link> page.
              </p>
              <Link to="/" className="text-brand-600 font-medium hover:underline">Back to the home page</Link>
            </>
          ) : !validLink || (status === 'failed' && unknownLink) ? (
            <>
              <div className="w-16 h-16 mx-auto bg-slate-100 rounded-full flex items-center justify-center mb-6 text-slate-500">
                <MailX className="h-8 w-8" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-slate-900 mb-4">This link did not work</h1>
              <p className="text-slate-600 leading-relaxed">
                The unsubscribe link is incomplete or no longer valid. To stop receiving the OERC newsletter, {contactLine}
              </p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 mx-auto bg-brand-100 rounded-full flex items-center justify-center mb-6 text-brand-600">
                <MailX className="h-8 w-8" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-slate-900 mb-4">Unsubscribe from the OERC newsletter?</h1>
              <p className="text-slate-600 leading-relaxed mb-8">
                You will stop receiving research updates and event announcements from us.
              </p>
              {status === 'failed' && (
                <p className="text-red-700 bg-red-50 border border-red-200 p-3 rounded-md text-sm mb-6">
                  Something went wrong and you have not been unsubscribed. Please try again, or {contactLine}
                </p>
              )}
              <button
                onClick={handleUnsubscribe}
                disabled={status === 'working'}
                className="inline-flex items-center justify-center bg-brand-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-brand-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {status === 'working' && <Loader2 className="h-5 w-5 animate-spin mr-2" />}
                {status === 'working' ? 'Unsubscribing...' : 'Yes, unsubscribe me'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UnsubscribePage;
