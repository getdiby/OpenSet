import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {LuArrowRight, LuArrowUpRight, LuBookOpen, LuCodeXml, LuFileCheck2, LuTerminal} from 'react-icons/lu';
import ExampleViewer from '@site/src/components/ExampleViewer';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import CopyButton from '@site/src/components/CopyButton';
import validator from '../../../packages/validator/package.json';
import styles from './index.module.css';

function Hero() {
  return (
    <header className={styles.hero}>
      <div className={styles.container}>
        <div className={styles.intro}>
          <a
            className={styles.release}
            href="https://github.com/getdiby/openset/blob/main/CHANGELOG.md"
            target="_blank"
            rel="noopener noreferrer">
            <span>v{validator.version}</span>
            What's new <LuArrowUpRight aria-hidden />
          </a>
          <Heading as="h1">
            The open standard<br /> for training data<span className={styles.period}>.</span>
          </Heading>
          <p>
            OpenSet is a sport-agnostic JSON format for sharing workouts,
            training programs, and nutrition plans across apps and devices.
          </p>
          <div className={styles.actions}>
            <Link className={styles.primary} to="#get-started">
              Get started <LuArrowRight aria-hidden />
            </Link>
            <Link className={styles.secondary} to="/docs/spec/overview">
              <LuBookOpen aria-hidden /> Read the spec
            </Link>
          </div>
        </div>
        <div className={styles.art} aria-hidden="true">
          <div className={styles.disc} />
          <img src="/img/sprinter.webp" alt="" width="1536" height="1024" fetchPriority="high" />
          <svg viewBox="0 0 600 400" fill="none">
            <g stroke="currentColor">
              <path d="M398 128 301 23H141" />
              <path d="M479 257 409 325H290" stroke="#101211" />
              <path d="M153 75h10m-5-5v10M565 242h10m-5-5v10M253 360h10m-5-5v10" />
            </g>
            <g fill="var(--site-lime)" stroke="#101211" strokeWidth="2">
              <circle cx="398" cy="128" r="5" />
              <circle cx="479" cy="257" r="5" />
            </g>
            <g fill="currentColor">
              <text x="141" y="13">heart_rate</text>
              <text x="290" y="315" fill="#101211">pace</text>
            </g>
          </svg>
        </div>
      </div>
    </header>
  );
}

const tools = [
  {
    name: 'Validator',
    icon: LuFileCheck2,
    url: '/docs/tools/validator',
    description: 'Check a document against the schema and catch missing fields or invalid values.',
    command: 'npm install @diby/openset-validator',
  },
  {
    name: 'TypeScript types',
    icon: LuCodeXml,
    url: '/docs/tools/typescript-types',
    description: 'Use typed workouts, programs, and sets with autocomplete in your editor.',
    command: 'npm install @diby/openset-types',
  },
  {
    name: 'Code generator',
    icon: LuTerminal,
    url: '/docs/tools/codegen',
    description: 'Build workouts and programs in TypeScript with a chainable API.',
    command: 'npm install @diby/openset-codegen',
  },
];

function DeveloperTools() {
  return (
    <section className={styles.tools} aria-labelledby="tools-heading">
      <div className={styles.container}>
        <Heading as="h2" id="tools-heading">Developer tools</Heading>
        <div className={styles.toolGrid}>
          {tools.map(({name, icon: Icon, url, description, command}) => (
            <article key={name}>
              <Icon size={28} aria-hidden />
              <Heading as="h3">
                <Link to={url}>{name} <LuArrowUpRight size={19} aria-hidden /></Link>
              </Heading>
              <p>{description}</p>
              <div className={styles.command}>
                <code>{command}</code>
                <CopyButton text={command} label={`Copy ${name} command`} />
              </div>
            </article>
          ))}
        </div>
        <p className={styles.conversion}>
          Already have a training plan? <Link to="/docs/tools/conversion">Convert it to OpenSet <LuArrowRight aria-hidden /></Link>
        </p>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout
      title="Open JSON Standard for Training and Nutrition Data"
      description="OpenSet is an open JSON standard for sharing structured workouts, training programs, and nutrition plans. Explore examples, the specification, and developer tools.">
      <main className={styles.home}>
        <Hero />
        <section className={styles.container} aria-labelledby="get-started">
          <ExampleViewer />
        </section>
        <DeveloperTools />
        <HomepageFeatures />
      </main>
    </Layout>
  );
}
