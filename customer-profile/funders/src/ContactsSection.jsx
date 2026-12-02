import { useState } from 'react'
import RowActionsMenu from '../../../Components/RowActionsMenu'
import Tooltip from '../../../Components/Tooltip'
import { MAX_INVOICE_CONTACTS } from './data'

// Edit funder > Contact details (AIOP-25987, send invoices to more than
// one contact). Contacts are cards: the main contact is the To recipient and
// always receives invoices; every other contact can be switched on to be
// copied in (Cc). Everything is held in the panel's draft until Save.

const EditIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
  </svg>
)

const PersonAddIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
  </svg>
)

// ?contactLayout=stacked shows the earlier layout (details stacked on three
// lines); otherwise it's one line per contact, edited in place.
// Default is the inline layout with underline-only inputs.
// ?contactLayout=boxed has boxed inputs instead.
const LAYOUT = new URLSearchParams(window.location.search).get('contactLayout')
const INLINE = LAYOUT !== 'stacked'
const UNDERLINE = LAYOUT !== 'stacked' && LAYOUT !== 'boxed'

const canReceive = c => !!c.email.trim() && c.verified

const EMPTY = { name: '', email: '', number: '', verified: false, emailInvoice: true }

function ContactForm({ initial, isMain, emailDelivery, onSave, onCancel }) {
  const [draft, setDraft] = useState(initial)
  const set = (k, v) => setDraft(d => ({ ...d, [k]: v }))
  const hasEmail = !!draft.email.trim()
  const nameOk = !!draft.name.trim()
  const verifiedOk = !hasEmail || draft.verified
  const valid = nameOk && verifiedOk
  const willReceive = isMain || (draft.emailInvoice && hasEmail && draft.verified && emailDelivery)

  const canCc = hasEmail && draft.verified && emailDelivery

  // Same card shape as the read-only row: fields on the left where the
  // details sit, actions on the right where the controls sit.
  return (
    <div className={`fd-contact-card fd-contact-card--editing${INLINE ? ' fd-contact-card--inline' : ''}${UNDERLINE ? ' fd-contact-card--underline' : ''}`}>
      <div className="fd-contact-form">
        <div className={`fd-contact-form-fields${INLINE ? ' fd-contact-line' : ''}`}>
          <label className="fd-field">
            {!INLINE && <span className="fd-field-label"><span className="fd-required-asterisk">*</span> Contact name</span>}
            <input className="form-input" value={draft.name} onChange={e => set('name', e.target.value)} placeholder={INLINE ? 'Contact name *' : 'e.g. Finance team'} aria-label="Contact name" autoFocus />
          </label>
          <label className="fd-field">
            {!INLINE && <span className="fd-field-label">Email address</span>}
            <input className="form-input" value={draft.email} onChange={e => set('email', e.target.value)} placeholder={INLINE ? 'Email address' : undefined} aria-label="Email address" />
          </label>
          <label className="fd-field">
            {!INLINE && <span className="fd-field-label">Contact number</span>}
            <input className="form-input" value={draft.number} onChange={e => set('number', e.target.value)} placeholder={INLINE ? 'Number' : undefined} aria-label="Contact number" />
          </label>
        </div>
        <div className="fd-contact-form-checks">
          {hasEmail && (
            <label className="checkbox-wrap fd-verify">
              <input type="checkbox" checked={draft.verified} onChange={e => set('verified', e.target.checked)} />
              <span className="checkbox-box" />
              <span><span className="fd-required-asterisk">*</span> I confirm this email address has been verified</span>
            </label>
          )}
          {!isMain && (
            <label className={`checkbox-wrap fd-verify${!canCc ? ' fd-disabled' : ''}`}>
              <input type="checkbox" checked={willReceive} disabled={!canCc} onChange={e => set('emailInvoice', e.target.checked)} />
              <span className="checkbox-box" />
              <span>Email invoice (copied in as Cc)</span>
            </label>
          )}
        </div>
      </div>
      <div className="fd-contact-form-actions">
        <button
          type="button"
          className="round-btn primary-btn"
          disabled={!valid}
          onClick={() => onSave({ ...draft, name: draft.name.trim(), email: draft.email.trim(), number: draft.number.trim(), emailInvoice: isMain ? true : (draft.emailInvoice && hasEmail && draft.verified) })}
        >
          Confirm
        </button>
        <button type="button" className="round-btn tertiary-btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}

export default function ContactsSection({ contacts, emailDelivery, onChange }) {
  const [editingId, setEditingId] = useState(null) // contact id, or 'new'
  const atLimit = contacts.length >= MAX_INVOICE_CONTACTS

  const update = (id, patch) => onChange(contacts.map(c => c.id === id ? { ...c, ...patch } : c))

  const makeMain = (id) => onChange(contacts.map(c => {
    if (c.id === id) return { ...c, main: true, emailInvoice: true }
    if (c.main) return { ...c, main: false, emailInvoice: true }
    return c
  }))

  const remove = (id) => onChange(contacts.filter(c => c.id !== id))

  const saveContact = (id, values) => {
    if (id === 'new') {
      onChange([...contacts, { ...values, id: `c${Date.now()}`, main: false }])
    } else {
      update(id, values)
    }
    setEditingId(null)
  }

  // Main contact first, then the rest in the order they were added.
  const ordered = [...contacts].sort((a, b) => Number(b.main) - Number(a.main))

  return (
    <div className="fd-contacts">
      <div className="fd-contacts-head">
        <div>
          <h3 className="fd-modal-section-heading">Contact details</h3>
          <p className="fd-modal-section-desc">
            The main contact receives each invoice. Switch on Email invoice to copy other contacts in.
          </p>
        </div>
        {atLimit ? (
          <Tooltip text={`A funder can have up to ${MAX_INVOICE_CONTACTS} contacts`} placement="top">
            <button type="button" className="round-btn secondary-btn btn-icon-left" disabled><PersonAddIcon /> Add contact</button>
          </Tooltip>
        ) : (
          <button type="button" className="round-btn secondary-btn btn-icon-left" onClick={() => setEditingId('new')} disabled={editingId === 'new'}>
            <PersonAddIcon /> Add contact
          </button>
        )}
      </div>

      <div className="fd-contact-list">
        {ordered.map(c => {
          if (editingId === c.id) {
            return <ContactForm key={c.id} initial={c} isMain={c.main} emailDelivery={emailDelivery} onSave={v => saveContact(c.id, v)} onCancel={() => setEditingId(null)} />
          }
          const receivable = canReceive(c)
          const reason = !c.email.trim() ? 'Add an email address first' : !c.verified ? 'Confirm the email address is verified first' : !emailDelivery ? 'Email delivery is off for this funder' : null
          return (
            <div className={`fd-contact-card${INLINE ? ' fd-contact-card--inline' : ''}`} key={c.id}>
              {INLINE ? (
                <div className="fd-contact-line">
                  <div className="fd-contact-name-row">
                    <span className="fd-contact-name">{c.name}</span>
                  </div>
                  <div className="fd-contact-detail">
                    {c.email.trim() || 'No email address'}
                    {c.email.trim() && !c.verified && <span className="fd-contact-tag fd-contact-tag--warn">Not verified</span>}
                  </div>
                  <div className="fd-contact-detail">{c.number || 'No number'}</div>
                </div>
              ) : (
              <div className="fd-contact-info">
                  <div className="fd-contact-name-row">
                    <span className="fd-contact-name">{c.name}</span>
                    {c.main && <span className="fd-contact-tag fd-contact-tag--main">Main contact</span>}
                    {!c.main && c.emailInvoice && receivable && emailDelivery && <span className="fd-contact-tag">Cc</span>}
                    {c.email.trim() && !c.verified && <span className="fd-contact-tag fd-contact-tag--warn">Email not verified</span>}
                  </div>
                  <div className="fd-contact-detail">{c.email.trim() || 'No email address'}</div>
                  <div className="fd-contact-detail">{c.number || 'No contact number'}</div>
                </div>
  
              )}

              <div className="fd-contact-controls">
                {c.main ? (
                  INLINE
                    ? <span className="fd-contact-tag fd-contact-tag--main">Main contact</span>
                    : <span className="fd-contact-always">Receives every invoice</span>
                ) : reason ? (
                  <Tooltip text={reason} placement="top">
                    <label className="fd-switch-field fd-disabled">
                      <input type="checkbox" role="switch" className="tlh-switch" checked={false} disabled readOnly />
                      Email invoice
                    </label>
                  </Tooltip>
                ) : (
                  <Tooltip text="Cc on invoices: this contact is copied in on every invoice emailed to this funder" placement="top">
                    <label className="fd-switch-field">
                      <input type="checkbox" role="switch" className="tlh-switch" checked={c.emailInvoice} onChange={e => update(c.id, { emailInvoice: e.target.checked })} />
                      Email invoice
                    </label>
                  </Tooltip>
                )}
                <button type="button" className="fd-contact-icon-btn" onClick={() => setEditingId(c.id)} aria-label={`Edit ${c.name}`} title="Edit contact">
                  <EditIcon />
                </button>
                <RowActionsMenu
                  items={[
                    { label: 'Make main contact', onClick: () => makeMain(c.id), disabled: c.main || !receivable, disabledReason: c.main ? 'Already the main contact' : 'Needs a verified email address to receive invoices' },
                    { label: 'Delete', onClick: () => remove(c.id), disabled: c.main, disabledReason: 'Make another contact the main contact first' },
                  ]}
                />
              </div>
            </div>
          )
        })}

        {editingId === 'new' && (
          <ContactForm initial={EMPTY} isMain={false} emailDelivery={emailDelivery} onSave={v => saveContact('new', v)} onCancel={() => setEditingId(null)} />
        )}
      </div>
    </div>
  )
}
