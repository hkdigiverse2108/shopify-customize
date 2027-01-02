import { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Trash2, UserPlus } from 'lucide-react';
import { Modal } from '../../../components/common/Modal/Modal';
import { Input } from '../../../components/common/Input/Input';
import { Button } from '../../../components/common/Button/Button';
import { useEditor } from '../../../context/EditorContext';
import styles from './ClientAccessDialog.module.css';

export function ClientAccessDialog({ company, pageId, close }) {
  const { documents: docs, notify } = useEditor();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [editingId, setEditingId] = useState('');
  const [newPass, setNewPass] = useState('');

  const opts = { page: pageId };

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await docs.api('admin/releases/clients', 'GET', undefined, undefined, opts);
      setClients(data.clients || []);
    } catch (e) {
      setError(e.message || 'Could not load client logins.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [pageId]);

  async function addClient(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await docs.api('admin/releases/clients', 'POST', { name: name.trim(), email: email.trim(), password }, undefined, opts);
      setName('');
      setEmail('');
      setPassword('');
      await load();
      notify?.(`Client access assigned for ${company}.`);
    } catch (err) {
      setError(err.message || 'Could not assign client.');
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(id) {
    if (newPass.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await docs.api(`admin/releases/clients/${id}`, 'PATCH', { password: newPass }, undefined, opts);
      setEditingId('');
      setNewPass('');
      notify?.('Client password updated.');
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setBusy(false);
    }
  }

  async function removeClient(id) {
    setBusy(true);
    setError('');
    try {
      await docs.api(`admin/releases/clients/${id}`, 'DELETE', undefined, undefined, opts);
      setClients(prev => prev.filter(c => c._id !== id));
      notify?.('Client access removed.');
    } catch (err) {
      setError(err.message || 'Could not remove client.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`${company} · Client Access`} close={() => !busy && close()}>
      <div className={styles.box}>
        <p className={styles.note}>
          Assign an email and password for <strong>{company}</strong>. That login will only have access to <strong>{company}</strong>’s Store admin and cannot see your other projects.
        </p>

        <form className={styles.form} onSubmit={addClient}>
          <Input name="clientName" label="Client name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Roshan" required />
          <Input name="clientEmail" label="Client email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="client@company.com" required />
          <Input name="clientPass" label="Password" type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 6 characters" minLength={6} required>
            <button type="button" className={styles.eye} onClick={() => setShowPass(v => !v)} aria-label={showPass ? 'Hide password' : 'Show password'}>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </Input>
          <Button type="submit" disabled={busy}>
            <UserPlus size={15} /> {busy ? 'Saving…' : 'Assign client login'}
          </Button>
        </form>

        {error && <p className={styles.error} role="alert">{error}</p>}

        <div className={styles.list}>
          {loading && <p className={styles.empty}>Loading assigned clients…</p>}
          {!loading && clients.length === 0 && <p className={styles.empty}>No client logins assigned to {company} yet.</p>}
          {clients.map(c => (
            <div key={c._id} className={styles.item}>
              <div className={styles.top}>
                <div className={styles.meta}>
                  <strong>{c.name}</strong>
                  <span>{c.email}</span>
                </div>
                <div className={styles.actions}>
                  <Button variant="secondary" disabled={busy} onClick={() => { setEditingId(editingId === c._id ? '' : c._id); setNewPass(''); }}>
                    <KeyRound size={13} /> Password
                  </Button>
                  <Button variant="secondary" disabled={busy} onClick={() => removeClient(c._id)} title="Revoke access">
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
              {editingId === c._id && (
                <div className={styles.pwRow}>
                  <Input name={'newpw-' + c._id} label="New password" type="password" value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="Min 6 characters" />
                  <Button disabled={busy || newPass.length < 6} onClick={() => updatePassword(c._id)}>Update</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

