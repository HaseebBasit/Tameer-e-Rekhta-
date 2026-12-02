import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { ShieldCheck, Lock, Database, Mail } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { siteConfig } from "@/data/site";

export const metadata: Metadata = {
  title: "Privacy Policy | Ta'meer-e-Rekhta",
  description:
    "Privacy Policy for Ta'meer-e-Rekhta (Tameer-e-Rekhta Media Bank & Public Portal), detailing data handling, Google Drive API Limited Use compliance, and contact information.",
};

export default function PrivacyPolicyPage() {
  const effectiveDate = "December 2, 2026";

  return (
    <div className="py-10 sm:py-16">
      <Container size="narrow">
        <div className="space-y-10">
          {/* Header */}
          <div className="space-y-4 border-b border-gray-200 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-mint text-brand-dark text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-emerald" />
              <span>Privacy &amp; Data Protection</span>
            </div>

            <h1 className="font-heading font-black text-3xl sm:text-4xl text-brand-pitch tracking-tight">
              Privacy Policy
            </h1>

            <p className="text-sm text-gray-500">
              Effective Date: {effectiveDate} &bull; Organization: {siteConfig.name} ({siteConfig.nameUrdu})
            </p>
          </div>

          {/* Sections */}
          <div className="space-y-8 text-gray-700 text-sm sm:text-base leading-relaxed">
            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-brand-pitch">
                1. Who We Are
              </h2>
              <p>
                {siteConfig.name} (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) is a
                youth-led non-profit literary, leadership, and humanitarian welfare organization
                operating across Pakistan ({siteConfig.contact.address}). This Privacy Policy
                explains how we collect, use, store, and protect information through our public
                website and internal administrative portal, including the Tameer-e-Rekhta Media Bank.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-brand-pitch">
                2. Information We Collect
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Public Form Submissions:</strong> When you submit a contact inquiry,
                  volunteer application, or donation confirmation, we collect only the details
                  you voluntarily provide (such as your name, email address, phone number, city,
                  message, or transaction reference).
                </li>
                <li>
                  <strong>Authorized Portal Accounts:</strong> Approved team members and
                  administrators who access the internal portal have organizational account
                  records (name, role, department, and email address) managed strictly by
                  authorized administrators.
                </li>
                <li>
                  <strong>Media Bank Google Drive Integration:</strong> Only the designated
                  organization Super Admin authorizes OAuth access to the organization&apos;s
                  Google Drive storage account to store and serve official Media Bank assets.
                </li>
              </ul>
            </section>

            <section className="space-y-3 card-soft rounded-2xl p-6 border border-gray-100 bg-white/80">
              <div className="flex items-center gap-2.5 text-brand-pitch">
                <Database className="w-5 h-5 text-brand-emerald shrink-0" />
                <h2 className="font-heading font-bold text-xl">
                  3. Google API Services &amp; Google Drive Data Usage
                </h2>
              </div>
              <p>
                Tameer-e-Rekhta Media Bank requests only the minimal, non-sensitive OAuth 2.0 scope{" "}
                <code className="px-1.5 py-0.5 rounded bg-gray-100 text-xs font-mono text-gray-800">
                  https://www.googleapis.com/auth/drive.file
                </code>{" "}
                for server-side organizational media management.
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Strict Per-App Scope:</strong> The application accesses, creates,
                  retrieves, and deletes only files created or managed directly by Tameer-e-Rekhta
                  Media Bank inside the organization&apos;s designated Google Drive folder. It does
                  not access, read, or modify unrelated files in any user&apos;s Google Drive.
                </li>
                <li>
                  <strong>No Third-Party Sharing or Monetization:</strong> Google user data and
                  stored organizational media are never sold, rented, used for advertising, or
                  transferred to unauthorized third parties.
                </li>
                <li>
                  <strong>Limited Use Compliance:</strong> Tameer-e-Rekhta Media Bank&apos;s use and
                  transfer of information received from Google APIs adheres to the{" "}
                  <a
                    href="https://developers.google.com/terms/api-services-user-data-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-emerald font-semibold hover:underline"
                  >
                    Google API Services User Data Policy
                  </a>
                  , including the Limited Use requirements.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <div className="flex items-center gap-2.5 text-brand-pitch">
                <Lock className="w-5 h-5 text-brand-emerald shrink-0" />
                <h2 className="font-heading font-bold text-xl">
                  4. Security &amp; Retention
                </h2>
              </div>
              <p>
                OAuth credentials and refresh tokens used by the backend service are encrypted at
                rest using AES-256-GCM encryption and are never exposed to client browsers or
                public logs. Public inquiry and volunteer records are retained only as long as
                necessary for organizational operations, compliance, or until deletion is requested.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-brand-pitch">
                5. Your Rights &amp; Data Deletion
              </h2>
              <p>
                You may request access to, correction of, or deletion of personal information you
                submitted through our public forms at any time. Authorized Google account holders
                may also revoke the application&apos;s Drive access at any time from their Google
                Account security permissions page.
              </p>
            </section>

            <section className="space-y-3">
              <div className="flex items-center gap-2.5 text-brand-pitch">
                <Mail className="w-5 h-5 text-brand-emerald shrink-0" />
                <h2 className="font-heading font-bold text-xl">
                  6. Contact Us
                </h2>
              </div>
              <p>
                If you have questions regarding this Privacy Policy or data handling practices,
                please contact us:
              </p>
              <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm space-y-1">
                <p>
                  <strong>Organization:</strong> {siteConfig.name}
                </p>
                <p>
                  <strong>Email:</strong>{" "}
                  <a
                    href={`mailto:${siteConfig.contact.email}`}
                    className="text-brand-emerald font-medium hover:underline"
                  >
                    {siteConfig.contact.email}
                  </a>
                </p>
                <p>
                  <strong>Phone / WhatsApp:</strong> {siteConfig.contact.phone}
                </p>
                <p>
                  <strong>Regions:</strong> {siteConfig.contact.address}, {siteConfig.contact.country}
                </p>
              </div>
            </section>

            <div className="pt-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4 text-sm">
              <Link href="/" className="text-brand-emerald font-semibold hover:underline">
                &larr; Back to Home
              </Link>
              <Link href="/terms" className="text-brand-emerald font-semibold hover:underline">
                View Terms of Service &rarr;
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
