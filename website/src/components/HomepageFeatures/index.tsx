import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import {LuArrowRight, LuPlus} from 'react-icons/lu';
import {references} from '@site/references';
import styles from './styles.module.css';

const questions = [
  {
    question: 'Can I use the same format for different sports?',
    answer: (
      <>
        Yes. A strength set can specify reps and load, while a running interval
        can specify distance and pace. Combine <Link to="/docs/spec/set-dimensions">set dimensions</Link>{' '}
        with <Link to="/docs/spec/execution-modes">execution modes</Link> to describe how exercises fit together.
      </>
    ),
  },
  {
    question: 'How do I check that a file is valid?',
    answer: (
      <>
        Use the <Link to="/docs/tools/validator">validator</Link> from the command line
        or in your application. It checks document structure and rules such as
        whether a set includes every dimension it declares. You can also use
        the <a href={references.schemas.href}>JSON schemas</a> directly.
      </>
    ),
  },
  {
    question: 'Can my app add its own fields?',
    answer: (
      <>
        Yes. Use <Link to="/docs/spec/extensions">namespaced extensions</Link> for
        custom fields and dimensions. For example, a coaching app can attach
        a training cue to a set with <code>x_cue</code>.
      </>
    ),
  },
  {
    question: 'Does OpenSet cover nutrition?',
    answer: (
      <>
        Yes. The <Link to="/docs/spec/nutrition">nutrition module</Link>{' '}
        describes foods, recipes, nutrition plans, and what an athlete ate. It shares the same
        validator and TypeScript package as the training module.
      </>
    ),
  },
];

export default function HomepageFeatures() {
  return (
    <section className={styles.questions} aria-labelledby="questions">
      <div>
        <Heading as="h2" id="questions">Using OpenSet</Heading>
        <Link to="/docs/faq">View all FAQs <LuArrowRight aria-hidden /></Link>
      </div>
      <div>
        {questions.map(({question, answer}) => (
          <details key={question}>
            <summary>{question} <LuPlus aria-hidden /></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
