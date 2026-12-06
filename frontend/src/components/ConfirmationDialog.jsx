import Modal from './Modal'
import { Button } from './UI'

export default function ConfirmationDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, destructive = false }) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="dialog-message">{message}</p>
      <div className="dialog-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
