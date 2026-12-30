// Only renderToStaticMarkup is used, in app/mats.svg.
declare module 'react-dom/server' {
  export function renderToStaticMarkup(node: import('react').ReactNode): string;
}
