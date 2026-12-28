import { useState } from 'react'
import { ArrowLeft, Shield, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BrainIcon } from '../components/BrainIcon'
import { DropZone } from '../components/DropZone'
import { FileList } from '../components/FileList'
import { MORE_FORMATS, PRIMARY_FORMATS } from '../lib/files'
import { useApp } from '../state/AppState'

const FEATURES = [
  { icon: BrainIcon, tone: 'purple', title: 'AI Processing', text: 'Automatic extraction of text, entities and metadata' },
  { icon: Zap, tone: 'orange', title: 'Fast & efficient', text: 'Parallel processing for instant results' },
  { icon: Shield, tone: 'green', title: 'Maximum security', text: 'End-to-end encryption and secure storage' },
]

export function UploadPage() {
  const { uploads } = useApp()
  const navigate = useNavigate()
  const [showAll, setShowAll] = useState(false)
  const formats = showAll ? [...PRIMARY_FORMATS, ...MORE_FORMATS] : PRIMARY_FORMATS

  return (
    <main className="page">
      <div className="page-header">
        <button className="back" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={15} />
        </button>
        <div>
          <h1>Upload Documents</h1>
          <p>Drop files to upload. Processing starts immediately.</p>
        </div>
      </div>

      <DropZone onFiles={uploads.add} />
      <FileList items={uploads.items} uploads={uploads} />

      <h2 className="section-title">What happens to your documents</h2>
      <ul className="features">
        {FEATURES.map(({ icon: Icon, tone, title, text }) => (
          <li key={title} className="feature">
            <span className={`feature-icon ${tone}`}><Icon size={16} /></span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="formats">
        <span>Supported formats:</span>
        {formats.map((f) => <span key={f} className="chip">{f.toUpperCase()}</span>)}
        <button
          onClick={() => setShowAll((s) => !s)}
          aria-expanded={showAll}
          aria-label={showAll ? 'Show fewer formats' : 'Show more formats'}
        >
          {showAll ? '−' : '+'}
        </button>
      </div>
    </main>
  )
}
