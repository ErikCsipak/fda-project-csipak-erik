// Blood test components are loaded dynamically from the backend (/api/recommendations),
// which is seeded via Flyway migrations. This keeps the frontend in sync with the database
// without needing a hardcoded list here.
export function componentLabel(component: string): string {
  return component.toUpperCase();
}

