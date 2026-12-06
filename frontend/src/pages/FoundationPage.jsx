import { useState } from 'react'
import ConfirmationDialog from '../components/ConfirmationDialog'
import Dropdown from '../components/Dropdown'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, PageHeader, Select } from '../components/UI'

const samplePages = [
  [
    { id: 'sample-1', account: 'Example account A', segment: 'Technology', score: '08,420', status: 'Active', tone: 'green' },
    { id: 'sample-2', account: 'Example account B', segment: 'Professional services', score: '01,275', status: 'Review', tone: 'amber' },
  ],
  [
    { id: 'sample-3', account: 'Example account C', segment: 'Manufacturing', score: '04,106', status: 'New', tone: 'blue' },
    { id: 'sample-4', account: 'Example account D', segment: 'Healthcare', score: '00,845', status: 'Paused', tone: 'neutral' },
  ],
  [
    { id: 'sample-5', account: 'Example account E', segment: 'Financial services', score: '02,390', status: 'At risk', tone: 'red' },
  ],
]

const sampleColumns = [
  { key: 'account', label: 'Illustrative account' },
  { key: 'segment', label: 'Segment' },
  { key: 'score', label: 'Score', className: 'numeric-cell' },
  { key: 'status', label: 'Status', render: (row) => <Badge tone={row.tone}>{row.status}</Badge> },
]

const colorSwatches = [
  ['Navy', 'var(--brand-navy)'],
  ['Blue', 'var(--brand-blue)'],
  ['Canvas', 'var(--background-app)'],
  ['Success', 'var(--status-success)'],
  ['Warning', 'var(--status-warning)'],
  ['Danger', 'var(--status-danger)'],
]

function ShowcaseHeading({ id, title, description, caption }) {
  return (
    <div className="showcase-heading" id={id}>
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {caption && <span className="showcase-caption">{caption}</span>}
    </div>
  )
}

function ShowcaseSection({ id, title, children, className = '' }) {
  return (
    <section className={`showcase-section ${className}`.trim()} id={id} aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>{title}</h3>
      {children}
    </section>
  )
}

