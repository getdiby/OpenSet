import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import type {LoadContext, Plugin} from '@docusaurus/types';
import type {LoadedContent} from '@docusaurus/plugin-content-docs';
import {createSlugger, parseMarkdownHeadingId} from '@docusaurus/utils';
import {references} from './references';

export type SearchEntry = {
  title: string;
  section: string;
  href: string;
  content: string;
};

// Use the docs plugin's published routes and heading IDs. Keep this data out
// of the main bundle so it is only downloaded when someone opens search.
export default function docSearch({siteDir}: LoadContext): Plugin {
  return {
    name: 'openset-search',
    async allContentLoaded({allContent, actions}) {
      const {loadedVersions} = allContent['docusaurus-plugin-content-docs'].default as LoadedContent;
      const pages = loadedVersions.flatMap(version => version.docs).filter(doc => !doc.unlisted);
      const entries = await Promise.all(pages.map(async doc => {
        const path = resolve(siteDir, doc.source.replace(/^@site\//, ''));
        const markdown = await readFile(path, 'utf8');
        const slugger = createSlugger();
        const sections: SearchEntry[] = [];
        let current: SearchEntry = {
          title: doc.title, section: '', href: doc.permalink, content: '',
        };
        sections.push(current);
        let inCode = false;
        for (const line of markdown.split(/\r?\n/)) {
          if (line.startsWith('```')) inCode = !inCode;
          const heading = !inCode && /^#{2,3} (.+)/.exec(line);
          if (heading) {
            const {text, id} = parseMarkdownHeadingId(heading[1].replace(/`/g, ''));
            current = {
              title: doc.title,
              section: text,
              href: doc.permalink + '#' + (id ?? slugger.slug(text)),
              content: '',
            };
            sections.push(current);
          } else if (!inCode) {
            current.content += ' ' + line.trim().replace(/`/g, '');
          }
        }
        return sections;
      }));
      const links = Object.values(references).map(({label, href, keywords}) => ({
        title: label, section: '', href, content: keywords,
      }));
      await actions.createData('index.json', [...entries.flat(), ...links]);
    },
  };
}
