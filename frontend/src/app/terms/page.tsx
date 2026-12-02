import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { FileText } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { siteConfig } from "@/data/site";

export const metadata: Metadata = {
  title: "Terms of Service | Ta'meer-e-Rekhta",
  description:
    "Terms of Service governing use of the Ta'meer-e-Rekhta website, public volunteer and donation forms, and internal administrative portal.",
};

export default function TermsOfServicePage() {
  const effectiveDate = "December 2, 2026";

  return (
    <div className="py-10 sm:py-16">
      <Container size="narrow">
        <div className="space-y-10">
          {/* Header */}
          <div className="space-y-4 border-b border-gray-200 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-mint text-brand-dark text-xs font-semibold uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5 text-brand-emerald" />
              <span>Terms &amp; Conditions</span>
            </div>

            <h1 className="font-heading font-black text-3xl sm:text-4xl text-brand-pitch tracking-tight">
              Terms of Service
            </h1>

            <p className="text-sm text-gray-500">
              Effective Date: {effectiveDate} &bull; Organization: {siteConfig.name} ({siteConfig.nameUrdu})
            </p>
          </div>

          {/* Sections */}
          <div className="space-y-8 text-gray-700 text-sm sm:text-base leading-relaxed">
            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-brand-pitch">
                1. Acceptance of Terms
              </h2>
              <p>
                By accessing or using the {siteConfig.name} website and its associated digital
                services, you agree to comply with and be bound by these Terms of Service and our{" "}
                <Link href="/privacy" className="text-brand-emerald font-semibold hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-brand-pitch">
                2. Public Website, Events &amp; Community Forms
              </h2>
              <p>
                Our website provides public information about Urdu literary revival, youth
                leadership initiatives, community welfare drives, volunteer onboarding, and
                transparent donation channels. You agree to submit only accurate, lawful
                information through our contact, volunteer, and donation forms and not to attempt
                automated abuse or unauthorized access.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-brand-pitch">
                3. Authorized Portal &amp; Media Bank Access
              </h2>
              <p>
                Access to the internal administrative portal and Tameer-e-Rekhta Media Bank is
                restricted strictly to authorized team members and administrators. Media assets
                uploaded to or served via our connected organizational Google Drive remain the
                property and responsibility of {siteConfig.name} or their respective credited
                creators.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-brand-pitch">
                4. Intellectual Property
              </h2>
              <p>
                All organizational branding, literary materials, event photography, and portal
                content published by {siteConfig.name} may not be reproduced commercially or
                misrepresented without prior written permission from the organization.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-brand-pitch">
                5. Limitation of Liability &amp; Contact
              </h2>
              <p>
                Our digital services are provided on an &ldquo;as-available&rdquo; basis for
                community and organizational purposes. We may update these terms when needed by
                updating the effective date above. For questions, email{" "}
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="text-brand-emerald font-medium hover:underline"
                >
                  {siteConfig.contact.email}
                </a>
                .
              </p>
            </section>

            <div className="pt-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4 text-sm">
              <Link href="/" className="text-brand-emerald font-semibold hover:underline">
                &larr; Back to Home
              </Link>
              <Link href="/privacy" className="text-brand-emerald font-semibold hover:underline">
                View Privacy Policy &rarr;
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
