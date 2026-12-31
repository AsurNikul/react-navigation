import escapeStringRegexp from 'escape-string-regexp';

import type { LinkingPrefix } from './types';

const escapeCaseInsensitive = (value: string) =>
  Array.from(value, (char) =>
    /[a-z]/i.test(char)
      ? `[${char.toLowerCase()}${char.toUpperCase()}]`
      : escapeStringRegexp(char)
  ).join('');

export function extractPathFromURL(prefixes: LinkingPrefix[], url: string) {
  for (const prefix of prefixes) {
    let prefixRegex;

    if (prefix === '*') {
      prefixRegex = /^(((https?:\/\/)[^/]+)|([^/]+:(\/\/)?))/;
    } else {
      const protocol = prefix.match(/^[^:]+:/)?.[0] ?? '';
      const host = prefix
        .replace(new RegExp(`^${escapeStringRegexp(protocol)}`), '')
        .replace(/\/+/g, '/') // Replace multiple slash (//) with single ones
        .replace(/^\//, ''); // Remove extra leading slash

      // The scheme and the host are case-insensitive, but the rest of the path isn't
      const hostEnd = host.indexOf('/');
      const hostname = hostEnd === -1 ? host : host.slice(0, hostEnd);
      const pathname = hostEnd === -1 ? '' : host.slice(hostEnd);

      prefixRegex = new RegExp(
        `^${escapeCaseInsensitive(protocol)}(/)*${hostname
          .split('.')
          .map((it) => (it === '*' ? '[^/?#]+' : escapeCaseInsensitive(it)))
          .join('\\.')}${escapeStringRegexp(pathname)}${
          host === '' || host.endsWith('/') ? '' : '(?=$|[/?#])'
        }`
      );
    }

    const [originAndPath = '', ...searchParams] = url.split('?');

    if (prefixRegex.test(originAndPath)) {
      const result = originAndPath
        .replace(prefixRegex, '')
        .replace(/\/+/g, '/')
        .concat(searchParams.length ? `?${searchParams.join('?')}` : '');

      return result.startsWith('/') ? result : `/${result}`;
    }
  }

  return undefined;
}
