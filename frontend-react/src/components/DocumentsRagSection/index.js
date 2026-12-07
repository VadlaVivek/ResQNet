import {Component} from 'react'
import {BsFileEarmarkText, BsSearch, BsUpload} from 'react-icons/bs'

import {apiFetch, apiStatusConstants} from '../../config/api'
import Header from '../Header'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

class DocumentsRagSection extends Component {
  state = {
    apiStatus: apiStatusConstants.initial,
    documentsList: [],
    selectedFile: null,
    documentName: '',
    documentType: 'POLICY',
    accessLevel: 'INTERNAL',
    uploading: false,
    processingId: null,
    selectedDocumentId: '',
    queryText: '',
    topK: 5,
    querying: false,
    searchResults: null,
    askResult: null,
    feedback: '',
    errorMsg: '',
  }

  componentDidMount() {
    this.loadDocuments()
  }

  loadDocuments = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const res = await apiFetch('/documents/')
    if (!res.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }
    this.setState({
      documentsList: res.data || [],
      apiStatus: apiStatusConstants.success,
    })
  }

  uploadDocument = async event => {
    event.preventDefault()
    const {selectedFile, documentName, documentType, accessLevel} = this.state
    if (!selectedFile || !documentName.trim() || !documentType.trim()) {
      this.setState({
        errorMsg: 'Select a PDF/DOCX file and enter document name and type.',
      })
      return
    }

    const formData = new FormData()
    formData.append('file', selectedFile)
    formData.append('document_name', documentName.trim())
    formData.append('document_type', documentType.trim())
    formData.append('access_level', accessLevel)

    this.setState({uploading: true, errorMsg: '', feedback: ''})
    const res = await apiFetch('/documents/upload', {
      method: 'POST',
      formData,
    })
    if (!res.ok) {
      this.setState({uploading: false, errorMsg: res.error})
      return
    }
    this.setState({
      uploading: false,
      selectedFile: null,
      documentName: '',
      feedback: `Document #${res.data.id} uploaded. Process it to index chunks for RAG.`,
    })
    this.loadDocuments()
  }

  processDocument = async docId => {
    this.setState({processingId: docId, errorMsg: '', feedback: ''})
    const res = await apiFetch(`/documents/${docId}/process`, {method: 'POST'})
    if (!res.ok) {
      this.setState({processingId: null, errorMsg: res.error})
      return
    }
    this.setState({
      processingId: null,
      feedback: `Processed document #${docId}: ${res.data.chunks_created} chunks indexed.`,
    })
    this.loadDocuments()
  }

  runRag = async mode => {
    const {queryText, topK, selectedDocumentId} = this.state
    if (!queryText.trim()) {
      this.setState({errorMsg: 'Enter a search query or question.'})
      return
    }

    const payload = {
      top_k: Number(topK) || 5,
      document_id: selectedDocumentId ? Number(selectedDocumentId) : null,
    }
    payload[mode === 'search' ? 'query' : 'question'] = queryText.trim()

    this.setState({
      querying: true,
      errorMsg: '',
      searchResults: null,
      askResult: null,
    })

    const res = await apiFetch(
      mode === 'search' ? '/rag/search' : '/rag/ask',
      {method: 'POST', body: payload},
    )

    if (!res.ok) {
      this.setState({querying: false, errorMsg: res.error})
      return
    }

    if (mode === 'search') {
      this.setState({querying: false, searchResults: res.data})
    } else {
      this.setState({querying: false, askResult: res.data})
    }
  }

  renderMain = () => {
    const {
      documentsList,
      documentName,
      documentType,
      accessLevel,
      uploading,
      processingId,
      selectedDocumentId,
      queryText,
      topK,
      querying,
      searchResults,
      askResult,
      feedback,
      errorMsg,
    } = this.state

    return (
      <>
        {feedback && <div className="rq-alert-success">{feedback}</div>}
        {errorMsg && <div className="rq-alert-error">{errorMsg}</div>}

        <div className="rq-two-col-grid">
          <div className="rq-card">
            <h3 className="rq-card-title">
              <BsUpload /> Upload Policy / Operational Document
            </h3>
            <form onSubmit={this.uploadDocument}>
              <div className="rq-form-group">
                <label className="rq-field-label">PDF or DOCX File</label>
                <input
                  type="file"
                  accept=".pdf,.docx"
                  className="rq-input"
                  onChange={e =>
                    this.setState({
                      selectedFile: e.target.files ? e.target.files[0] : null,
                    })
                  }
                />
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Document Name</label>
                <input
                  type="text"
                  required
                  className="rq-input"
                  value={documentName}
                  onChange={e => this.setState({documentName: e.target.value})}
                  placeholder="Emergency Dispatch SOP"
                />
              </div>
              <div className="rq-modal-two-col">
                <div className="rq-form-group">
                  <label className="rq-field-label">Document Type</label>
                  <input
                    type="text"
                    required
                    className="rq-input"
                    value={documentType}
                    onChange={e =>
                      this.setState({documentType: e.target.value})
                    }
                  />
                </div>
                <div className="rq-form-group">
                  <label className="rq-field-label">Access Level</label>
                  <select
                    className="rq-select"
                    value={accessLevel}
                    onChange={e => this.setState({accessLevel: e.target.value})}
                  >
                    <option value="PRIVATE">PRIVATE</option>
                    <option value="INTERNAL">INTERNAL</option>
                    <option value="PUBLIC">PUBLIC</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="rq-btn-primary"
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Upload Document'}
              </button>
            </form>
          </div>

          <div className="rq-card">
            <h3 className="rq-card-title">
              <BsSearch /> Semantic Search & Grounded RAG Q&A
            </h3>
            <div className="rq-modal-two-col">
              <div className="rq-form-group">
                <label className="rq-field-label">Document Scope</label>
                <select
                  className="rq-select"
                  value={selectedDocumentId}
                  onChange={e =>
                    this.setState({selectedDocumentId: e.target.value})
                  }
                >
                  <option value="">All accessible documents</option>
                  {documentsList.map(d => (
                    <option key={d.id} value={d.id}>
                      #{d.id} · {d.document_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Max Sources (top_k)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className="rq-input"
                  value={topK}
                  onChange={e => this.setState({topK: e.target.value})}
                />
              </div>
            </div>
            <div className="rq-form-group">
              <label className="rq-field-label">Search Query or Question</label>
              <textarea
                rows={3}
                className="rq-textarea"
                value={queryText}
                onChange={e => this.setState({queryText: e.target.value})}
                placeholder="Ask a question grounded in your uploaded relief guidelines..."
              />
            </div>
            <div className="rq-rag-actions">
              <button
                type="button"
                className="rq-btn-secondary"
                disabled={querying}
                onClick={() => this.runRag('search')}
              >
                Search Excerpts
              </button>
              <button
                type="button"
                className="rq-btn-primary"
                disabled={querying}
                onClick={() => this.runRag('ask')}
              >
                {querying ? 'Generating Answer...' : 'Ask Documents'}
              </button>
            </div>

            {askResult && (
              <div className="rq-rag-answer-box">
                <h4>Grounded Answer</h4>
                <p>{askResult.answer}</p>
                {Array.isArray(askResult.sources) &&
                  askResult.sources.length > 0 && (
                    <div className="rq-rag-sources">
                      <strong>Sources:</strong>
                      {askResult.sources.map(src => (
                        <span key={src.chunk_id} className="rq-source-pill">
                          {src.reference} {src.document_name} · Page{' '}
                          {src.page_number || 'N/A'}
                        </span>
                      ))}
                    </div>
                  )}
              </div>
            )}

            {searchResults && (
              <div className="rq-rag-results-list">
                <h4>
                  Matching Excerpts ({searchResults.total_results || 0})
                </h4>
                {(searchResults.results || []).map(item => (
                  <div key={item.chunk_id} className="rq-rag-chunk-card">
                    <strong>
                      {item.document_name} · Page {item.page_number || 'N/A'}
                    </strong>
                    <p>{item.chunk_content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="rq-card rq-docs-table-card">
          <h3 className="rq-card-title">
            <BsFileEarmarkText /> Indexed Documents ({documentsList.length})
          </h3>
          {documentsList.length === 0 ? (
            <p className="rq-muted-text">No documents uploaded yet.</p>
          ) : (
            <div className="rq-table-wrap">
              <table className="rq-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Access</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {documentsList.map(doc => (
                    <tr key={doc.id}>
                      <td>#{doc.id}</td>
                      <td>{doc.document_name}</td>
                      <td>{doc.document_type}</td>
                      <td>
                        <span className="rq-badge rq-badge-info">
                          {doc.access_level}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="rq-btn-secondary"
                          disabled={processingId === doc.id}
                          onClick={() => this.processDocument(doc.id)}
                        >
                          {processingId === doc.id
                            ? 'Indexing...'
                            : 'Process / Re-index'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </>
    )
  }

  render() {
    const {apiStatus} = this.state
    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">Documents & Policy RAG</h1>
              <p className="rq-hero-subtitle">
                Upload operational PDFs or DOCX files, index embeddings in
                pgvector, and query grounded policy answers.
              </p>
            </div>
          </div>

          {apiStatus === apiStatusConstants.inProgress && (
            <LoadingView message="Loading documents..." />
          )}
          {apiStatus === apiStatusConstants.failure && (
            <FailureView onRetry={this.loadDocuments} />
          )}
          {apiStatus === apiStatusConstants.success && this.renderMain()}
        </main>
      </>
    )
  }
}

export default DocumentsRagSection
