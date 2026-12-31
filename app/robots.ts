export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/app", "/c/", "/j/", "/api/"] } };
}
