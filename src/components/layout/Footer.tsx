import React, { useState } from 'react';
import {
  Linkedin,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  Clock,
  Award,
  BadgeCheck,
  Landmark,
  Factory,
  X,
  Lock,
} from 'lucide-react';
import './Footer.css';

// Editable constants for contact details, registration, and social links
const DEFAULT_SUPPORT_EMAIL = 'a2zinternplace@gmail.com';
const DEFAULT_PHONE_NUMBER = '8873838935';
const DEFAULT_OFFICE_ADDRESS = 'Near Dakbunglow Road Patna -800001';
const DEFAULT_WORKING_HOURS = 'Mon-Sat, 10 AM - 6 PM';
const REGISTRATION_NUMBER = 'XXXX';

const LINKEDIN_URL = 'https://www.linkedin.com';

export const Footer: React.FC = () => {
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const phoneNumber = DEFAULT_PHONE_NUMBER || '8873838935';
  const supportEmail = DEFAULT_SUPPORT_EMAIL || 'a2zinternplace@gmail.com';
  const officeAddress = DEFAULT_OFFICE_ADDRESS;
  const workingHours = DEFAULT_WORKING_HOURS;

  const cleanWhatsappDigits = phoneNumber.replace(/\D/g, '').replace(/^91/, '') || '8873838935';

  const socialLinks = [
    {
      name: 'LinkedIn',
      href: LINKEDIN_URL,
      icon: Linkedin,
      colorClass: 'a2z-social-linkedin',
    },
    {
      name: 'WhatsApp',
      href: `https://wa.me/91${cleanWhatsappDigits}`,
      icon: MessageCircle,
      colorClass: 'a2z-social-whatsapp',
    },
  ];

  const recognitionBadges = [
    {
      label: 'AICTE approved',
      href: '#aicte-certificate',
      icon: Award,
      colorClass: 'a2z-rec-aicte',
    },
    {
      label: 'ISO certified',
      href: '#iso-certificate',
      icon: BadgeCheck,
      colorClass: 'a2z-rec-iso',
    },
    {
      label: 'MCA registered',
      href: '#mca-registration',
      icon: Landmark,
      colorClass: 'a2z-rec-mca',
    },
    {
      label: 'MSME',
      href: '#msme-registration',
      icon: Factory,
      colorClass: 'a2z-rec-msme',
    },
  ];

  return (
    <footer className="no-print a2z-footer">
      <div className="a2z-footer-container">
        <div className="a2z-footer-grid a2z-footer-grid--two-col">
          {/* 1. Brand column */}
          <div className="a2z-brand-col">
            <div className="a2z-brand-header">
              <span className="a2z-logo-tile" aria-hidden="true">A2Z</span>
              <span className="a2z-brand-name">A2Z</span>
            </div>
            <p className="a2z-tagline">
              Internships, certified programs and placement support for students.
            </p>
            <div className="a2z-social-row" role="group" aria-label="Social media links">
              {socialLinks.map((item) => {
                const IconComponent = item.icon;
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.name}
                    className={`a2z-social-btn ${item.colorClass}`}
                  >
                    <IconComponent size={18} strokeWidth={1.75} aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* 2. Contact column */}
          <div className="a2z-contact-col">
            <h2 className="a2z-heading">Contact</h2>
            <div className="a2z-contact-card">
              <div className="a2z-contact-row">
                <Phone
                  size={18}
                  strokeWidth={1.75}
                  className="a2z-contact-icon"
                  aria-hidden="true"
                />
                <a href={`tel:${phoneNumber}`} className="a2z-contact-link">
                  {phoneNumber}
                </a>
              </div>
              <div className="a2z-contact-row">
                <Mail
                  size={18}
                  strokeWidth={1.75}
                  className="a2z-contact-icon"
                  aria-hidden="true"
                />
                <a href={`mailto:${supportEmail}`} className="a2z-contact-link">
                  {supportEmail}
                </a>
              </div>
              <div className="a2z-contact-row">
                <MapPin
                  size={18}
                  strokeWidth={1.75}
                  className="a2z-contact-icon"
                  aria-hidden="true"
                />
                <span className="a2z-contact-text">{officeAddress}</span>
              </div>
              <div className="a2z-contact-row">
                <Clock
                  size={18}
                  strokeWidth={1.75}
                  className="a2z-contact-icon"
                  aria-hidden="true"
                />
                <span className="a2z-contact-text">{workingHours}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recognition row */}
        <section className="a2z-recognition-section" aria-label="Recognition">
          <h2 className="a2z-heading">Recognition</h2>
          <div className="a2z-recognition-grid">
            {recognitionBadges.map((badge) => {
              const BadgeIcon = badge.icon;
              return (
                <a
                  key={badge.label}
                  href={badge.href}
                  className={`a2z-recognition-tile ${badge.colorClass}`}
                >
                  <BadgeIcon
                    size={18}
                    strokeWidth={1.75}
                    className="a2z-recognition-icon"
                    aria-hidden="true"
                  />
                  <span className="a2z-recognition-label">{badge.label}</span>
                </a>
              );
            })}
          </div>
        </section>

        {/* Privacy Policy */}
        <div className="a2z-privacy-row">
          <button
            type="button"
            onClick={() => setShowPrivacyModal(true)}
            className="a2z-privacy-link"
          >
            Privacy policy
          </button>
        </div>

        {/* Bottom bar */}
        <div className="a2z-bottom-bar">
          <span className="a2z-bottom-copy">
            &copy; 2026 CDS Private Limited. All rights reserved.
          </span>
          <span className="a2z-bottom-reg">
            Registered under CDS Private Limited &middot; Reg. no. {REGISTRATION_NUMBER}
          </span>
        </div>
      </div>

      {/* Small white Privacy Policy popover/modal */}
      {showPrivacyModal && (
        <div
          className="a2z-policy-overlay"
          onClick={() => setShowPrivacyModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="a2z-policy-title"
        >
          <div
            className="a2z-policy-box"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="a2z-policy-header">
              <div className="a2z-policy-title-wrap">
                <Lock size={15} strokeWidth={1.75} className="a2z-policy-lock" aria-hidden="true" />
                <h3 id="a2z-policy-title" className="a2z-policy-title">Privacy policy</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                aria-label="Close privacy policy"
                className="a2z-policy-close"
              >
                <X size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="a2z-policy-body">
              <p>
                We collect personal and academic details submitted through our admission, internship, placement, and certificate verification forms solely to process requests and support students. Your data is never sold to third parties.
              </p>
              <p>
                For privacy requests, contact{' '}
                <a href={`tel:${phoneNumber}`} className="a2z-policy-contact-link">
                  {phoneNumber}
                </a>{' '}
                or{' '}
                <a href={`mailto:${supportEmail}`} className="a2z-policy-contact-link">
                  {supportEmail}
                </a>.
              </p>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
