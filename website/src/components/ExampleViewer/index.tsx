import {useState} from 'react';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import {Highlight} from 'prism-react-renderer';
import {LuArrowRight, LuBraces, LuCalendarDays, LuChevronRight, LuDownload, LuDumbbell, LuUtensils} from 'react-icons/lu';
import workout from '../../../../examples/strength-upper-body.json';
import program from '../../../../examples/full-program.json';
import nutrition from '../../../../examples/nutrition-plan.json';
import CopyButton from '../CopyButton';
import styles from './styles.module.css';

const examples = [
  {
    title: 'Workout',
    icon: LuDumbbell,
    description: 'Group exercises into blocks and series. Set targets for reps, load, or time.',
    data: workout,
  },
  {
    title: 'Training program',
    shortTitle: 'Program',
    icon: LuCalendarDays,
    description: 'Group workouts into phases. The four undated workouts here each trigger a W006 warning.',
    data: program,
  },
  {
    title: 'Nutrition plan',
    shortTitle: 'Nutrition',
    icon: LuUtensils,
    description: 'Define nutrient targets and adjust meals for rest days and training days.',
    data: nutrition,
  },
];

function JsonPreview({data}: {data: typeof examples[number]['data']}) {
  const filename = data.type + '.json';
  const command = 'npx @diby/openset-validator validate ' + filename;
  const json = JSON.stringify(data, null, 2);

  return (
    <div className={styles.editor}>
      <div className={styles.toolbar}>
        <span><LuBraces aria-hidden /> {filename}</span>
        <CopyButton text={json} label={`Copy ${filename}`} showLabel />
        <a
          download={filename}
          href={`data:application/json;charset=utf-8,${encodeURIComponent(json)}`}
          title={`Download ${filename}`}
          aria-label={`Download ${filename}`}>
          <LuDownload aria-hidden />
        </a>
      </div>
      <Highlight language="json" code={json} theme={{plain: {}, styles: []}}>
        {({tokens, getLineProps, getTokenProps}) => (
          <pre className={styles.code} tabIndex={0} aria-label={filename}>
            <code>
              {tokens.map((line, i) => (
                <span key={i} {...getLineProps({line})}>
                  <span className={styles.number} aria-hidden>{i + 1}</span>
                  {line.map((token, j) => <span key={j} {...getTokenProps({token})} />)}
                  {'\n'}
                </span>
              ))}
            </code>
          </pre>
        )}
      </Highlight>
      <div className={styles.validate}>
        <span aria-hidden>$</span>
        <code>{command}</code>
        <CopyButton text={command} label="Copy validation command" />
      </div>
    </div>
  );
}

export default function ExampleViewer() {
  const [selected, setSelected] = useState(examples[0]);

  return (
    <div className={styles.explorer}>
      <div className={styles.options}>
        <Heading as="h2" id="get-started">Explore the format</Heading>
        <p>Download an example, then run the validation command in the same folder.</p>
        <div role="group" aria-label="Example documents">
          {examples.map(example => (
            <button
              type="button"
              key={example.title}
              aria-pressed={selected === example}
              onClick={() => setSelected(example)}>
              <example.icon size={22} aria-hidden />
              <span>
                <span className={styles.fullLabel}>{example.title}</span>
                <span className={styles.shortLabel}>{example.shortTitle ?? example.title}</span>
                {selected === example && <small>{example.description}</small>}
              </span>
              <LuChevronRight size={18} aria-hidden />
            </button>
          ))}
        </div>
        <small className={styles.mobileDescription}>{selected.description}</small>
        <Link to="/docs/spec/examples">View all examples <LuArrowRight aria-hidden /></Link>
      </div>
      <JsonPreview key={selected.title} data={selected.data} />
    </div>
  );
}
