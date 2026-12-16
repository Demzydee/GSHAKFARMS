import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleCheck, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { INTEREST_LABELS, isEmail, isPhone, subscribe, type Interest } from '../api/forms';

type Via = 'email' | 'phone';
const INTERESTS = Object.keys(INTEREST_LABELS) as Interest[];

/**
 * Sign-up for updates (slaughtering days, newsletter) by email or by phone number. Sits on a dark surface:
 * the home page band and the footer strip on every page.
 */
export function SubscribeForm({ successText, compact = false }: { successText?: string; compact?: boolean }) {
  const id = useId();
  const [via, setVia] = useState<Via>('email');
  const [value, setValue] = useState('');
  const [interests, setInterests] = useState<Interest[]>(INTERESTS);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');

  const pick = (v: Via) => { setVia(v); setValue(''); setError(''); };
  const toggle = (i: Interest) => setInterests((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (via === 'email' ? !isEmail(value) : !isPhone(value)) {
      setError(via === 'email' ? 'Enter a valid email address.' : 'Enter a valid phone number, e.g. 0803 123 4567.');
      return;
    }
    if (!interests.length) { setError('Tick at least one kind of update.'); return; }
    setState('busy');
    try {
      await subscribe({ [via]: value, interests });
      setState('done');
      toast.success('You’re on the list', { description: `Updates will go to ${value.trim()}.` });
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  };

  if (state === 'done') {
    return (
      <div className="cta-done" role="status">
        <CircleCheck size={28} />
        <div><strong>You’re subscribed.</strong>{successText && <span>{successText}</span>}</div>
        {!compact && <Link to="/shop" className="btn btn-inverse">Shop now <ArrowRight size={16} /></Link>}
      </div>
    );
  }

  const Icon = via === 'email' ? Mail : Phone;
  return (
    <form className="cta-form" onSubmit={submit} noValidate aria-label="Subscribe for updates">
      <div className="sub-via" role="radiogroup" aria-label="Get updates by">
        <button type="button" role="radio" aria-checked={via === 'email'} className={via === 'email' ? 'on' : ''} onClick={() => pick('email')}>
          <Mail size={15} aria-hidden /> Email
        </button>
        <button type="button" role="radio" aria-checked={via === 'phone'} className={via === 'phone' ? 'on' : ''} onClick={() => pick('phone')}>
          <Phone size={15} aria-hidden /> Phone / WhatsApp
        </button>
      </div>
      <label htmlFor={`${id}-v`} className="sr-only">{via === 'email' ? 'Your address for updates' : 'Your number for updates'}</label>
      <div className="cta-field">
        <Icon size={18} aria-hidden />
        <input id={`${id}-v`} type={via === 'email' ? 'email' : 'tel'} inputMode={via === 'email' ? 'email' : 'tel'}
          autoComplete={via === 'email' ? 'email' : 'tel'} placeholder={via === 'email' ? 'Your email address' : 'Your phone number'}
          value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
        <button className="btn btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Joining…' : 'Subscribe'}</button>
      </div>
      <fieldset className="sub-interests">
        <legend className="sr-only">Updates I want</legend>
        {INTERESTS.map((i) => (
          <label key={i}><input type="checkbox" checked={interests.includes(i)} onChange={() => toggle(i)} /> {INTEREST_LABELS[i]}</label>
        ))}
      </fieldset>
      {error ? <p className="cta-error" id={`${id}-error`} role="alert">{error}</p>
        : <p className="cta-note">No spam. Unsubscribe any time. See our <Link to="/policies/privacy">privacy policy</Link>.</p>}
    </form>
  );
}