export default function FoundationPage() {
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmationOpen, setConfirmationOpen] = useState(false)

  return (
    <div className="foundation-page">
      <PageHeader
        eyebrow="F02 · Design system"
        title="A clear, consistent language for every workflow."
        description="MarketPulse pairs calm surfaces and confident blue accents with reusable controls, readable data, and accessible interaction states."
      />

      <section className="foundation-panel" aria-labelledby="foundation-title">
        <div className="foundation-art" aria-hidden="true">
          <div className="orbit orbit-outer" />
          <div className="orbit orbit-inner" />
          <div className="signal-mark">M</div>
          <span className="signal-dot signal-dot-one" />
          <span className="signal-dot signal-dot-two" />
          <span className="signal-dot signal-dot-three" />
        </div>
        <div className="foundation-copy">
          <span className="eyebrow">MarketPulse design system</span>
          <h2 id="foundation-title">Signal, without the noise.</h2>
          <p>A distinct navy and blue identity gives teams a steady place to understand accounts, coordinate work, and move with confidence.</p>
        </div>
        <div className="foundation-footnote">
          <span className="status-dot" />
          <span>Design system preview</span>
          <span className="foundation-footnote-divider" />
          <span>F02</span>
        </div>
      </section>

      <ShowcaseHeading id="identity" title="Brand and visual language" description="A focused palette, clear hierarchy, and consistent component rhythm." />
      <div className="showcase-grid">
        <ShowcaseSection id="brand" title="Brand identity">
          <div className="brand-preview">
            <span className="brand-mark" aria-hidden="true">M</span>
            <span className="brand-name">Market<span>Pulse</span></span>
          </div>
          <p className="showcase-note">Navy anchors the workspace. Blue marks primary actions and focus.</p>
        </ShowcaseSection>
        <ShowcaseSection id="palette" title="Color palette">
          <div className="swatch-list">
            {colorSwatches.map(([name, color]) => (
              <div className="swatch" key={name}>
                <span className="swatch-chip" style={{ backgroundColor: color }} />
                <span className="swatch-label">{name}</span>
              </div>
            ))}
          </div>
          <div className="showcase-row showcase-status-colors">
            <Badge tone="blue">Information</Badge>
            <Badge tone="green">Success</Badge>
            <Badge tone="amber">Warning</Badge>
            <Badge tone="red">Danger</Badge>
          </div>
        </ShowcaseSection>
        <ShowcaseSection id="type" title="Typography and numbers">
          <div className="type-sample"><span className="type-sample-label">Heading</span><span className="type-sample-display">Clear priorities</span></div>
          <div className="type-sample"><span className="type-sample-label">Body</span><span className="type-sample-body">Readable supporting text for everyday work.</span></div>
          <div className="type-sample"><span className="type-sample-label">Numeric</span><span className="type-sample-numeric">08,420.75</span></div>
          <p className="showcase-note">Numeric specimen for tabular alignment. Not a business metric.</p>
        </ShowcaseSection>
        <ShowcaseSection id="actions" title="Buttons">
          <div className="showcase-row">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="quiet">Quiet</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="secondary" disabled>Disabled</Button>
          </div>
        </ShowcaseSection>
      </div>

      <ShowcaseHeading id="components" title="Shared components" description="Common controls and states, ready to reuse across product areas." caption="Illustrative component previews" />
      <div className="showcase-grid">
        <ShowcaseSection id="forms" title="Form controls">
          <div className="showcase-stack">
            <Input label="Text input" placeholder="Enter a value" hint="Supporting text appears beneath the field." />
            <Select label="Select menu" defaultValue="" hint="Choose an example option.">
              <option value="" disabled>Select a status</option>
              <option value="active">Active</option>
              <option value="review">In review</option>
            </Select>
            <Input label="Validation message" placeholder="Example field" error="This message demonstrates an error state." />
            <Input label="Disabled field" value="Unavailable in this example" disabled readOnly />
          </div>
        </ShowcaseSection>
        <ShowcaseSection id="search" title="Search and dropdown">
          <div className="showcase-stack">
            <div className="control-demo"><SearchBar label="Search example" placeholder="Search companies or contacts" /></div>
            <Dropdown label="Browse components">
              <a className="dropdown-item" href="#actions">Buttons</a>
              <a className="dropdown-item" href="#forms">Form controls</a>
              <a className="dropdown-item" href="#table">Data table</a>
            </Dropdown>
          </div>
        </ShowcaseSection>
        <ShowcaseSection id="status" title="Status badges">
          <div className="showcase-row">
            <Badge>Neutral</Badge>
            <Badge tone="blue">Information</Badge>
            <Badge tone="green">Active</Badge>
            <Badge tone="amber">Review</Badge>
            <Badge tone="red">At risk</Badge>
          </div>
        </ShowcaseSection>
        <ShowcaseSection id="overlays" title="Modal and confirmation dialog">
          <p className="showcase-note">Both examples are previews only and do not change data.</p>
          <div className="showcase-row">
            <Button variant="secondary" onClick={() => setModalOpen(true)}>Preview modal</Button>
            <Button variant="secondary" onClick={() => setConfirmationOpen(true)}>Preview confirmation</Button>
          </div>
          <Modal open={modalOpen} title="Modal example" onClose={() => setModalOpen(false)}>
            <p className="dialog-message">This modal demonstrates the shared overlay, keyboard close, focus handling, and content spacing.</p>
            <div className="dialog-actions"><Button onClick={() => setModalOpen(false)}>Close preview</Button></div>
          </Modal>
          <ConfirmationDialog
            open={confirmationOpen}
            title="Confirmation example"
            message="This is a component preview only. Confirm closes this example and does not change any data."
            confirmLabel="Got it"
            onConfirm={() => setConfirmationOpen(false)}
            onCancel={() => setConfirmationOpen(false)}
          />
        </ShowcaseSection>
        <ShowcaseSection id="notification" title="Notification">
          <p className="showcase-note">Illustrative notification preview. It is not connected to a live event.</p>
          <div className="notification-demo"><Toast tone="success" message="Example notification · Your preferences are up to date." /></div>
        </ShowcaseSection>
        <ShowcaseSection id="states" title="Loading, empty, and error states" className="showcase-section-wide">
          <div className="state-examples">
            <LoadingState label="Loading example content" />
            <EmptyState title="Nothing to show yet">An empty state can explain what belongs here.</EmptyState>
            <ErrorState title="Unable to load example">An error state can provide a clear next step.</ErrorState>
          </div>
        </ShowcaseSection>
        <ShowcaseSection id="table" title="Data table and pagination" className="showcase-section-wide">
          <p className="table-caption">Illustrative sample rows only · not live account data</p>
          <Table columns={sampleColumns} rows={samplePages[page - 1]} />
          <Pagination page={page} totalPages={3} onChange={setPage} />
        </ShowcaseSection>
      </div>

      <p className="showcase-footer">All names, values, statuses, and notifications shown above are interface examples for visual review.</p>
    </div>
  )
}
