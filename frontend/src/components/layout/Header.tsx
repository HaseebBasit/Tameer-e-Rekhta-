"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Menu, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MobileMenu } from "./MobileMenu";
import { Container } from "@/components/ui/Container";

const NAV_LINKS = [
  { name: "Home", href: "/" },
  { name: "About Us", href: "/about" },
  { name: "Team", href: "/team" },
  { name: "Our Work", href: "/our-work" },
  { name: "Events", href: "/events" },
  { name: "Volunteer", href: "/volunteer" },
  { name: "Donate", href: "/donate" },
  { name: "Gallery", href: "/gallery" },
  { name: "Contact", href: "/contact" },
];

export const Header: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  const isPortalDashboard =
    pathname.startsWith("/portal") &&
    !["/portal/login", "/portal/forgot-password", "/portal/reset-password", "/portal/activate", "/portal/unauthorized"].includes(pathname);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (isPortalDashboard) {
    return null;
  }

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100 py-3"
          : "bg-white/90 backdrop-blur-sm border-b border-gray-100/60 py-4"
      }`}
    >
      <Container size="wide">
        <div className="flex items-center justify-between">
          {/* Brand Logo */}
          <Link
            href="/"
            className="group flex items-center gap-2 sm:gap-3 min-w-0 transition-transform duration-200 hover:scale-[1.01]"
          >
            <div className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 rounded-full overflow-hidden bg-brand-mint/50 border border-brand-emerald/20 flex items-center justify-center p-1 shadow-xs group-hover:border-brand-emerald transition-colors">
              <Image
                src="/images/logo-mark.png"
                alt="Ta'meer-e-Rekhta Official Logo"
                width={44}
                height={44}
                className="object-contain p-1"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-extrabold text-brand-pitch text-[15px] min-[400px]:text-lg sm:text-xl tracking-tight leading-none whitespace-nowrap">
                Ta&apos;meer e Rekhta
              </span>
              <span className="urdu-text text-sm text-brand-green font-bold leading-tight mt-0.5">
                تعمیرِ ریختہ
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-200 relative ${
                    isActive
                      ? "text-brand-emerald font-semibold"
                      : "text-gray-700 hover:text-brand-pitch hover:bg-gray-50"
                  }`}
                >
                  {link.name}
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-brand-emerald rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right CTA */}
          <div className="hidden lg:flex items-center gap-3">
            <Link
              href="/portal/login"
              className="text-xs font-semibold text-gray-700 hover:text-brand-pitch px-3 py-1.5 rounded-full hover:bg-gray-100/80 transition-colors"
            >
              Portal Login
            </Link>
            <Button
              href="/volunteer"
              variant="primary"
              size="sm"
              className="px-5 py-2 text-xs font-semibold shadow-xs"
            >
              Join Us
            </Button>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex lg:hidden items-center gap-1.5 sm:gap-2">
            <Link
              href="/portal/login"
              aria-label="Management Portal Login"
              title="Portal Login"
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-full text-xs font-semibold text-[#800F35] bg-[#FDF2F4] border border-[#800F35]/15 hover:bg-[#800F35] hover:text-white transition-colors"
            >
              <LockKeyhole className="w-4 h-4" />
              <span className="hidden sm:inline">Portal</span>
            </Link>

            <Button
              href="/volunteer"
              variant="primary"
              size="sm"
              className="px-3.5 py-1.5 text-xs font-semibold"
            >
              Join Us
            </Button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg text-gray-700 hover:text-brand-pitch hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-emerald"
              aria-label="Open mobile menu"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </Container>

      {/* Mobile Drawer */}
      <MobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        navLinks={NAV_LINKS}
      />
    </header>
  );
};
