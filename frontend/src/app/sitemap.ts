import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://tameer-e-rekhta.vercel.app";

  const routes = [
    "",
    "/about",
    "/our-work",
    "/events",
    "/gallery",
    "/volunteer",
    "/donate",
    "/contact",
    "/team",
    "/privacy",
    "/terms",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/events" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
