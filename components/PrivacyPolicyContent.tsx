import React from 'react';

const PrivacyPolicyContent: React.FC = () => {
  return (
    <div className="prose prose-sm [&_p]:text-[12px] [&_li]:text-[12px] [&_h2]:text-[14px] mx-auto">
      <h2>Privacy Policy</h2>

      <h2>1. Overview</h2>
      <p>
        Ontario Educational Research Consortium (“OERC,” “we,” “our,” or “us”) is committed to protecting your privacy. This Privacy Policy explains how personal information is collected, used, and safeguarded when you visit OERC.ca.
      </p>

      <h2>2. Information We Collect</h2>
      <p>We collect only one type of personal information:</p>
      <ul>
        <li>Email address, which is voluntarily provided by users who subscribe to receive newsletters, research updates, or other communications from OERC.</li>
      </ul>
      <p>We do not collect names, phone numbers, mailing addresses, payment information, or any other personal data.</p>

      <h2>3. Purpose of Collection</h2>
      <p>Your email address is collected and used solely to:</p>
      <ul>
        <li>Send newsletters, research publications, and organizational updates</li>
        <li>Communicate information you have expressly opted to receive</li>
      </ul>
      <p>We do not use email addresses for advertising, tracking, profiling, or automated decision-making.</p>

      <h2>4. Unsubscribing and Withdrawal of Consent</h2>
      <p>You may withdraw your consent and unsubscribe at any time by:</p>
      <ul>
        <li>Clicking the “Unsubscribe” link at the bottom of any email we send you</li>
        <li>Contacting us directly at <a href="mailto:contact@oerc.ca">contact@oerc.ca</a> and requesting removal from our mailing list</li>
      </ul>
      <p>Once you unsubscribe, your email address will no longer be used for communications from OERC.</p>

      <h2>5. Information Sharing</h2>
      <p>OERC does not sell, rent, trade, or share your email address with third parties.</p>
      <p>Email addresses may be processed by trusted email service providers used only for distributing OERC communications, under strict confidentiality and data-protection obligations.</p>

      <h2>6. Data Security</h2>
      <p>We implement reasonable technical and organizational safeguards to protect email addresses from unauthorized access, disclosure, loss, or misuse. While no method of transmission or storage is completely secure, we take appropriate measures to safeguard your information.</p>

      <h2>7. Data Retention</h2>
      <p>If you unsubscribe, your email address is removed from our active mailing list and we stop sending you communications. We keep a record of your address and the date you unsubscribed so that we can honour your request. You may ask us to delete this record entirely by contacting <a href="mailto:contact@oerc.ca">contact@oerc.ca</a>.</p>

      <h2>8. Children’s Privacy</h2>
      <p>OERC.ca is not intended for children under the age of 16. We do not knowingly collect personal information from children.</p>

      <h2>9. Changes to This Privacy Policy</h2>
      <p>This Privacy Policy may be updated from time to time. Any changes will be posted on this page.</p>

      <h2>10. Contact Information</h2>
      <p>If you have questions or concerns about this Privacy Policy or your personal information, please contact:</p>
      <p>Ontario Educational Research Consortium (OERC)<br />Email: contact@oerc.ca</p>
    </div>
  );
};

export default PrivacyPolicyContent;
