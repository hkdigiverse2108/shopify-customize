// Modified for BlockNest Store — Stage 1, owner and customer access.
import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { Input } from '../../../components/common/Input/Input';
import { Loader } from '../../../components/common/Loader/Loader';
import { validateCredentials } from '../validation';
import { authenticate } from '../../../services/auth';
import styles from './AuthForm.module.css';

export function AuthForm({ registering, onSuccess, notice }) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(notice);
  const action = registering ? 'Create account' : 'Sign in';

  function showErrors(form, fields) {
    setErrors(fields);
    form.elements.namedItem(Object.keys(fields)[0])?.focus();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const result = validateCredentials(Object.fromEntries(new FormData(form)), registering);
    setMessage('');
    if (result.errors) return showErrors(form, result.errors);
    setBusy(true);
    try {
      const { user } = await authenticate(result.data, registering);
      onSuccess(user);
    } catch (error) {
      setBusy(false);
      if (error.fields) showErrors(form, error.fields);
      setMessage(error.message);
    }
  }

  function edit(event) {
    setMessage('');
    setErrors({ ...errors, [event.target.name]: null });
  }

  return (
    <div className={styles.wrapper}>
      <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
      <p className={styles.subtitle}>{registering
        ? 'Create your BlockNest account to start building websites.'
        : 'Sign in to open your BlockNest editor.'}</p>
      <form onSubmit={submit} onChange={edit} noValidate aria-busy={busy}>
        {message && <p className={styles.alert} role="alert">{message}</p>}
        {registering && <Input name="name" label="Full name" placeholder="Your name" icon={UserRound}
          autoComplete="name" maxLength={60} required error={errors.name} readOnly={busy} />}
        <Input name="email" type="email" label="Email address" icon={Mail} placeholder="you@example.com"
          autoComplete="email" maxLength={254} required error={errors.email} readOnly={busy} />
        <Input name="password" type={visible ? 'text' : 'password'} label="Password" icon={LockKeyhole}
          placeholder={registering ? 'Create a password' : 'Enter your password'} readOnly={busy}
          autoComplete={registering ? 'new-password' : 'current-password'} maxLength={128} required
          hint={registering ? 'Use at least 12 characters.' : null} error={errors.password}>
          <IconButton plain label={visible ? 'Hide password' : 'Show password'} icon={visible ? EyeOff : Eye}
            onClick={() => setVisible(!visible)} />
        </Input>
        <div className={styles.action}>
          <Button type="submit" disabled={busy}>
            {busy ? <Loader label={registering ? 'Creating account…' : 'Signing in…'} />
              : <>{action}<ArrowRight size={18} aria-hidden="true" /></>}
          </Button>
        </div>
      </form>
      {!registering && <p className={styles.switch}><a href="#forgot">Forgot password?</a></p>}
      <p className={styles.switch}>
        {registering ? 'Already have an account?' : 'New to BlockNest?'}{' '}
        <a href={registering ? '#login' : '#register'} onClick={event => busy && event.preventDefault()}>
          {registering ? 'Sign in' : 'Create an account'}
        </a>
      </p>
    </div>
  );
}
