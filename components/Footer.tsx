import React from 'react';
import { Mail, Linkedin } from 'lucide-react';
import { Link } from 'react-router-dom';

const QUICK_LINKS = [
  { label: 'Get Involved', to: '/membership' },
  { label: 'Research', to: '/research' },
  { label: 'FAQs', to: '/faq' },
  { label: 'Privacy Policy', to: '/privacy' },
];

const Footer: React.FC = () => {
  return (
    <footer className="bg-brand-900 text-white pt-12 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-xl font-serif font-bold mb-4">OERC</h3>
            <p className="text-brand-100 text-sm leading-relaxed">
              Dedicated to advancing education in Ontario and around the world through rigorous research, collaboration, and data.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm text-brand-100">
              {QUICK_LINKS.map(link => (
                <li key={link.to}>
                  <Link to={link.to} className="hover:text-white transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-4">Contact Us</h3>
            <div className="space-y-3 text-sm text-brand-100">
              <p>Have questions or need more information? We’re happy to help!</p>
              <a href="mailto:contact@oerc.ca" className="flex items-center hover:text-white transition-colors">
                <Mail className="h-4 w-4 mr-2" />
                <span>contact@oerc.ca</span>
              </a>
              <a
                href="https://www.linkedin.com/company/oerc-ca"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center hover:text-white transition-colors"
              >
                <Linkedin className="h-4 w-4 mr-2" />
                <span>Follow us on LinkedIn</span>
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-brand-800 pt-8 flex flex-col md:flex-row justify-between items-center text-sm text-brand-300">
          <p>&copy; {new Date().getFullYear()} Ontario Educational Research Consortium. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
