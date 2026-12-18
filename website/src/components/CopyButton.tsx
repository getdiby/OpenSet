import {useEffect, useState} from 'react';
import {LuCheck, LuCopy} from 'react-icons/lu';

export default function CopyButton({text, label, showLabel = false}: {
  text: string;
  label: string;
  showLabel?: boolean;
}) {
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!status) return;
    const timeout = window.setTimeout(() => setStatus(''), 2400);
    return () => window.clearTimeout(timeout);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied');
    } catch {
      setStatus('Copy failed');
    }
  }

  return (
    <button type="button" className="copy-button" aria-label={label} title={label} onClick={copy}>
      {status === 'Copied' ? <LuCheck aria-hidden /> : <LuCopy aria-hidden />}
      {showLabel && !status && 'Copy'}
      <span role="status">{status}</span>
    </button>
  );
}
